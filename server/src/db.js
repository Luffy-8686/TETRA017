/**
 * SQLite via sql.js (pure JavaScript — no native build tools needed)
 * Data is persisted to disk as a binary file and loaded on startup.
 */
const fs = require('fs');
const path = require('path');
const config = require('./config');

let db = null;
let SqlJs = null;
let inTransaction = false; // Guard: don't persist during a transaction

/**
 * Save the database to disk (skip if inside a transaction)
 */
function persistDb() {
  if (!db || inTransaction) return;
  try {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(config.DB_PATH, buffer);
  } catch (e) {
    console.error('[DB] persistDb error:', e.message);
  }
}

/**
 * Initialize sql.js and return a db instance
 */
async function initDb() {
  if (db) return db;

  if (!SqlJs) {
    SqlJs = await require('sql.js')();
  }

  if (fs.existsSync(config.DB_PATH)) {
    const fileBuffer = fs.readFileSync(config.DB_PATH);
    db = new SqlJs.Database(fileBuffer);
  } else {
    db = new SqlJs.Database();
  }

  initSchema();
  return db;
}

function initSchema() {
  const schema = `
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      invoice_count INTEGER DEFAULT 0,
      exception_count INTEGER DEFAULT 0,
      total_risk_value REAL DEFAULT 0,
      ledger_filename TEXT,
      vendor_filename TEXT
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      filename TEXT NOT NULL,
      file_path TEXT NOT NULL,
      file_type TEXT NOT NULL,
      invoice_number TEXT,
      invoice_date TEXT,
      vendor_name TEXT,
      gstin TEXT,
      taxable_value REAL,
      cgst REAL,
      sgst REAL,
      igst REAL,
      total_amount REAL,
      confidence_scores TEXT,
      raw_llm_response TEXT,
      extracted_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ledger_rows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      ledger_invoice_number TEXT,
      ledger_vendor_name TEXT,
      ledger_date TEXT,
      ledger_amount REAL,
      ledger_gstin TEXT,
      cost_center TEXT,
      account_code TEXT,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS vendor_master (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      vendor_name TEXT NOT NULL,
      gstin TEXT,
      vendor_category TEXT,
      pan TEXT,
      state TEXT,
      approved INTEGER DEFAULT 1,
      credit_limit REAL,
      payment_terms TEXT
    );

    CREATE TABLE IF NOT EXISTS exceptions (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      invoice_id TEXT NOT NULL,
      ledger_row_id INTEGER,
      exception_type TEXT NOT NULL,
      description TEXT NOT NULL,
      risk_score INTEGER NOT NULL DEFAULT 0,
      risk_tier TEXT NOT NULL DEFAULT 'LOW',
      confidence_factor REAL DEFAULT 1.0,
      source_invoice_filename TEXT,
      source_ledger_row TEXT,
      duplicate_invoice_id TEXT,
      created_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING',
      reviewed_at TEXT,
      review_note TEXT
    );

    CREATE TABLE IF NOT EXISTS audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      invoice_id TEXT NOT NULL,
      invoice_number TEXT,
      vendor_name TEXT,
      check_type TEXT NOT NULL,
      result TEXT NOT NULL,
      detail TEXT,
      risk_score INTEGER,
      checked_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS vendor_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      vendor_name TEXT NOT NULL,
      gstin TEXT,
      total_invoices INTEGER DEFAULT 0,
      total_amount REAL DEFAULT 0,
      exception_count INTEGER DEFAULT 0,
      accepted_count INTEGER DEFAULT 0,
      rejected_count INTEGER DEFAULT 0,
      trust_score INTEGER DEFAULT 100,
      trust_label TEXT DEFAULT 'TRUSTED',
      last_exception_type TEXT,
      last_invoice_date TEXT,
      in_vendor_master INTEGER DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_invoices_session ON invoices(session_id);
    CREATE INDEX IF NOT EXISTS idx_exceptions_session ON exceptions(session_id);
    CREATE INDEX IF NOT EXISTS idx_exceptions_type ON exceptions(exception_type);
    CREATE INDEX IF NOT EXISTS idx_audit_session ON audit_log(session_id);
    CREATE INDEX IF NOT EXISTS idx_vendor_profiles_session ON vendor_profiles(session_id);
  `;
  db.run(schema);

  /* Migration: add new columns to existing DB if upgrading */
  try { db.run(`ALTER TABLE exceptions ADD COLUMN status TEXT NOT NULL DEFAULT 'PENDING'`); } catch {}
  try { db.run(`ALTER TABLE exceptions ADD COLUMN reviewed_at TEXT`); } catch {}
  try { db.run(`ALTER TABLE exceptions ADD COLUMN review_note TEXT`); } catch {}

  persistDb();
}


/**
 * Execute a SELECT query and return all rows as plain objects
 */
function queryAll(sql, params = []) {
  try {
    const stmt = db.prepare(sql);
    if (params.length > 0) stmt.bind(params);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  } catch (e) {
    console.error('[DB] queryAll error:', sql.slice(0, 80), e.message);
    throw e;
  }
}

/**
 * Execute a SELECT query and return the first row (or null)
 */
function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows[0] || null;
}

/**
 * Execute a write query (INSERT / UPDATE / DELETE)
 * Automatically persists to disk unless inside a transaction.
 */
function run(sql, params = []) {
  try {
    db.run(sql, params);
    if (!inTransaction) persistDb();
  } catch (e) {
    console.error('[DB] run error:', sql.slice(0, 80), e.message);
    throw e;
  }
}

/**
 * Execute multiple writes atomically.
 * Wraps in BEGIN/COMMIT and persists once at the end.
 * Individual run() calls inside fn() will NOT trigger extra persists.
 */
function runTransaction(fn) {
  if (inTransaction) {
    // Already inside a transaction — just run directly
    fn();
    return;
  }
  inTransaction = true;
  try {
    db.run('BEGIN TRANSACTION');
    fn();
    db.run('COMMIT');
    inTransaction = false;
    persistDb();
  } catch (e) {
    inTransaction = false;
    try {
      db.run('ROLLBACK');
    } catch (rollbackErr) {
      console.error('[DB] Rollback failed (transaction may have already ended):', rollbackErr.message);
    }
    throw e;
  }
}

module.exports = { initDb, queryAll, queryOne, run, runTransaction, persistDb };
