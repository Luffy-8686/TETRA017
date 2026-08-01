const express = require('express');
const { queryAll, queryOne, run } = require('../db');
const { reconcile } = require('../services/reconciler');
const { scoreAll } = require('../services/riskScorer');
const { logAuditBatch } = require('../services/auditLogger');
const { computeVendorProfiles } = require('../services/vendorProfiler');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

/**
 * POST /api/sessions/process?session_id=xxx
 */
router.post('/process', async (req, res) => {
  const sid = req.query.session_id || req.body?.session_id;
  if (!sid) return res.status(400).json({ error: 'session_id is required' });

  const session = queryOne('SELECT * FROM sessions WHERE id = ?', [sid]);
  if (!session) return res.status(404).json({ error: 'Session not found' });

  try {
    run(`UPDATE sessions SET status = 'processing' WHERE id = ?`, [sid]);

    const invoices = queryAll('SELECT * FROM invoices WHERE session_id = ?', [sid]);
    const ledgerRows = queryAll('SELECT * FROM ledger_rows WHERE session_id = ?', [sid]);
    const vendorMaster = queryAll('SELECT * FROM vendor_master WHERE session_id = ?', [sid]);

    if (invoices.length === 0) {
      return res.status(400).json({ error: 'No invoices found. Upload invoices first.' });
    }

    // Clear previous results
    run('DELETE FROM exceptions WHERE session_id = ?', [sid]);
    run('DELETE FROM audit_log WHERE session_id = ?', [sid]);

    // Run reconciliation
    const { exceptions: rawExceptions, auditEntries } = reconcile(invoices, ledgerRows, vendorMaster);

    // Score all
    const scoredExceptions = scoreAll(rawExceptions);

    // Persist exceptions
    for (const ex of scoredExceptions) {
      run(
        `INSERT INTO exceptions (id, session_id, invoice_id, ledger_row_id, exception_type, description, risk_score, risk_tier, confidence_factor, source_invoice_filename, source_ledger_row, duplicate_invoice_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          ex.id, sid, ex.invoice_id, ex.ledger_row_id || null,
          ex.exception_type, ex.description, ex.risk_score, ex.risk_tier,
          ex.confidence_factor, ex.source_invoice_filename || null,
          ex.source_ledger_row || null, ex.duplicate_invoice_id || null,
          ex.created_at,
        ]
      );
    }

    // Persist audit log
    logAuditBatch(sid, auditEntries);

    // Auto-compute vendor trust profiles
    try {
      computeVendorProfiles(sid, invoices, scoredExceptions);
    } catch (ve) {
      console.warn('[Vendors] Profile computation warning:', ve.message);
    }

    // Compute stats
    const totalRiskValue = scoredExceptions.reduce((sum, ex) => {
      const inv = invoices.find(i => i.id === ex.invoice_id);
      return sum + (inv?.total_amount || 0);
    }, 0);

    const byType = {};
    for (const ex of scoredExceptions) {
      byType[ex.exception_type] = (byType[ex.exception_type] || 0) + 1;
    }

    run(
      `UPDATE sessions SET status = 'completed', exception_count = ?, total_risk_value = ?, invoice_count = ? WHERE id = ?`,
      [scoredExceptions.length, totalRiskValue, invoices.length, sid]
    );

    res.json({
      session_id: sid,
      status: 'completed',
      invoices_processed: invoices.length,
      exceptions_found: scoredExceptions.length,
      audit_entries: auditEntries.length,
      by_type: byType,
      total_risk_adjusted_value: totalRiskValue,
    });
  } catch (err) {
    console.error('[Process] Error:', err);
    run(`UPDATE sessions SET status = 'failed' WHERE id = ?`, [sid]);
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/sessions — list all sessions
 */
router.get('/', (req, res) => {
  const sessions = queryAll('SELECT * FROM sessions ORDER BY created_at DESC');
  res.json(sessions);
});

/**
 * GET /api/sessions/:id — single session
 */
router.get('/:id', (req, res) => {
  const session = queryOne('SELECT * FROM sessions WHERE id = ?', [req.params.id]);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  res.json(session);
});

/**
 * DELETE /api/sessions/:id
 */
router.delete('/:id', (req, res) => {
  const sid = req.params.id;
  run('DELETE FROM audit_log WHERE session_id = ?', [sid]);
  run('DELETE FROM exceptions WHERE session_id = ?', [sid]);
  run('DELETE FROM ledger_rows WHERE session_id = ?', [sid]);
  run('DELETE FROM vendor_master WHERE session_id = ?', [sid]);
  run('DELETE FROM invoices WHERE session_id = ?', [sid]);
  run('DELETE FROM sessions WHERE id = ?', [sid]);
  res.json({ deleted: sid });
});

module.exports = router;
