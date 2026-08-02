require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const config = require('./config');
const { initDb } = require('./db');

const uploadRoutes  = require('./routes/upload');
const sessionRoutes = require('./routes/sessions');
const resultRoutes  = require('./routes/results');
const vendorRoutes  = require('./routes/vendors');
const scanRoutes    = require('./routes/scan');

const app = express();

const ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:3000',
  config.CLIENT_URL,
].filter(Boolean);

// Middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || ALLOWED_ORIGINS.includes(origin)) callback(null, true);
    else callback(new Error(`CORS: origin ${origin} not allowed`));
  },
  credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));

// Health
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'InvoiceGuard API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    gemini_configured: !!config.GEMINI_API_KEY,
  });
});

// Root info
app.get('/', (req, res) => {
  res.json({
    name: 'InvoiceGuard — AI-Powered Invoice Risk Scanner',
    version: '1.0.0',
    hackathon: 'TetraTHON 2026 — Track C: FinTech, PS-1',
    endpoints: {
      health:             'GET  /api/health',
      createSession:      'POST /api/upload/session',
      uploadInvoices:     'POST /api/upload/invoices?session_id=',
      uploadLedger:       'POST /api/upload/ledger?session_id=',
      uploadVendors:      'POST /api/upload/vendors?session_id=',
      previewInvoice:     'GET  /api/upload/preview/:invoiceId',
      processSession:     'POST /api/sessions/process?session_id=',
      listSessions:       'GET  /api/sessions',
      exceptions:         'GET  /api/results/exceptions?session_id=',
      updateStatus:       'PATCH /api/results/exceptions/:id/status',
      auditLog:           'GET  /api/results/audit-log?session_id=',
      stats:              'GET  /api/results/stats?session_id=',
      invoices:           'GET  /api/results/invoices?session_id=',
      vendorProfiles:     'GET  /api/vendors/profiles?session_id=',
      computeVendors:     'POST /api/vendors/compute?session_id=',
      allTimeVendors:     'GET  /api/vendors/all-time',
    },
  });
});

// Routes
app.use('/api/upload',   uploadRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/results',  resultRoutes);
app.use('/api/vendors',  vendorRoutes);
app.use('/api/scan',     scanRoutes);

// 404
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(err.statusCode || 500).json({
    error: err.message || 'Internal Server Error',
    ...(config.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// Start server after DB is initialized
(async () => {
  try {
    await initDb();
    console.log('✅ Database initialized');
    app.listen(config.PORT, () => {
      console.log(`\n🚀 InvoiceGuard API running on http://localhost:${config.PORT}`);
      console.log(`🔑 Gemini API: ${config.GEMINI_API_KEY ? '✅ Configured' : '❌ Missing'}`);
      console.log(`📦 DB: ${config.DB_PATH}`);
      console.log(`📁 Uploads: ${config.UPLOAD_DIR}\n`);
    });
  } catch (err) {
    console.error('Failed to initialize:', err);
    process.exit(1);
  }
})();

module.exports = app;
