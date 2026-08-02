const { queryAll, queryOne, run } = require('../db');

/**
 * Trust score now factors in user review decisions:
 * - ACCEPTED exceptions REDUCE the penalty (auditor approved it)
 * - REJECTED exceptions INCREASE the penalty (auditor flagged fraud/error)
 * - Unreviewed exceptions apply standard penalty
 */
function computeTrustScore(totalInvoices, exceptions) {
  let score = 100;
  if (totalInvoices === 0) return 100;

  for (const ex of exceptions) {
    const status = ex.status || 'PENDING';
    const tier   = ex.risk_tier || 'LOW';

    // Base penalty by tier
    const basePenalty = tier === 'HIGH' ? 18 : tier === 'MEDIUM' ? 10 : 5;

    if (status === 'REJECTED') {
      // User confirmed it's bad → full penalty × 1.5
      score -= Math.round(basePenalty * 1.5);
    } else if (status === 'ACCEPTED') {
      // User reviewed and accepted → minor penalty (still had an issue)
      score -= Math.round(basePenalty * 0.3);
    } else {
      // Pending review → standard penalty
      score -= basePenalty;
    }

    // Extra penalties for specific types regardless of status
    if (ex.exception_type === 'DUPLICATE'     && status !== 'ACCEPTED') score -= 8;
    if (ex.exception_type === 'INVALID_GSTIN' && status !== 'ACCEPTED') score -= 6;
  }

  return Math.max(0, Math.min(100, score));
}

/**
 * Trust label based on score AND user decisions:
 * - All invoices clean or all exceptions accepted → TRUSTED/CAUTION
 * - Some rejections → WATCH
 * - Majority rejections or very low score → BLACKLISTED
 */
function getTrustLabel(score, rejectedCount, totalExceptions) {
  const rejectionRate = totalExceptions > 0 ? rejectedCount / totalExceptions : 0;

  if (rejectionRate >= 0.5) return 'BLACKLISTED';      // majority rejected
  if (score >= 80 && rejectionRate === 0) return 'TRUSTED';
  if (score >= 60 || rejectionRate < 0.2) return 'CAUTION';
  if (score >= 35) return 'WATCH';
  return 'BLACKLISTED';
}

function computeVendorProfiles(sessionId, invoices, exceptions) {
  run('DELETE FROM vendor_profiles WHERE session_id = ?', [sessionId]);

  const vendorMaster = queryAll('SELECT * FROM vendor_master WHERE session_id = ?', [sessionId]);
  const masterNames  = vendorMaster.map(v => (v.vendor_name || '').toLowerCase().trim());
  const now = new Date().toISOString();

  // Build vendor map from invoices
  const vendorMap = {};
  for (const inv of invoices) {
    const name = (inv.vendor_name || 'Unknown').trim();
    if (!vendorMap[name]) {
      vendorMap[name] = {
        vendor_name: name,
        gstin: inv.gstin || null,
        total_invoices: 0,
        total_amount: 0,
        invoice_dates: [],
        exceptions: [],
        in_vendor_master: masterNames.includes(name.toLowerCase()) ? 1 : 0,
      };
    }
    vendorMap[name].total_invoices += 1;
    vendorMap[name].total_amount   += inv.total_amount || 0;
    if (inv.invoice_date) vendorMap[name].invoice_dates.push(inv.invoice_date);
  }

  // Also handle vendors that appear ONLY in exceptions (null vendor_name invoices)
  for (const ex of exceptions) {
    const inv  = invoices.find(i => i.id === ex.invoice_id);
    const name = (inv?.vendor_name || 'Unknown').trim();
    if (vendorMap[name]) {
      vendorMap[name].exceptions.push(ex);
    }
  }

  for (const [name, data] of Object.entries(vendorMap)) {
    const acceptedCount = data.exceptions.filter(e => e.status === 'ACCEPTED').length;
    const rejectedCount = data.exceptions.filter(e => e.status === 'REJECTED').length;
    const lastEx  = data.exceptions.length > 0
      ? [...data.exceptions].sort((a, b) => b.risk_score - a.risk_score)[0]
      : null;
    const lastDate = data.invoice_dates.sort().reverse()[0] || null;

    const trustScore = computeTrustScore(data.total_invoices, data.exceptions);
    const trustLabel = getTrustLabel(trustScore, rejectedCount, data.exceptions.length);

    run(
      `INSERT INTO vendor_profiles
         (session_id, vendor_name, gstin, total_invoices, total_amount,
          exception_count, accepted_count, rejected_count,
          trust_score, trust_label, last_exception_type,
          last_invoice_date, in_vendor_master, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [sessionId, name, data.gstin, data.total_invoices, data.total_amount,
       data.exceptions.length, acceptedCount, rejectedCount,
       trustScore, trustLabel, lastEx?.exception_type || null,
       lastDate, data.in_vendor_master, now]
    );
  }

  return Object.keys(vendorMap).length;
}

module.exports = { computeVendorProfiles, computeTrustScore, getTrustLabel };
