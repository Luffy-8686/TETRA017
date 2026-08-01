const { run } = require('../db');

/**
 * Write a batch of audit entries to the audit_log table
 */
function logAuditBatch(sessionId, auditEntries) {
  const now = new Date().toISOString();
  for (const entry of auditEntries) {
    run(
      `INSERT INTO audit_log (session_id, invoice_id, invoice_number, vendor_name, check_type, result, detail, risk_score, checked_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sessionId,
        entry.invoice_id,
        entry.invoice_number || null,
        entry.vendor_name || null,
        entry.check_type,
        entry.result,
        entry.detail || null,
        entry.risk_score || null,
        now,
      ]
    );
  }
}

module.exports = { logAuditBatch };
