const express = require('express');
const { queryAll, queryOne, run } = require('../db');
const { computeVendorProfiles, getTrustLabel } = require('../services/vendorProfiler');

const router = express.Router();

/**
 * POST /api/vendors/compute?session_id=
 * (Re)build vendor profiles for a session
 */
router.post('/compute', (req, res) => {
  const sid = req.query.session_id || req.body?.session_id;
  if (!sid) return res.status(400).json({ error: 'session_id is required' });

  try {
    const invoices = queryAll('SELECT * FROM invoices WHERE session_id = ?', [sid]);
    const exceptions = queryAll('SELECT * FROM exceptions WHERE session_id = ?', [sid]);
    const count = computeVendorProfiles(sid, invoices, exceptions);
    const profiles = queryAll('SELECT * FROM vendor_profiles WHERE session_id = ? ORDER BY trust_score ASC', [sid]);
    res.json({ session_id: sid, vendors_profiled: count, profiles });
  } catch (err) {
    console.error('[Vendors] compute error:', err);
    res.status(500).json({ error: err.message });
  }
});


/**
 * GET /api/vendors/profiles?session_id=
 */
router.get('/profiles', (req, res) => {
  const { session_id } = req.query;
  if (!session_id) return res.status(400).json({ error: 'session_id required' });

  const profiles = queryAll(
    'SELECT * FROM vendor_profiles WHERE session_id = ? ORDER BY trust_score ASC',
    [session_id]
  );
  res.json(profiles);
});

/**
 * GET /api/vendors/history/:vendorName — all sessions history for a vendor
 */
router.get('/history/:vendorName', (req, res) => {
  const name = decodeURIComponent(req.params.vendorName);
  const history = queryAll(
    `SELECT vp.*, s.created_at as session_date
     FROM vendor_profiles vp
     LEFT JOIN sessions s ON vp.session_id = s.id
     WHERE LOWER(vp.vendor_name) = LOWER(?)
     ORDER BY s.created_at DESC`,
    [name]
  );
  res.json(history);
});

/**
 * GET /api/vendors/all-time — aggregated across all sessions
 */
router.get('/all-time', (req, res) => {
  const vendors = queryAll(`
    SELECT
      vendor_name,
      MAX(gstin) as gstin,
      SUM(total_invoices) as total_invoices,
      SUM(total_amount) as total_amount,
      SUM(exception_count) as exception_count,
      SUM(accepted_count) as accepted_count,
      SUM(rejected_count) as rejected_count,
      MIN(trust_score) as trust_score,
      MIN(trust_label) as trust_label,
      MAX(in_vendor_master) as in_vendor_master,
      COUNT(*) as session_count
    FROM vendor_profiles
    GROUP BY LOWER(vendor_name)
    ORDER BY trust_score ASC
  `);
  res.json(vendors);
});

module.exports = router;
