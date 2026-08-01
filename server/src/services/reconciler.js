const config = require('../config');

/**
 * Normalize vendor name for fuzzy matching
 */
function normalizeVendorName(name) {
  if (!name) return '';
  return String(name)
    .toLowerCase()
    .replace(/\s+(pvt|ltd|private|limited|llp|inc|corp|co|solutions|services|technologies|tech)\b/gi, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

/**
 * Simple fuzzy match — returns similarity 0–1
 */
function similarity(a, b) {
  a = normalizeVendorName(a);
  b = normalizeVendorName(b);
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.includes(b) || b.includes(a)) return 0.85;

  // Levenshtein-based
  const longer = a.length > b.length ? a : b;
  const shorter = a.length > b.length ? b : a;
  if (longer.length === 0) return 1;
  const editDist = levenshtein(longer, shorter);
  return (longer.length - editDist) / longer.length;
}

function levenshtein(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

/**
 * Normalize invoice number for matching (remove spaces, dashes, leading zeros)
 */
function normalizeInvoiceNumber(num) {
  if (!num) return '';
  return String(num).replace(/[\s\-_]/g, '').toUpperCase();
}

/**
 * Run all reconciliation checks for a set of invoices against ledger + vendor master
 * @param {Array} invoices - Extracted invoice records from DB
 * @param {Array} ledgerRows - Ledger rows from DB
 * @param {Array} vendorMaster - Vendor master rows from DB
 * @returns {Array} exceptions[]
 */
function reconcile(invoices, ledgerRows, vendorMaster) {
  const exceptions = [];
  const now = new Date().toISOString();
  const auditEntries = [];

  // Build lookup maps
  const vendorNames = vendorMaster.map(v => v.vendor_name);
  const invoiceGroups = {}; // for duplicate detection: key → [invoice ids]

  // Per-vendor historical stats for unusual activity
  const vendorHistory = {};
  for (const row of ledgerRows) {
    const vn = normalizeVendorName(row.ledger_vendor_name);
    if (!vendorHistory[vn]) vendorHistory[vn] = { amounts: [], count: 0 };
    vendorHistory[vn].amounts.push(row.ledger_amount || 0);
    vendorHistory[vn].count++;
  }

  // --- Check 1: Duplicate invoices ---
  for (const inv of invoices) {
    const key = [
      normalizeInvoiceNumber(inv.invoice_number),
      normalizeVendorName(inv.vendor_name),
    ].join('||');
    if (!invoiceGroups[key]) invoiceGroups[key] = [];
    invoiceGroups[key].push(inv);
  }

  const seenDuplicates = new Set();
  for (const [key, group] of Object.entries(invoiceGroups)) {
    if (group.length > 1) {
      for (let i = 1; i < group.length; i++) {
        const inv = group[i];
        const original = group[0];
        if (!seenDuplicates.has(inv.id)) {
          seenDuplicates.add(inv.id);
          exceptions.push({
            invoice_id: inv.id,
            exception_type: 'DUPLICATE',
            description: `Duplicate invoice detected. Invoice number "${inv.invoice_number}" from vendor "${inv.vendor_name}" appears more than once. Original: ${original.filename}.`,
            base_score: config.RISK_WEIGHTS.DUPLICATE,
            confidence_factor: 0.98,
            source_invoice_filename: inv.filename,
            source_ledger_row: null,
            ledger_row_id: null,
            duplicate_invoice_id: original.id,
          });
          auditEntries.push({ invoice_id: inv.id, invoice_number: inv.invoice_number, vendor_name: inv.vendor_name, check_type: 'DUPLICATE_CHECK', result: 'FAIL', detail: `Duplicate of ${original.filename}` });
        }
        // Also flag the original if not already flagged
        if (!seenDuplicates.has(original.id)) {
          seenDuplicates.add(original.id);
          exceptions.push({
            invoice_id: original.id,
            exception_type: 'DUPLICATE',
            description: `Invoice "${original.invoice_number}" from "${original.vendor_name}" has ${group.length - 1} duplicate(s) found in this batch.`,
            base_score: config.RISK_WEIGHTS.DUPLICATE,
            confidence_factor: 0.95,
            source_invoice_filename: original.filename,
            source_ledger_row: null,
            ledger_row_id: null,
            duplicate_invoice_id: inv.id,
          });
          auditEntries.push({ invoice_id: original.id, invoice_number: original.invoice_number, vendor_name: original.vendor_name, check_type: 'DUPLICATE_CHECK', result: 'FAIL', detail: `Has duplicate: ${inv.filename}` });
        }
      }
    } else {
      const inv = group[0];
      auditEntries.push({ invoice_id: inv.id, invoice_number: inv.invoice_number, vendor_name: inv.vendor_name, check_type: 'DUPLICATE_CHECK', result: 'PASS', detail: 'No duplicates found' });
    }
  }

  // --- Checks 2–7: Per-invoice checks ---
  for (const inv of invoices) {
    const invNum = normalizeInvoiceNumber(inv.invoice_number);
    const invVendor = normalizeVendorName(inv.vendor_name);

    // Find best ledger match
    let bestMatch = null;
    let bestScore = 0;
    for (const row of ledgerRows) {
      const ledgerNum = normalizeInvoiceNumber(row.ledger_invoice_number);
      const ledgerVendor = normalizeVendorName(row.ledger_vendor_name);
      const numMatch = invNum && ledgerNum && invNum === ledgerNum ? 1 : 0;
      const vendorScore = similarity(inv.vendor_name, row.ledger_vendor_name);
      const combined = numMatch * 0.7 + vendorScore * 0.3;
      if (combined > bestScore) {
        bestScore = combined;
        bestMatch = row;
      }
    }

    const ledgerMatched = bestScore >= 0.65 && bestMatch;

    // --- Check 2: Missing ledger record ---
    if (!ledgerMatched) {
      exceptions.push({
        invoice_id: inv.id,
        exception_type: 'MISSING_LEDGER',
        description: `No matching ledger entry found for invoice "${inv.invoice_number}" from "${inv.vendor_name}". This transaction may be unsupported or unbooked.`,
        base_score: config.RISK_WEIGHTS.MISSING_LEDGER,
        confidence_factor: 0.9,
        source_invoice_filename: inv.filename,
        source_ledger_row: null,
        ledger_row_id: null,
        duplicate_invoice_id: null,
      });
      auditEntries.push({ invoice_id: inv.id, invoice_number: inv.invoice_number, vendor_name: inv.vendor_name, check_type: 'LEDGER_MATCH', result: 'FAIL', detail: 'No ledger entry matched' });
    } else {
      auditEntries.push({ invoice_id: inv.id, invoice_number: inv.invoice_number, vendor_name: inv.vendor_name, check_type: 'LEDGER_MATCH', result: 'PASS', detail: `Matched ledger row: ${bestMatch.ledger_invoice_number}` });

      const ledgerRowSnapshot = JSON.stringify(bestMatch);

      // --- Check 3: Amount mismatch ---
      const invTotal = inv.total_amount;
      const ledgerAmount = bestMatch.ledger_amount;
      if (invTotal !== null && ledgerAmount !== null) {
        const diff = Math.abs(invTotal - ledgerAmount);
        const pctDiff = ledgerAmount > 0 ? diff / ledgerAmount : 1;
        if (pctDiff > 0.02) { // >2% mismatch
          const confidenceFactor = Math.min(0.99, 0.7 + pctDiff);
          exceptions.push({
            invoice_id: inv.id,
            exception_type: 'AMOUNT_MISMATCH',
            description: `Invoice total ₹${invTotal?.toLocaleString('en-IN')} does not match ledger amount ₹${ledgerAmount?.toLocaleString('en-IN')} (difference: ₹${diff.toFixed(2)}, ${(pctDiff * 100).toFixed(1)}% variance).`,
            base_score: config.RISK_WEIGHTS.AMOUNT_MISMATCH,
            confidence_factor: Math.min(0.99, confidenceFactor),
            source_invoice_filename: inv.filename,
            source_ledger_row: ledgerRowSnapshot,
            ledger_row_id: bestMatch.id,
            duplicate_invoice_id: null,
          });
          auditEntries.push({ invoice_id: inv.id, invoice_number: inv.invoice_number, vendor_name: inv.vendor_name, check_type: 'AMOUNT_CHECK', result: 'FAIL', detail: `Invoice: ₹${invTotal}, Ledger: ₹${ledgerAmount}` });
        } else {
          auditEntries.push({ invoice_id: inv.id, invoice_number: inv.invoice_number, vendor_name: inv.vendor_name, check_type: 'AMOUNT_CHECK', result: 'PASS', detail: `Amounts match within tolerance (₹${invTotal})` });
        }
      }

      // --- Check 4: Date mismatch ---
      if (inv.invoice_date && bestMatch.ledger_date) {
        const invDate = inv.invoice_date.substring(0, 10);
        const ledgerDate = bestMatch.ledger_date.substring(0, 10);
        if (invDate !== ledgerDate) {
          const daysDiff = Math.abs((new Date(invDate) - new Date(ledgerDate)) / (1000 * 60 * 60 * 24));
          exceptions.push({
            invoice_id: inv.id,
            exception_type: 'DATE_MISMATCH',
            description: `Invoice date (${invDate}) differs from ledger booking date (${ledgerDate}) by ${Math.round(daysDiff)} day(s).`,
            base_score: config.RISK_WEIGHTS.DATE_MISMATCH,
            confidence_factor: daysDiff > 30 ? 0.95 : 0.75,
            source_invoice_filename: inv.filename,
            source_ledger_row: ledgerRowSnapshot,
            ledger_row_id: bestMatch.id,
            duplicate_invoice_id: null,
          });
          auditEntries.push({ invoice_id: inv.id, invoice_number: inv.invoice_number, vendor_name: inv.vendor_name, check_type: 'DATE_CHECK', result: 'FAIL', detail: `Invoice: ${invDate}, Ledger: ${ledgerDate}` });
        } else {
          auditEntries.push({ invoice_id: inv.id, invoice_number: inv.invoice_number, vendor_name: inv.vendor_name, check_type: 'DATE_CHECK', result: 'PASS', detail: `Dates match: ${invDate}` });
        }
      }
    }

    // --- Check 5: Invalid GSTIN ---
    if (inv.gstin) {
      const gstinClean = String(inv.gstin).replace(/\s/g, '').toUpperCase();
      if (!config.GSTIN_REGEX.test(gstinClean)) {
        exceptions.push({
          invoice_id: inv.id,
          exception_type: 'INVALID_GSTIN',
          description: `GSTIN "${inv.gstin}" does not conform to the standard 15-character Indian GSTIN format (2 state code + 10 PAN + entity + Z + check digit).`,
          base_score: config.RISK_WEIGHTS.INVALID_GSTIN,
          confidence_factor: 0.97,
          source_invoice_filename: inv.filename,
          source_ledger_row: ledgerMatched ? JSON.stringify(bestMatch) : null,
          ledger_row_id: ledgerMatched ? bestMatch.id : null,
          duplicate_invoice_id: null,
        });
        auditEntries.push({ invoice_id: inv.id, invoice_number: inv.invoice_number, vendor_name: inv.vendor_name, check_type: 'GSTIN_CHECK', result: 'FAIL', detail: `Invalid GSTIN: ${inv.gstin}` });
      } else {
        auditEntries.push({ invoice_id: inv.id, invoice_number: inv.invoice_number, vendor_name: inv.vendor_name, check_type: 'GSTIN_CHECK', result: 'PASS', detail: `Valid GSTIN: ${inv.gstin}` });
      }
    } else {
      auditEntries.push({ invoice_id: inv.id, invoice_number: inv.invoice_number, vendor_name: inv.vendor_name, check_type: 'GSTIN_CHECK', result: 'FAIL', detail: 'GSTIN field is missing or empty' });
      exceptions.push({
        invoice_id: inv.id,
        exception_type: 'INVALID_GSTIN',
        description: `GSTIN is missing on this invoice. All B2B invoices must carry a valid GSTIN.`,
        base_score: config.RISK_WEIGHTS.INVALID_GSTIN,
        confidence_factor: 0.85,
        source_invoice_filename: inv.filename,
        source_ledger_row: ledgerMatched ? JSON.stringify(bestMatch) : null,
        ledger_row_id: ledgerMatched ? bestMatch.id : null,
        duplicate_invoice_id: null,
      });
    }

    // --- Check 6: Vendor not in master ---
    const vendorInMaster = vendorNames.some(vn => similarity(inv.vendor_name, vn) >= 0.75);
    if (!vendorInMaster) {
      exceptions.push({
        invoice_id: inv.id,
        exception_type: 'VENDOR_NOT_IN_MASTER',
        description: `Vendor "${inv.vendor_name}" is not registered in the approved vendor master. Transactions with unregistered vendors require additional authorization.`,
        base_score: config.RISK_WEIGHTS.VENDOR_NOT_IN_MASTER,
        confidence_factor: 0.92,
        source_invoice_filename: inv.filename,
        source_ledger_row: ledgerMatched ? JSON.stringify(bestMatch) : null,
        ledger_row_id: ledgerMatched ? bestMatch.id : null,
        duplicate_invoice_id: null,
      });
      auditEntries.push({ invoice_id: inv.id, invoice_number: inv.invoice_number, vendor_name: inv.vendor_name, check_type: 'VENDOR_MASTER_CHECK', result: 'FAIL', detail: `"${inv.vendor_name}" not in vendor master` });
    } else {
      auditEntries.push({ invoice_id: inv.id, invoice_number: inv.invoice_number, vendor_name: inv.vendor_name, check_type: 'VENDOR_MASTER_CHECK', result: 'PASS', detail: `Vendor "${inv.vendor_name}" is approved` });
    }

    // --- Check 7: Unusual vendor activity ---
    const histKey = normalizeVendorName(inv.vendor_name);
    const hist = vendorHistory[histKey];
    if (hist && hist.amounts.length >= 2 && inv.total_amount) {
      const mean = hist.amounts.reduce((a, b) => a + b, 0) / hist.amounts.length;
      const variance = hist.amounts.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / hist.amounts.length;
      const stdDev = Math.sqrt(variance);
      const zScore = stdDev > 0 ? Math.abs(inv.total_amount - mean) / stdDev : 0;
      if (zScore > 2.0) {
        exceptions.push({
          invoice_id: inv.id,
          exception_type: 'UNUSUAL_ACTIVITY',
          description: `Invoice amount ₹${inv.total_amount?.toLocaleString('en-IN')} is ${zScore.toFixed(1)} standard deviations from this vendor's historical average of ₹${mean.toFixed(0)} — unusually high compared to past transactions.`,
          base_score: config.RISK_WEIGHTS.UNUSUAL_ACTIVITY,
          confidence_factor: Math.min(0.95, 0.5 + zScore * 0.1),
          source_invoice_filename: inv.filename,
          source_ledger_row: ledgerMatched ? JSON.stringify(bestMatch) : null,
          ledger_row_id: ledgerMatched ? bestMatch.id : null,
          duplicate_invoice_id: null,
        });
        auditEntries.push({ invoice_id: inv.id, invoice_number: inv.invoice_number, vendor_name: inv.vendor_name, check_type: 'UNUSUAL_ACTIVITY_CHECK', result: 'FAIL', detail: `Amount z-score: ${zScore.toFixed(2)}` });
      } else {
        auditEntries.push({ invoice_id: inv.id, invoice_number: inv.invoice_number, vendor_name: inv.vendor_name, check_type: 'UNUSUAL_ACTIVITY_CHECK', result: 'PASS', detail: `Amount within normal range (z-score: ${zScore.toFixed(2)})` });
      }
    }
  }

  return { exceptions, auditEntries };
}

module.exports = { reconcile, similarity, normalizeVendorName };
