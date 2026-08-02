import { useState, useRef, useCallback } from 'react';

/* ── Helpers ───────────────────────────────────────── */
function isPdf(dataUrl) {
  return dataUrl?.startsWith('data:application/pdf');
}

function PreviewMedia({ src, alt = 'Invoice preview', style = {} }) {
  if (!src) return null;
  if (isPdf(src)) {
    return (
      <iframe
        src={src}
        title={alt}
        style={{
          width: '100%', height: 420, border: 'none', display: 'block',
          borderRadius: 8, background: '#fff', ...style,
        }}
      />
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      style={{ maxWidth: '100%', maxHeight: 420, objectFit: 'contain', display: 'block', margin: '0 auto', ...style }}
    />
  );
}

export default function ScanPage() {
  const [mode,       setMode]       = useState('idle'); // idle | camera | preview | result
  const [imgSrc,     setImgSrc]     = useState(null);
  const [fileType,   setFileType]   = useState('image'); // 'image' | 'pdf'
  const [scanning,   setScanning]   = useState(false);
  const [result,     setResult]     = useState(null);
  const [error,      setError]      = useState(null);
  const [stream,     setStream]     = useState(null);
  const videoRef  = useRef(null);
  const canvasRef = useRef(null);
  const fileRef   = useRef(null);

  /* ── Camera ───────────────────────────────────────── */
  const openCamera = async () => {
    setError(null);
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
      });
      setStream(s);
      setMode('camera');
      setTimeout(() => { if (videoRef.current) videoRef.current.srcObject = s; }, 100);
    } catch(e) {
      setError('Camera access denied. Please upload a file instead.');
    }
  };

  const capture = useCallback(() => {
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setImgSrc(dataUrl);
    setFileType('image');
    stopCamera();
    setMode('preview');
  }, []);

  const stopCamera = () => {
    if (stream) { stream.getTracks().forEach(t => t.stop()); setStream(null); }
  };

  /* ── File upload ──────────────────────────────────── */
  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImgSrc(ev.target.result);
      setFileType(file.type === 'application/pdf' ? 'pdf' : 'image');
      setMode('preview');
    };
    reader.readAsDataURL(file);
  };

  /* ── Analyse ──────────────────────────────────────── */
  const analyse = async () => {
    if (!imgSrc) return;
    setScanning(true); setError(null); setResult(null);
    try {
      const resp = await fetch('http://localhost:5000/api/scan/analyse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: imgSrc }),
      });

      const data = await resp.json();

      // 422 = not an invoice
      if (resp.status === 422 || data.error === 'not_an_invoice') {
        setError(`⚠️ ${data.message || 'This does not appear to be an invoice. Please upload a valid invoice image.'}`);
        setMode('preview');
        return;
      }

      // 429 = Gemini quota exceeded
      if (resp.status === 429 || data.error === 'quota_exceeded') {
        setError('🚦 Gemini AI quota exceeded (free-tier limit reached). Please wait ~1 minute and try again.');
        return;
      }

      if (!resp.ok) {
        throw new Error(data.error || `Server error ${resp.status}`);
      }

      setResult(data);
      setMode('result');
    } catch(e) {
      // Show a short, clean error — never dump raw API text
      const msg = e.message || '';
      if (msg.includes('429') || msg.includes('quota') || msg.includes('Too Many')) {
        setError('🚦 Gemini AI quota exceeded. Please wait ~1 minute and try again.');
      } else if (msg.includes('fetch') || msg.includes('NetworkError') || msg.includes('Failed to fetch')) {
        setError('🔌 Cannot reach the backend server. Make sure it is running on port 5000.');
      } else {
        setError('❌ Analysis failed. Please try again with a clearer invoice image.');
      }
    } finally {
      setScanning(false);
    }
  };

  const reset = () => {
    stopCamera(); setMode('idle'); setImgSrc(null); setResult(null); setError(null);
  };

  /* ── Shared styles (theme-aware) ───────────────────── */
  const cardStyle = {
    background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 12,
  };

  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: '28px 20px' }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'Outfit,sans-serif', margin: 0 }}>
          ⊡ Invoice Scanner
        </h1>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
          Capture or upload a photo/PDF of any invoice for instant AI field extraction
        </p>
      </div>

      {error && (
        <div style={{
          background: '#4c1d1d', border: '1px solid #7f1d1d', borderRadius: 8,
          padding: '10px 14px', fontSize: 12, color: '#fca5a5', marginBottom: 16,
        }}>{error}</div>
      )}

      {/* ── IDLE ── */}
      {mode === 'idle' && (
        <div style={{
          ...cardStyle, border: '2px dashed var(--border-base)',
          padding: '48px 32px', textAlign: 'center',
        }}>
          <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.4 }}>📄</div>
          <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
            Scan an Invoice
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 28 }}>
            Use your camera to capture a photo, or upload an existing image or PDF
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={openCamera}
              style={{
                padding: '10px 22px', borderRadius: 8, fontSize: 13, fontWeight: 600,
                background: '#3b82f6', color: '#fff', border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 8,
                transition: 'all 0.2s',
              }}>
              📷 Open Camera
            </button>
            <button onClick={() => fileRef.current?.click()}
              style={{
                padding: '10px 22px', borderRadius: 8, fontSize: 13, fontWeight: 600,
                background: 'var(--bg-elevated)', color: 'var(--text-primary)',
                border: '1px solid var(--border-subtle)', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 8,
                transition: 'all 0.2s',
              }}>
              📁 Upload Image / PDF
            </button>
            <input ref={fileRef} type="file" accept="image/*,application/pdf"
              onChange={handleFile} style={{ display: 'none' }} />
          </div>

          {/* Tips */}
          <div style={{
            marginTop: 32, padding: '14px 16px',
            background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 10,
            textAlign: 'left',
          }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8, letterSpacing: '0.06em' }}>
              TIPS FOR BEST RESULTS
            </div>
            {[
              '📐 Hold the invoice flat, avoid shadows and glare',
              '🔤 Make sure all text is clearly legible',
              '📱 Landscape orientation works best for A4 invoices',
              '💡 Good lighting significantly improves accuracy',
              '📄 PDF uploads preserve full quality without camera distortion',
            ].map(t => (
              <div key={t} style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>{t}</div>
            ))}
          </div>
        </div>
      )}

      {/* ── CAMERA ── */}
      {mode === 'camera' && (
        <div style={{ ...cardStyle, overflow: 'hidden', position: 'relative' }}>
          <video ref={videoRef} autoPlay playsInline muted
            style={{ width: '100%', display: 'block', maxHeight: 480, objectFit: 'cover' }} />
          {/* Corner guides */}
          {[
            { top: 8, left: 8, borderTop: '2px solid #60a5fa', borderLeft: '2px solid #60a5fa' },
            { top: 8, right: 8, borderTop: '2px solid #60a5fa', borderRight: '2px solid #60a5fa' },
            { bottom: 56, left: 8, borderBottom: '2px solid #60a5fa', borderLeft: '2px solid #60a5fa' },
            { bottom: 56, right: 8, borderBottom: '2px solid #60a5fa', borderRight: '2px solid #60a5fa' },
          ].map((s, i) => (
            <div key={i} style={{ position: 'absolute', width: 24, height: 24, ...s }} />
          ))}
          <canvas ref={canvasRef} style={{ display: 'none' }} />
          <div style={{ padding: 16, display: 'flex', gap: 10, justifyContent: 'center', background: 'var(--bg-card)' }}>
            <button onClick={capture}
              style={{
                padding: '11px 28px', borderRadius: 8, fontSize: 14, fontWeight: 700,
                background: '#3b82f6', color: '#fff', border: 'none', cursor: 'pointer',
              }}>
              📸 Capture
            </button>
            <button onClick={reset}
              style={{
                padding: '11px 20px', borderRadius: 8, fontSize: 13,
                background: 'var(--bg-elevated)', color: 'var(--text-primary)',
                border: '1px solid var(--border-subtle)', cursor: 'pointer',
              }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ── PREVIEW ── */}
      {mode === 'preview' && imgSrc && (
        <div>
          <div style={{ ...cardStyle, overflow: 'hidden', marginBottom: 16, padding: fileType === 'pdf' ? 0 : 12, textAlign: 'center' }}>
            {/* PDF badge */}
            {fileType === 'pdf' && (
              <div style={{
                padding: '8px 16px', background: 'var(--bg-elevated)',
                borderBottom: '1px solid var(--border-subtle)',
                display: 'flex', alignItems: 'center', gap: 8,
                fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)',
              }}>
                <span>📄</span> PDF Preview
                <span style={{
                  marginLeft: 'auto', fontSize: 11, color: '#60a5fa',
                  background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)',
                  padding: '2px 8px', borderRadius: 4, fontWeight: 700,
                }}>PDF</span>
              </div>
            )}
            <PreviewMedia src={imgSrc} />
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={analyse} disabled={scanning}
              style={{
                flex: 1, padding: '11px 0', borderRadius: 8, fontSize: 14, fontWeight: 700,
                background: scanning ? '#1d4ed8' : 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                color: '#fff', border: 'none', cursor: scanning ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              }}>
              {scanning ? (
                <><span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⟳</span> Analysing…</>
              ) : '🔍 Analyse with AI'}
            </button>
            <button onClick={reset}
              style={{
                padding: '11px 20px', borderRadius: 8, fontSize: 13,
                background: 'var(--bg-elevated)', color: 'var(--text-primary)',
                border: '1px solid var(--border-subtle)', cursor: 'pointer',
              }}>
              Retake
            </button>
          </div>
        </div>
      )}

      {/* ── RESULT ── */}
      {mode === 'result' && result && (
        <div>
          {/* Thumbnail */}
          {imgSrc && !isPdf(imgSrc) && (
            <div style={{ marginBottom: 16, borderRadius: 10, overflow: 'hidden', height: 140 }}>
              <img src={imgSrc} alt="Invoice" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          )}
          {imgSrc && isPdf(imgSrc) && (
            <div style={{
              marginBottom: 16, padding: '10px 14px', ...cardStyle,
              display: 'flex', alignItems: 'center', gap: 10,
              fontSize: 13, color: 'var(--text-secondary)',
            }}>
              📄 <span>PDF Invoice Analysed</span>
              <span style={{ marginLeft: 'auto', fontSize: 11, color: '#34d399', fontWeight: 600 }}>✓ Extracted</span>
            </div>
          )}

          {/* Extracted fields */}
          <div style={{ ...cardStyle, padding: 20, marginBottom: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              ✓ Extracted Fields
              <span style={{ fontSize: 11, color: '#34d399', background: '#064e3b', border: '1px solid #065f46', padding: '2px 8px', borderRadius: 5 }}>
                AI
              </span>
            </div>
            {Object.entries(result.fields || {}).map(([k, v]) => (
              <div key={k} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '8px 0', borderBottom: '1px solid var(--border-subtle)',
              }}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                  {k.replace(/_/g, ' ')}
                </span>
                <span style={{
                  fontSize: 13, fontWeight: 600,
                  color: v ? 'var(--text-primary)' : 'var(--text-muted)',
                  fontStyle: v ? 'normal' : 'italic', fontFamily: 'monospace',
                }}>
                  {v || 'Not found'}
                </span>
              </div>
            ))}
          </div>

          {/* Risk flags */}
          {result.flags && result.flags.length > 0 && (
            <div style={{ background: '#4c1d1d', border: '1px solid #7f1d1d', borderRadius: 10, padding: 14, marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#fca5a5', marginBottom: 8 }}>⚠ Risk Flags Detected</div>
              {result.flags.map((f, i) => (
                <div key={i} style={{ fontSize: 12, color: '#f87171', marginBottom: 4 }}>• {f}</div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={reset}
              style={{
                padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600,
                background: 'var(--bg-elevated)', color: 'var(--text-primary)',
                border: '1px solid var(--border-subtle)', cursor: 'pointer',
              }}>
              ← Scan Another
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const DEMO_RESULT = {
  fields: {
    invoice_number: 'INV-2024-001',
    vendor_name: 'TechSupplies Pvt Ltd',
    invoice_date: '2024-10-15',
    gstin: '27AABCT1332L1ZX',
    taxable_value: '₹42,373',
    cgst: '₹3,814',
    sgst: '₹3,814',
    igst: null,
    total_amount: '₹50,000',
  },
  flags: [],
};
