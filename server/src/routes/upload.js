const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { queryAll, queryOne, run } = require('../db');
const { extractInvoiceFields } = require('../services/extractor');
const config = require('../config');

const router = express.Router();

if (!fs.existsSync(config.UPLOAD_DIR)) {
  fs.mkdirSync(config.UPLOAD_DIR, { recursive: true });
}

function makeStorage(sessionId) {
  return multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(config.UPLOAD_DIR, sessionId);
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      const name = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9\-_]/g, '_');
      cb(null, `${name}_${Date.now()}${ext}`);
    },
  });
}

const invoiceFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  ['.pdf', '.png', '.jpg', '.jpeg'].includes(ext) ? cb(null, true) : cb(new Error(`Unsupported: ${ext}`));
};

const csvFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  ['.csv', '.xlsx', '.xls'].includes(ext) ? cb(null, true) : cb(new Error(`Unsupported: ${ext}`));
};

/**
 * POST /api/upload/session
 */
router.post('/session', (req, res) => {
  const id = uuidv4();
  const now = new Date().toISOString();
  run(`INSERT INTO sessions (id, created_at, status) VALUES (?, ?, 'pending')`, [id, now]);
  res.json({ session_id: id, created_at: now });
});

/**
 * POST /api/upload/invoices?session_id=xxx
 */
router.post('/invoices', (req, res) => {
  const sid = req.query.session_id;
  if (!sid) return res.status(400).json({ error: 'session_id is required' });

  const upload = multer({
    storage: makeStorage(sid),
    fileFilter: invoiceFilter,
    limits: { fileSize: 20 * 1024 * 1024 },
  }).array('invoices', 50);

  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.files || req.files.length === 0) return res.status(400).json({ error: 'No invoice files' });

    const results = [];
    const errors = [];

    for (const file of req.files) {
      const invoiceId = uuidv4();
      const now = new Date().toISOString();
      const fileType = path.extname(file.originalname).toLowerCase().replace('.', '');

      try {
        console.log(`[Extractor] ${file.originalname}...`);
        const { extracted, confidence, raw } = await extractInvoiceFields(file.path);

        run(
          `INSERT INTO invoices (id, session_id, filename, file_path, file_type, invoice_number, invoice_date, vendor_name, gstin, taxable_value, cgst, sgst, igst, total_amount, confidence_scores, raw_llm_response, extracted_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            invoiceId, sid, file.originalname, file.path, fileType,
            extracted.invoice_number || null, extracted.invoice_date || null,
            extracted.vendor_name || null, extracted.gstin || null,
            extracted.taxable_value || null, extracted.cgst || null,
            extracted.sgst || null, extracted.igst || null,
            extracted.total_amount || null,
            JSON.stringify(confidence), raw, now,
          ]
        );

        results.push({ id: invoiceId, filename: file.originalname, status: 'extracted', extracted, confidence });
      } catch (e) {
        console.error(`[Extractor] Error on ${file.originalname}:`, e.message);
        run(
          `INSERT INTO invoices (id, session_id, filename, file_path, file_type, extracted_at) VALUES (?, ?, ?, ?, ?, ?)`,
          [invoiceId, sid, file.originalname, file.path, fileType, now]
        );
        errors.push({ filename: file.originalname, error: e.message });
        results.push({ id: invoiceId, filename: file.originalname, status: 'extraction_failed', error: e.message });
      }
    }

    const count = queryOne('SELECT COUNT(*) as cnt FROM invoices WHERE session_id = ?', [sid]);
    run('UPDATE sessions SET invoice_count = ? WHERE id = ?', [count?.cnt || 0, sid]);

    res.json({ session_id: sid, uploaded: results.length, results, errors });
  });
});

/**
 * POST /api/upload/ledger?session_id=xxx
 */
router.post('/ledger', (req, res) => {
  const sid = req.query.session_id;
  if (!sid) return res.status(400).json({ error: 'session_id is required' });

  const upload = multer({ storage: makeStorage(sid), fileFilter: csvFilter }).single('ledger');
  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: 'No ledger file' });

    try {
      const rows = await parseCsvOrXlsx(req.file.path);
      if (!Array.isArray(rows) || rows.length === 0) {
        return res.status(400).json({ error: 'Ledger file is empty or could not be parsed' });
      }
      for (const r of rows) {
        run(
          `INSERT INTO ledger_rows (session_id, ledger_invoice_number, ledger_vendor_name, ledger_date, ledger_amount, ledger_gstin, cost_center, account_code, description)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            sid,
            r.ledger_invoice_number || r['Invoice Number'] || r['invoice_number'] || null,
            r.ledger_vendor_name || r['Vendor Name'] || r['vendor_name'] || null,
            r.ledger_date || r['Date'] || r['date'] || null,
            parseFloat(r.ledger_amount || r['Amount'] || r['amount'] || 0) || null,
            r.ledger_gstin || r['GSTIN'] || r['gstin'] || null,
            r.cost_center || r['Cost Center'] || null,
            r.account_code || r['Account Code'] || null,
            r.description || r['Description'] || null,
          ]
        );
      }
      run('UPDATE sessions SET ledger_filename = ? WHERE id = ?', [req.file.originalname, sid]);
      res.json({ session_id: sid, rows_imported: rows.length });
    } catch (e) {
      res.status(500).json({ error: `Failed to parse ledger: ${e.message}` });
    }
  });
});

/**
 * POST /api/upload/vendors?session_id=xxx
 */
router.post('/vendors', (req, res) => {
  const sid = req.query.session_id;
  if (!sid) return res.status(400).json({ error: 'session_id is required' });

  const upload = multer({ storage: makeStorage(sid), fileFilter: csvFilter }).single('vendors');
  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: 'No vendor file' });

    try {
      const rows = await parseCsvOrXlsx(req.file.path);
      if (!Array.isArray(rows) || rows.length === 0) {
        return res.status(400).json({ error: 'Vendor master file is empty or could not be parsed' });
      }
      for (const r of rows) {
        run(
          `INSERT INTO vendor_master (session_id, vendor_name, gstin, vendor_category, pan, state, approved, credit_limit, payment_terms)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            sid,
            r.vendor_name || r['Vendor Name'] || r['vendor_name'] || '',
            r.gstin || r['GSTIN'] || null,
            r.vendor_category || r['Category'] || r['vendor_category'] || null,
            r.pan || r['PAN'] || null,
            r.state || r['State'] || null,
            (r.approved === 'TRUE' || r.approved === true || r.approved === 1) ? 1 : 0,
            parseFloat(r.credit_limit || 0) || null,
            r.payment_terms || r['Payment Terms'] || null,
          ]
        );
      }
      run('UPDATE sessions SET vendor_filename = ? WHERE id = ?', [req.file.originalname, sid]);
      res.json({ session_id: sid, vendors_imported: rows.length });
    } catch (e) {
      res.status(500).json({ error: `Failed to parse vendor master: ${e.message}` });
    }
  });
});

/**
 * GET /api/upload/preview/:invoiceId
 */
router.get('/preview/:invoiceId', (req, res) => {
  const inv = queryOne('SELECT * FROM invoices WHERE id = ?', [req.params.invoiceId]);
  if (!inv) return res.status(404).json({ error: 'Invoice not found' });
  if (!fs.existsSync(inv.file_path)) return res.status(404).json({ error: 'File not on disk' });

  const mimeTypes = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg' };
  res.setHeader('Content-Type', mimeTypes[inv.file_type] || 'application/octet-stream');
  res.setHeader('Content-Disposition', `inline; filename="${inv.filename}"`);
  fs.createReadStream(inv.file_path).pipe(res);
});

async function parseCsvOrXlsx(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.csv') {
    return new Promise((resolve, reject) => {
      const { parse } = require('csv-parse');
      const records = [];
      fs.createReadStream(filePath)
        .pipe(parse({ columns: true, skip_empty_lines: true, trim: true }))
        .on('data', r => records.push(r))
        .on('end', () => resolve(records))
        .on('error', reject);
    });
  } else {
    const XLSX = require('xlsx');
    const wb = XLSX.readFile(filePath);
    const ws = wb.Sheets[wb.SheetNames[0]];
    return XLSX.utils.sheet_to_json(ws);
  }
}

module.exports = router;
