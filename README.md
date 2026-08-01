# 🛡️ InvoiceGuard — AI-Powered Invoice Risk Scanner
### TetraTHON 2026 · Track C: FinTech · Problem Statement 1

> An AI-powered prototype that reads invoices in PDF or HTML format, extracts relevant fields using **Google Gemini 1.5 Flash Vision AI**, reconciles them against a purchase ledger and vendor master, and surfaces anomalies with a clear audit trail and risk scoring — all on a clean, audit-friendly dashboard.

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ installed
- A **Google Gemini API Key** (free at [aistudio.google.com](https://aistudio.google.com))

### 1. Set up environment
```bash
# Server env (already configured if you followed setup)
echo "GEMINI_API_KEY=your_key_here" > server/.env
```

### 2. Install dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 3. Start both servers
```bash
# Terminal 1 — Backend (port 5000)
cd server && npm run dev

# Terminal 2 — Frontend (port 5173)
cd client && npm run dev
```

### 4. Open browser
Navigate to: **http://localhost:5173**

Or simply double-click **START_APP.bat** in the project root.

---

## 🎬 Demo Walkthrough (2–3 minutes)

### Step 1 — Generate demo invoices
```bash
node scripts/generate_demo_invoices.js
```
This creates 18 synthetic invoice HTML files in `demo_data/invoices/`.

### Step 2 — Upload to the app
1. Go to http://localhost:5173
2. Upload all files from `demo_data/invoices/` (select all, multi-file)
3. Upload `demo_data/purchase_ledger.csv`
4. Upload `demo_data/vendor_master.csv`
5. Click **"Extract & Analyse →"**

### Step 3 — Watch AI extraction + processing
- Gemini 1.5 Flash extracts all fields from each invoice (~5–10s per invoice)
- Reconciliation engine runs 7 anomaly checks automatically
- Dashboard loads with flagged exceptions sorted by risk score

### Step 4 — Explore the dashboard
- Filter by **HIGH** risk → see duplicate, amount mismatch, invalid GSTIN
- Click any exception row → detail drawer opens with invoice preview, field comparison, confidence scores
- Switch to **Audit Log** tab → searchable record of every check performed

---

## 🔍 Anomaly Types Detected

| Exception | Risk Score | Demo Invoice |
|---|---|---|
| 🔁 Duplicate Invoice | **90 HIGH** | `INV-2024-001_TechSupplies_DUPLICATE.html` |
| 💰 Amount Mismatch | **75 HIGH** | `INV-2024-006_OfficeMart_AmountMismatch.html` |
| 📭 Missing Ledger | **60 MEDIUM** | `INV-2024-007_PrintPro_MissingLedger.html` |
| 🏢 Unknown Vendor | **55 MEDIUM** | `INV-2024-005_SkyNet_UnknownVendor.html` |
| 🔴 Invalid GSTIN | **50 MEDIUM** | `INV-2024-004_GlobalTrade_InvalidGSTIN.html` |
| 📈 Unusual Activity | **35 LOW** | `INV-2024-017_Sharma_UnusualAmount.html` |

---

## 🏗️ Architecture

```
Browser (React 18 + Vite + Tailwind CSS v4)
    ↕  REST API (axios)
Express.js API (Node 18, port 5000)
    ├── POST /api/upload/session         — create session
    ├── POST /api/upload/invoices        — upload + Gemini extraction
    ├── POST /api/upload/ledger          — CSV/XLSX ledger import
    ├── POST /api/upload/vendors         — CSV/XLSX vendor master import
    ├── POST /api/sessions/process       — run reconciliation + risk scoring
    ├── GET  /api/results/exceptions     — filterable exception list
    ├── GET  /api/results/audit-log      — searchable audit trail
    ├── GET  /api/results/stats          — summary statistics
    └── GET  /api/upload/preview/:id     — serve invoice file for preview
    ↕
Google Gemini 1.5 Flash (Vision + JSON mode)
    ↕
SQLite via sql.js (invoiceguard.db — zero config, pure JS)
```

### How Extraction Works
1. Invoice file (HTML/PDF/PNG) is uploaded to the server
2. File is base64-encoded and sent to **Gemini 1.5 Flash** with a structured JSON prompt
3. Gemini returns `responseMimeType: "application/json"` — directly parseable, no regex
4. Per-field confidence is computed heuristically: format validity + cross-field consistency (taxable + GST ≈ total)
5. All fields + confidence stored in SQLite

### How Matching Works
- Invoice number: exact match after normalization (remove spaces, dashes, uppercase)
- Vendor name: fuzzy match using Levenshtein distance (threshold 75%) — handles "Pvt Ltd" vs "Pvt. Ltd."
- Amount mismatch threshold: >2% variance from ledger amount
- Unusual activity: z-score > 2.0 vs vendor's historical invoice amounts

---

## 📁 Project Structure

```
Tetrathon/
├── server/                  Express.js API
│   ├── src/
│   │   ├── index.js         Entry point
│   │   ├── config.js        Constants, risk weights
│   │   ├── db.js            sql.js SQLite (pure JS)
│   │   ├── routes/
│   │   │   ├── upload.js    File upload + extraction
│   │   │   ├── sessions.js  Process + session CRUD
│   │   │   └── results.js   Exceptions, audit log, stats
│   │   └── services/
│   │       ├── extractor.js   Gemini Vision API call
│   │       ├── reconciler.js  7 anomaly check engine
│   │       ├── riskScorer.js  0–100 risk scoring
│   │       └── auditLogger.js Full audit trail
│   └── uploads/             Uploaded files (gitignored)
│
├── client/                  React 18 + Vite + Tailwind
│   └── src/
│       ├── pages/
│       │   ├── UploadPage.jsx
│       │   ├── ProcessingPage.jsx
│       │   └── DashboardPage.jsx
│       ├── components/
│       │   ├── ExceptionDetailDrawer.jsx
│       │   ├── SummaryCards.jsx
│       │   └── AuditLogTable.jsx
│       └── api/client.js    Axios API client
│
├── demo_data/
│   ├── invoices/            18 synthetic HTML invoices
│   ├── purchase_ledger.csv
│   └── vendor_master.csv
│
└── scripts/
    └── generate_demo_invoices.js
```

---

## ⚙️ Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Frontend | React 18 + Vite + Tailwind v4 | Fast, modern, great DX |
| Backend | Node.js + Express.js | Fast scaffold, async-ready |
| AI/LLM | Google Gemini 1.5 Flash | Vision + JSON mode, free tier |
| Database | sql.js (pure JS SQLite) | Zero native deps — runs anywhere |
| Data parsing | csv-parse + xlsx | CSV and Excel support |

---

## 🔒 Security Notes
- API key stored in `.env` (gitignored)
- Helmet.js for HTTP security headers
- File type validation on all uploads
- CORS restricted to localhost in development

---

*Built for TetraTHON 2026 — Track C: FinTech, Problem Statement 1*
*"AI-Powered Invoice Risk Scanner for MSMEs and Audit Teams"*
