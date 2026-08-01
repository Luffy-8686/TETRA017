const { queryAll, queryOne, run } = require('../db');

function computeTrustScore(totalInvoices, exceptionCount, hasHighRisk, hasDuplicate, hasInvalidGstin) {
  let score = 100;
  if (totalInvoices === 0) return 100;
  const exceptionRate = exceptionCount / totalInvoices;
  score -= Math.round(exceptionRate * 40);
  if (hasHighRisk) score -= 20;
  if (hasDuplicate) score -= 15;
  if (hasInvalidGstin) score -= 10;
  return Math.max(0, Math.min(100, score));
}

function getTrustLabel(score) {
  if (score >= 80) return 'TRUSTED';
  if (score >= 60) return 'CAUTION';
  if (score >= 40) return 'WATCH';
  return 'BLACKLISTED';
}

/**
 * Build vendor trust profiles from invoices + exceptions.
 * Called automatically after session processing.
 */
function computeVendorProfiles(sessionId, invoices, exceptions) {
  run('DELETE FROM vendor_profiles WHERE session_id = ?', [sessionId]);

  const vendorMaster = queryAll('SELECT * FROM vendor_master WHERE session_id = ?', [sessionId]);
  const masterNames = vendorMaster.map(v => (v.vendor_name || '').toLowerCase().trim());
  const now = new Date().toISOString();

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
    vendorMap[name].total_amount += inv.total_amount || 0;
    if (inv.invoice_date) vendorMap[name].invoice_dates.push(inv.invoice_date);
  }

  for (const ex of exceptions) {
    const inv = invoices.find(i => i.id === ex.invoice_id);
    const name = (inv?.vendor_name || 'Unknown').trim();
    if (vendorMap[name]) vendorMap[name].exceptions.push(ex);
  }

  for (const [name, data] of Object.entries(vendorMap)) {
    const hasHighRisk = data.exceptions.some(e => e.risk_tier === 'HIGH');
    const hasDuplicate = data.exceptions.some(e => e.exception_type === 'DUPLICATE');
    const hasInvalidGstin = data.exceptions.some(e => e.exception_type === 'INVALID_GSTIN');
    const acceptedCount = data.exceptions.filter(e => e.status === 'ACCEPTED').length;
    const rejectedCount = data.exceptions.filter(e => e.status === 'REJECTED').length;
    const lastEx = data.exceptions.length > 0
      ? data.exceptions.sort((a, b) => b.risk_score - a.risk_score)[0]
      : null;
    const lastDate = data.invoice_dates.sort().reverse()[0] || null;
    const trustScore = computeTrustScore(data.total_invoices, data.exceptions.length, hasHighRisk, hasDuplicate, hasInvalidGstin);
    const trustLabel = getTrustLabel(trustScore);

    run(
      `INSERT INTO vendor_profiles (session_id, vendor_name, gstin, total_invoices, total_amount, exception_count, accepted_count, rejected_count, trust_score, trust_label, last_exception_type, last_invoice_date, in_vendor_master, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [sessionId, name, data.gstin, data.total_invoices, data.total_amount,
       data.exceptions.length, acceptedCount, rejectedCount,
       trustScore, trustLabel, lastEx?.exception_type || null, lastDate, data.in_vendor_master, now]
    );
  }

  return Object.keys(vendorMap).length;
}

module.exports = { computeVendorProfiles, computeTrustScore, getTrustLabel };
