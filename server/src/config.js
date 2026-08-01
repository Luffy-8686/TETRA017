require('dotenv').config();

module.exports = {
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  PORT: parseInt(process.env.PORT || '5000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  UPLOAD_DIR: require('path').join(__dirname, '..', 'uploads'),
  DB_PATH: require('path').join(__dirname, '..', 'invoiceguard.db'),
  // GSTIN regex: 15-char Indian GST Identification Number
  GSTIN_REGEX: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/,
  // Risk score thresholds
  RISK_TIERS: {
    HIGH: 67,
    MEDIUM: 34,
    LOW: 0,
  },
  // Base risk scores per exception type
  RISK_WEIGHTS: {
    DUPLICATE: 90,
    AMOUNT_MISMATCH: 75,
    MISSING_LEDGER: 60,
    VENDOR_NOT_IN_MASTER: 55,
    INVALID_GSTIN: 50,
    DATE_MISMATCH: 40,
    UNUSUAL_ACTIVITY: 35,
  },
};
