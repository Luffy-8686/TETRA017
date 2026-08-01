const express = require('express');
const { queryAll, queryOne, run } = require('../db');

const router = express.Router();

/**
 * PATCH /api/results/exceptions/:id/status
 * Accept or Reject an exception
 */
router.patch('/exceptions/:id/status', (req, res) => {
  const { status, review_note } = req.body;
  if (!['ACCEPTED', 'REJECTED', 'PENDING'].includes(status)) {
    return res.status(400).json({ error: 'status must be ACCEPTED, REJECTED, or PENDING' });
  }
  const ex = queryOne('SELECT id, session_id FROM exceptions WHERE id = ?', [req.params.id]);
  if (!ex) return res.status(404).json({ error: 'Exception not found' });

  run(
    'UPDATE exceptions SET status = ?, reviewed_at = ?, review_note = ? WHERE id = ?',
    [status, new Date().toISOString(), review_note || null, req.params.id]
  );

  // Update vendor_profiles counts
  const exc = queryOne(
    `SELECT e.*, i.vendor_name FROM exceptions e LEFT JOIN invoices i ON e.invoice_id = i.id WHERE e.id = ?`,
    [req.params.id]
  );
  if (exc?.vendor_name) {
    const vp = queryOne(
      'SELECT * FROM vendor_profiles WHERE session_id = ? AND LOWER(vendor_name) = LOWER(?)',
      [ex.session_id, exc.vendor_name]
    );
    if (vp) {
      const accepted = queryAll(
        `SELECT COUNT(*) as cnt FROM exceptions e LEFT JOIN invoices i ON e.invoice_id = i.id
         WHERE e.session_id = ? AND LOWER(i.vendor_name) = LOWER(?) AND e.status = 'ACCEPTED'`,
        [ex.session_id, exc.vendor_name]
      )[0]?.cnt || 0;
      const rejected = queryAll(
        `SELECT COUNT(*) as cnt FROM exceptions e LEFT JOIN invoices i ON e.invoice_id = i.id
         WHERE e.session_id = ? AND LOWER(i.vendor_name) = LOWER(?) AND e.status = 'REJECTED'`,
        [ex.session_id, exc.vendor_name]
      )[0]?.cnt || 0;
      run(
        'UPDATE vendor_profiles SET accepted_count = ?, rejected_count = ?, updated_at = ? WHERE id = ?',
        [accepted, rejected, new Date().toISOString(), vp.id]
      );
    }
  }

  res.json({ id: req.params.id, status, reviewed_at: new Date().toISOString() });
});


/**
 * GET /api/results/exceptions?session_id=&type=&tier=&sort=&order=
 */
router.get('/exceptions', (req, res) => {
  const { session_id, type, tier, sort = 'risk_score', order = 'DESC' } = req.query;

  let query = `
    SELECT e.*, i.filename, i.invoice_number, i.invoice_date, i.vendor_name, i.gstin,
           i.taxable_value, i.cgst, i.sgst, i.igst, i.total_amount, i.confidence_scores, i.file_type
    FROM exceptions e
    LEFT JOIN invoices i ON e.invoice_id = i.id
    WHERE 1=1
  `;
  const params = [];

  if (session_id) { query += ' AND e.session_id = ?'; params.push(session_id); }
  if (type) { query += ' AND e.exception_type = ?'; params.push(type); }
  if (tier) { query += ' AND e.risk_tier = ?'; params.push(tier); }

  const allowedSort = ['risk_score', 'created_at', 'exception_type', 'risk_tier'];
  const safeSort = allowedSort.includes(sort) ? sort : 'risk_score';
  const safeOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
  query += ` ORDER BY e.${safeSort} ${safeOrder}`;

  const exceptions = queryAll(query, params);
  res.json(exceptions.map(ex => ({
    ...ex,
    confidence_scores: ex.confidence_scores ? tryParse(ex.confidence_scores) : {},
    source_ledger_row: ex.source_ledger_row ? tryParse(ex.source_ledger_row) : null,
  })));
});

/**
 * GET /api/results/exceptions/:id
 */
router.get('/exceptions/:id', (req, res) => {
  const ex = queryOne(`
    SELECT e.*, i.filename, i.invoice_number, i.invoice_date, i.vendor_name, i.gstin,
           i.taxable_value, i.cgst, i.sgst, i.igst, i.total_amount, i.confidence_scores,
           i.file_type, i.file_path, i.raw_llm_response
    FROM exceptions e
    LEFT JOIN invoices i ON e.invoice_id = i.id
    WHERE e.id = ?
  `, [req.params.id]);

  if (!ex) return res.status(404).json({ error: 'Exception not found' });

  let duplicateInvoice = null;
  if (ex.duplicate_invoice_id) {
    duplicateInvoice = queryOne('SELECT * FROM invoices WHERE id = ?', [ex.duplicate_invoice_id]);
  }

  res.json({
    ...ex,
    confidence_scores: ex.confidence_scores ? tryParse(ex.confidence_scores) : {},
    source_ledger_row: ex.source_ledger_row ? tryParse(ex.source_ledger_row) : null,
    duplicate_invoice: duplicateInvoice,
  });
});

/**
 * GET /api/results/audit-log?session_id=&invoice_number=&vendor=&check_type=&result=&limit=&offset=
 */
router.get('/audit-log', (req, res) => {
  const { session_id, invoice_number, vendor, check_type, result, limit = 200, offset = 0 } = req.query;

  let query = 'SELECT * FROM audit_log WHERE 1=1';
  const params = [];

  if (session_id) { query += ' AND session_id = ?'; params.push(session_id); }
  if (invoice_number) { query += ' AND invoice_number LIKE ?'; params.push(`%${invoice_number}%`); }
  if (vendor) { query += ' AND vendor_name LIKE ?'; params.push(`%${vendor}%`); }
  if (check_type) { query += ' AND check_type = ?'; params.push(check_type); }
  if (result) { query += ' AND result = ?'; params.push(result); }

  query += ' ORDER BY checked_at DESC';
  // sql.js doesn't support LIMIT with ? params in older versions — use string interpolation safely
  query += ` LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}`;

  const entries = queryAll(query, params);
  res.json({ total: entries.length, entries });
});

/**
 * GET /api/results/stats?session_id=
 */
router.get('/stats', (req, res) => {
  const { session_id } = req.query;
  const params = session_id ? [session_id] : [];
  const filter = session_id ? 'WHERE session_id = ?' : '';
  const eFilter = session_id ? 'WHERE e.session_id = ?' : '';

  const totalInvoices = queryOne(`SELECT COUNT(*) as cnt FROM invoices ${filter}`, params);
  const totalExceptions = queryOne(`SELECT COUNT(*) as cnt FROM exceptions ${filter}`, params);
  const byType = queryAll(`SELECT exception_type, COUNT(*) as cnt FROM exceptions ${filter} GROUP BY exception_type`, params);
  const byTier = queryAll(`SELECT risk_tier, COUNT(*) as cnt FROM exceptions ${filter} GROUP BY risk_tier`, params);
  const totalRiskValue = queryOne(
    `SELECT COALESCE(SUM(i.total_amount), 0) as total FROM exceptions e LEFT JOIN invoices i ON e.invoice_id = i.id ${eFilter}`,
    params
  );
  const avgRiskScore = queryOne(`SELECT COALESCE(AVG(risk_score), 0) as avg FROM exceptions ${filter}`, params);
  const topVendors = queryAll(
    `SELECT i.vendor_name, COUNT(*) as exception_count, MAX(e.risk_score) as max_risk
     FROM exceptions e LEFT JOIN invoices i ON e.invoice_id = i.id
     ${eFilter} GROUP BY i.vendor_name ORDER BY exception_count DESC LIMIT 5`,
    params
  );

  res.json({
    total_invoices: totalInvoices?.cnt || 0,
    total_exceptions: totalExceptions?.cnt || 0,
    by_exception_type: byType,
    by_risk_tier: byTier,
    total_risk_adjusted_value: totalRiskValue?.total || 0,
    avg_risk_score: Math.round(avgRiskScore?.avg || 0),
    top_vendors_by_exceptions: topVendors,
  });
});

/**
 * GET /api/results/invoices?session_id=
 */
router.get('/invoices', (req, res) => {
  const { session_id } = req.query;
  if (!session_id) return res.status(400).json({ error: 'session_id required' });

  const invoices = queryAll(
    `SELECT i.*, COUNT(e.id) as exception_count, MAX(e.risk_score) as max_risk_score
     FROM invoices i
     LEFT JOIN exceptions e ON e.invoice_id = i.id
     WHERE i.session_id = ?
     GROUP BY i.id
     ORDER BY max_risk_score DESC`,
    [session_id]
  );

  res.json(invoices.map(inv => ({
    ...inv,
    confidence_scores: inv.confidence_scores ? tryParse(inv.confidence_scores) : {},
  })));
});

function tryParse(str) {
  try { return JSON.parse(str); } catch { return str; }
}

module.exports = router;
