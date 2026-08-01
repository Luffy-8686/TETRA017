import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { createSession, uploadInvoices, uploadLedger, uploadVendors } from '../api/client';

function DropZone({ label, accept, multiple, icon, onFiles, files, color = 'teal' }) {
  const [dragging, setDragging] = useState(false);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const dropped = Array.from(e.dataTransfer.files);
    onFiles(dropped);
  }, [onFiles]);

  const handleChange = (e) => onFiles(Array.from(e.target.files));

  const colors = {
    teal: 'border-teal-500/40 hover:border-teal-400 hover:bg-teal-500/5',
    gold: 'border-gold-400/40 hover:border-gold-400 hover:bg-gold-400/5',
    emerald: 'border-emerald-400/40 hover:border-emerald-400 hover:bg-emerald-400/5',
  };

  return (
    <div
      className={`relative border-2 border-dashed rounded-2xl p-6 transition-all duration-200 cursor-pointer
        ${dragging ? 'border-teal-400 bg-teal-500/10 scale-[1.01]' : colors[color]}
        ${files.length > 0 ? 'border-emerald-500/60 bg-emerald-500/5' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => document.getElementById(`file-${label}`).click()}
    >
      <input
        id={`file-${label}`}
        type="file"
        className="hidden"
        accept={accept}
        multiple={multiple}
        onChange={handleChange}
      />
      <div className="text-center">
        <div className="text-4xl mb-3">{icon}</div>
        <div className="font-semibold text-white text-sm">{label}</div>
        {files.length === 0 ? (
          <div className="text-xs text-slate-400 mt-1">
            Drag & drop or click to select • {accept}
          </div>
        ) : (
          <div className="mt-2 space-y-1">
            {files.map((f, i) => (
              <div key={i} className="flex items-center justify-center gap-2 text-xs text-emerald-400">
                <span>✓</span>
                <span className="truncate max-w-[200px]">{f.name}</span>
                <span className="text-slate-500">({(f.size / 1024).toFixed(0)} KB)</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StepBadge({ num, label, done }) {
  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all duration-200
      ${done ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-white/10 bg-white/5'}`}>
      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold
        ${done ? 'bg-emerald-500 text-white' : 'bg-white/10 text-slate-400'}`}>
        {done ? '✓' : num}
      </div>
      <span className={`text-sm font-medium ${done ? 'text-emerald-400' : 'text-slate-300'}`}>{label}</span>
    </div>
  );
}

export default function UploadPage() {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();

  const [invoiceFiles, setInvoiceFiles] = useState([]);
  const [ledgerFile, setLedgerFile] = useState([]);
  const [vendorFile, setVendorFile] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({ step: '', pct: 0, message: '' });
  const [error, setError] = useState('');

  const canProceed = invoiceFiles.length > 0 && ledgerFile.length > 0 && vendorFile.length > 0;

  const handleUseDemoData = () => {
    // Tell user to use demo_data folder
    setError('');
    alert('Demo data is in the demo_data/ folder in the project root.\nUpload:\n• demo_data/invoices/*.pdf (or .png) files\n• demo_data/purchase_ledger.csv\n• demo_data/vendor_master.csv');
  };

  const handleUpload = async () => {
    if (!canProceed) return;
    setError('');
    setUploading(true);

    try {
      // Step 1: Create session
      setProgress({ step: 'session', pct: 5, message: 'Creating processing session...' });
      const { session_id } = await createSession();
      dispatch({ type: 'SET_SESSION', payload: session_id });
      dispatch({ type: 'SET_STATUS', payload: 'uploading' });

      // Step 2: Upload ledger
      setProgress({ step: 'ledger', pct: 15, message: 'Uploading purchase ledger...' });
      await uploadLedger(session_id, ledgerFile[0]);
      dispatch({ type: 'SET_LEDGER', payload: true });

      // Step 3: Upload vendor master
      setProgress({ step: 'vendors', pct: 25, message: 'Uploading vendor master...' });
      await uploadVendors(session_id, vendorFile[0]);
      dispatch({ type: 'SET_VENDOR', payload: true });

      // Step 4: Upload + extract invoices (slow — LLM calls)
      setProgress({ step: 'invoices', pct: 30, message: `Uploading ${invoiceFiles.length} invoice(s) — AI extraction in progress...` });
      const result = await uploadInvoices(session_id, invoiceFiles, (progressEvent) => {
        const pct = 30 + Math.round((progressEvent.loaded / progressEvent.total) * 60);
        setProgress({ step: 'invoices', pct, message: `Extracting invoice fields with Gemini AI... (${pct}%)` });
      });

      dispatch({ type: 'SET_INVOICES', payload: result.results });
      dispatch({ type: 'SET_STATUS', payload: 'uploaded' });
      setProgress({ step: 'done', pct: 100, message: `✅ Extracted ${result.uploaded} invoices!` });

      setTimeout(() => navigate('/processing'), 800);
    } catch (err) {
      setError(err.message);
      setUploading(false);
      dispatch({ type: 'SET_STATUS', payload: 'failed' });
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      {/* Hero header */}
      <div className="text-center mb-10 animate-fade-in-up">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-teal-500/10 border border-teal-500/20 text-teal-400 text-xs font-medium mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
          TetraTHON 2026 · Track C: FinTech · PS-1
        </div>
        <h1 className="text-4xl font-display font-bold text-white mb-3">
          AI-Powered <span className="gradient-text">Invoice Risk Scanner</span>
        </h1>
        <p className="text-slate-400 text-lg max-w-2xl mx-auto">
          Upload your invoices, purchase ledger, and vendor master. Gemini AI extracts fields and our reconciliation engine flags anomalies instantly.
        </p>
      </div>

      {/* Steps guide */}
      <div className="grid grid-cols-3 gap-3 mb-8">
        <StepBadge num="1" label="Upload Invoices (PDF/PNG)" done={invoiceFiles.length > 0} />
        <StepBadge num="2" label="Upload Purchase Ledger (CSV)" done={ledgerFile.length > 0} />
        <StepBadge num="3" label="Upload Vendor Master (CSV)" done={vendorFile.length > 0} />
      </div>

      {/* Upload zones */}
      <div className="glass rounded-2xl p-6 mb-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-white font-semibold text-lg">Upload Files</h2>
          <button
            onClick={handleUseDemoData}
            className="text-xs text-teal-400 border border-teal-500/30 px-3 py-1.5 rounded-lg hover:bg-teal-500/10 transition-colors"
          >
            📂 Where's demo data?
          </button>
        </div>

        {/* Invoices — big zone */}
        <div className="mb-4">
          <DropZone
            label={`Invoice Files (${invoiceFiles.length > 0 ? invoiceFiles.length + ' selected' : 'Select multiple'})`}
            accept=".pdf,.png,.jpg,.jpeg"
            multiple
            icon="📄"
            onFiles={setInvoiceFiles}
            files={invoiceFiles}
            color="teal"
          />
        </div>

        {/* Ledger + Vendor side by side */}
        <div className="grid grid-cols-2 gap-4">
          <DropZone
            label="Purchase Ledger"
            accept=".csv,.xlsx"
            multiple={false}
            icon="📊"
            onFiles={setLedgerFile}
            files={ledgerFile}
            color="gold"
          />
          <DropZone
            label="Vendor Master"
            accept=".csv,.xlsx"
            multiple={false}
            icon="🏢"
            onFiles={setVendorFile}
            files={vendorFile}
            color="emerald"
          />
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm">
          ⚠️ {error}
        </div>
      )}

      {/* Progress bar */}
      {uploading && (
        <div className="mb-4 glass rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-300">{progress.message}</span>
            <span className="text-sm font-mono text-teal-400">{progress.pct}%</span>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-teal-500 to-teal-400 rounded-full transition-all duration-500"
              style={{ width: `${progress.pct}%` }}
            />
          </div>
          <p className="text-xs text-slate-500 mt-2">
            ⏳ AI extraction takes ~5–10 seconds per invoice. Please wait...
          </p>
        </div>
      )}

      {/* CTA */}
      <button
        onClick={handleUpload}
        disabled={!canProceed || uploading}
        className={`w-full py-4 rounded-2xl font-semibold text-lg transition-all duration-200 
          ${canProceed && !uploading
            ? 'bg-gradient-to-r from-teal-500 to-teal-400 text-navy-900 hover:opacity-90 hover:scale-[1.01] shadow-lg glow-teal'
            : 'bg-white/10 text-slate-500 cursor-not-allowed'}`}
      >
        {uploading ? '⚙️ Processing with Gemini AI...' : canProceed ? '🚀 Extract & Analyse →' : 'Select all three file types to continue'}
      </button>

      {/* Info cards */}
      <div className="grid grid-cols-3 gap-4 mt-8 text-center">
        {[
          { icon: '🤖', title: 'Gemini Vision AI', desc: 'Extracts all invoice fields with confidence scoring' },
          { icon: '🔍', title: '7 Anomaly Checks', desc: 'Duplicates, GSTIN, mismatches, unusual activity' },
          { icon: '📊', title: 'Risk Scored Dashboard', desc: 'Every exception ranked HIGH / MEDIUM / LOW' },
        ].map(card => (
          <div key={card.title} className="glass-strong rounded-xl p-4">
            <div className="text-2xl mb-2">{card.icon}</div>
            <div className="text-white font-semibold text-sm mb-1">{card.title}</div>
            <div className="text-slate-400 text-xs">{card.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
