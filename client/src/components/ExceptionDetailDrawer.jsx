import { StatusButtons, TIER_COLORS } from './ExceptionRow';
import { getPreviewUrl } from '../api/client';

const TYPE_LABELS = {
  DUPLICATE:            '🔁 Duplicate Invoice',
  AMOUNT_MISMATCH:      '💰 Amount Mismatch',
  MISSING_LEDGER:       '📭 Missing Ledger Entry',
  VENDOR_NOT_IN_MASTER: '🏢 Unknown Vendor',
  INVALID_GSTIN:        '🔴 Invalid GSTIN Format',
  DATE_MISMATCH:        '📅 Date Mismatch',
  UNUSUAL_ACTIVITY:     '📈 Unusual Vendor Activity',
};

function fmt(v) {
  if (v === null || v === undefined) return null;
  return String(v);
}
function fmtMoney(v) {
  if (!v && v !== 0) return null;
  return '₹' + Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

function FieldRow({ label, val, valLedger, mono }) {
  const hasVal = val !== null && val !== undefined;
  const hasLedger = valLedger !== undefined;
  const mismatch = hasLedger && hasVal && valLedger !== null && String(val) !== String(valLedger);

  return (
    <div style={{
      display:'grid', gridTemplateColumns: hasLedger ? '1fr 1fr 1fr' : '1fr 1fr',
      gap:8, padding:'9px 0',
      borderBottom:'1px solid #374151',
    }}>
      <span style={{ fontSize:12, color:'#6b7280', fontWeight:500 }}>{label}</span>
      <span style={{
        fontSize:12, fontFamily: mono ? 'monospace' : 'inherit',
        color: mismatch ? '#f87171' : hasVal ? '#f9fafb' : '#4b5563',
        fontStyle: hasVal ? 'normal' : 'italic',
      }}>
        {hasVal ? val : 'Not extracted'}
      </span>
      {hasLedger && (
        <span style={{
          fontSize:12, fontFamily:'monospace',
          color: mismatch ? '#fbbf24' : '#9ca3af',
        }}>
          {valLedger ?? '—'}{mismatch && ' ⚠'}
        </span>
      )}
    </div>
  );
}

function NullDataWarning({ filename }) {
  return (
    <div style={{
      background:'#451a03', border:'1px solid #78350f', borderRadius:8,
      padding:'10px 12px', marginBottom:12,
    }}>
      <div style={{ fontSize:12, fontWeight:600, color:'#fcd34d', marginBottom:4 }}>
        ⚠ Extraction data not available
      </div>
      <div style={{ fontSize:11, color:'#d97706', lineHeight:1.5 }}>
        This invoice was uploaded but AI extraction failed (old session).
        <strong style={{ color:'#fcd34d' }}> Create a new session</strong> to see full field comparison.
        File: <span style={{ fontFamily:'monospace', color:'#fbbf24' }}>{filename || 'unknown'}</span>
      </div>
    </div>
  );
}

export default function ExceptionDetailDrawer({ exId, data, loading, onClose, onStatusChange }) {
  if (!exId) return null;

  const tier = TIER_COLORS[data?.risk_tier] || TIER_COLORS.LOW;
  const previewUrl = data?.invoice_id ? getPreviewUrl(data.invoice_id) : null;

  // Check if data is null/extraction failed
  const extractionFailed = data && !data.invoice_number && !data.vendor_name && !data.total_amount;

  return (
    <div
      className="animate-slide-in"
      style={{
        width: 340, flexShrink:0,
        background:'#1f2937', border:'1px solid #374151',
        borderRadius:12, padding:16, position:'sticky', top:72,
        maxHeight:'calc(100vh - 100px)', overflowY:'auto',
      }}
    >
      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
        <span style={{ fontSize:13, fontWeight:700, color:'#f9fafb' }}>Exception Detail</span>
        <button onClick={onClose}
          style={{ background:'none', border:'none', color:'#6b7280', cursor:'pointer', fontSize:18, lineHeight:1 }}>×</button>
      </div>

      {loading && (
        <div style={{ textAlign:'center', padding:'32px 0', color:'#6b7280', fontSize:13 }}>
          Loading…
        </div>
      )}

      {!loading && data && (
        <>
          {/* Risk badge */}
          <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:14 }}>
            <span style={{
              fontSize:11, fontWeight:700, padding:'3px 10px', borderRadius:6,
              background:tier.bg, color:tier.text, border:`1px solid ${tier.border}`,
            }}>{data.risk_tier}</span>
            <span style={{ fontSize:20, fontWeight:800, color:'#f9fafb', fontFamily:'Outfit,sans-serif' }}>
              {data.risk_score}
            </span>
            <span style={{ fontSize:11, color:'#6b7280' }}>/100</span>
            <span style={{
              marginLeft:'auto', fontSize:11, padding:'3px 8px', borderRadius:6,
              background:'#374151', color:'#d1d5db',
            }}>{TYPE_LABELS[data.exception_type] || data.exception_type}</span>
          </div>

          {/* Description */}
          {data.description && (
            <div style={{
              background:'#111827', borderRadius:8, padding:'10px 12px',
              fontSize:12, color:'#9ca3af', lineHeight:1.6, marginBottom:14,
            }}>
              {data.description}
            </div>
          )}

          {/* Null data warning */}
          {extractionFailed && <NullDataWarning filename={data.filename} />}

          {/* Field comparison */}
          {!extractionFailed && (
            <div style={{ marginBottom:14 }}>
              <div style={{
                display:'flex', alignItems:'center', justifyContent:'space-between',
                marginBottom:8,
              }}>
                <span style={{ fontSize:11, fontWeight:700, color:'#6b7280', letterSpacing:'0.06em', textTransform:'uppercase' }}>
                  Field Comparison
                </span>
                {data.has_ledger && (
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginLeft:'auto' }}>
                    <span style={{ fontSize:10, color:'#6b7280', textAlign:'center' }}>Invoice</span>
                    <span style={{ fontSize:10, color:'#6b7280', textAlign:'center' }}>Ledger</span>
                  </div>
                )}
              </div>
              <FieldRow label="Invoice #"  val={fmt(data.invoice_number)}  valLedger={data.has_ledger ? fmt(data.ledger_invoice_number) : undefined} mono />
              <FieldRow label="Vendor"     val={fmt(data.vendor_name)}     />
              <FieldRow label="Date"       val={fmt(data.invoice_date)}    valLedger={data.has_ledger ? fmt(data.ledger_date) : undefined} />
              <FieldRow label="Taxable ₹"  val={fmtMoney(data.taxable_value)} valLedger={data.has_ledger ? fmtMoney(data.ledger_taxable) : undefined} mono />
              <FieldRow label="CGST ₹"    val={fmtMoney(data.cgst)}        />
              <FieldRow label="SGST ₹"    val={fmtMoney(data.sgst)}        />
              <FieldRow label="IGST ₹"    val={fmtMoney(data.igst)}        />
              <FieldRow label="Total ₹"   val={fmtMoney(data.total_amount)} valLedger={data.has_ledger ? fmtMoney(data.ledger_amount) : undefined} mono />
              <FieldRow label="GSTIN"     val={fmt(data.gstin)}            mono />
            </div>
          )}

          {/* Status actions */}
          <div style={{ marginBottom:14 }}>
            <div style={{ fontSize:11, color:'#6b7280', fontWeight:700, letterSpacing:'0.06em', textTransform:'uppercase', marginBottom:8 }}>
              Review Action
            </div>
            <StatusButtons
              exId={data.id}
              currentStatus={data.status || 'PENDING'}
              onStatusChange={onStatusChange}
            />
          </div>

          {/* File link */}
          {previewUrl && (
            <a
              href={previewUrl} target="_blank" rel="noreferrer"
              style={{
                display:'flex', alignItems:'center', gap:6,
                fontSize:12, color:'#60a5fa', textDecoration:'none',
                padding:'7px 10px', borderRadius:7,
                background:'#1e3a5f', border:'1px solid #1d4ed8',
              }}
            >
              ↗ Open full invoice
            </a>
          )}
        </>
      )}
    </div>
  );
}
