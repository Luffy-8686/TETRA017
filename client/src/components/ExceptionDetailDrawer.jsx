import { getPreviewUrl } from '../api/client';

const TIER_COLORS = {
  HIGH:   { bg: 'bg-rose-500/20',    text: 'text-rose-400',    border: 'border-rose-500/40' },
  MEDIUM: { bg: 'bg-amber-500/20',   text: 'text-amber-400',   border: 'border-amber-500/40' },
  LOW:    { bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/40' },
};

const TYPE_LABELS = {
  DUPLICATE:             '🔁 Duplicate Invoice',
  AMOUNT_MISMATCH:       '💰 Amount Mismatch',
  MISSING_LEDGER:        '📭 Missing Ledger Entry',
  VENDOR_NOT_IN_MASTER:  '🏢 Unknown Vendor',
  INVALID_GSTIN:         '🔴 Invalid GSTIN Format',
  DATE_MISMATCH:         '📅 Date Mismatch',
  UNUSUAL_ACTIVITY:      '📈 Unusual Vendor Activity',
};

function FieldRow({ label, invoiceVal, ledgerVal }) {
  const mismatch = ledgerVal !== undefined && invoiceVal !== null && ledgerVal !== null && String(invoiceVal) !== String(ledgerVal);
  return (
    <div className="grid grid-cols-3 gap-2 py-1.5 border-b border-white/5 last:border-0 text-xs">
      <span className="text-slate-500 font-medium">{label}</span>
      <span className={`font-mono ${mismatch ? 'text-rose-400' : 'text-slate-200'}`}>
        {invoiceVal ?? <span className="text-slate-600 italic">null</span>}
      </span>
      {ledgerVal !== undefined && (
        <span className={`font-mono ${mismatch ? 'text-amber-400' : 'text-slate-400'}`}>
          {ledgerVal ?? <span className="text-slate-600 italic">—</span>}
          {mismatch && <span className="ml-1 text-rose-400">⚠</span>}
        </span>
      )}
    </div>
  );
}

function ConfidenceBar({ label, score }) {
  const pct = Math.round((score || 0) * 100);
  const color = pct >= 80 ? 'bg-emerald-400' : pct >= 60 ? 'bg-amber-400' : 'bg-rose-400';
  return (
    <div className="flex items-center gap-2 py-0.5">
      <span className="text-xs text-slate-500 w-28 flex-shrink-0">{label}</span>
      <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all duration-500`} style={{ width: `${pct}%` }} />
      </div>
      <span className={`text-xs font-mono w-10 text-right ${color.replace('bg-', 'text-')}`}>{pct}%</span>
    </div>
  );
}

export default function ExceptionDetailDrawer({ exId, data, loading, onClose }) {
  const tier = data ? TIER_COLORS[data.risk_tier] || TIER_COLORS.LOW : TIER_COLORS.LOW;
  const ledger = data?.source_ledger_row;
  const confidence = data?.confidence_scores || {};
  const previewUrl = data?.invoice_id ? getPreviewUrl(data.invoice_id) : null;

  return (
    <div className="w-[400px] flex-shrink-0 glass rounded-2xl overflow-hidden flex flex-col animate-fade-in" style={{ maxHeight: 'calc(100vh - 180px)', overflowY: 'auto' }}>
      {/* Header */}
      <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-white/5 sticky top-0">
        <div>
          <div className="text-white font-semibold text-sm">{data ? TYPE_LABELS[data.exception_type] || data.exception_type : 'Exception Detail'}</div>
          {data && (
            <div className={`inline-flex items-center gap-1.5 mt-1 text-xs font-bold px-2 py-0.5 rounded-full border ${tier.bg} ${tier.text} ${tier.border}`}>
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              {data.risk_tier} RISK · Score {data.risk_score}/100
            </div>
          )}
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors text-xl">×</button>
      </div>

      {loading && (
        <div className="flex-1 flex items-center justify-center py-12">
          <div className="text-slate-400 text-sm animate-pulse">Loading details...</div>
        </div>
      )}

      {!loading && data && (
        <div className="p-5 space-y-5">
          {/* Flag reason */}
          <div className={`p-3 rounded-xl border text-sm ${tier.bg} ${tier.border}`}>
            <div className={`font-semibold mb-1 ${tier.text}`}>⚑ Flag Reason</div>
            <div className="text-slate-200 text-xs leading-relaxed">{data.description}</div>
          </div>

          {/* Invoice preview */}
          {previewUrl && (
            <div>
              <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-2">Invoice Preview</div>
              <div className="rounded-xl overflow-hidden border border-white/10 bg-black/20" style={{ height: 200 }}>
                {data.file_type === 'pdf' ? (
                  <iframe src={previewUrl} className="w-full h-full" title="Invoice Preview" />
                ) : (
                  <img src={previewUrl} alt="Invoice" className="w-full h-full object-contain" />
                )}
              </div>
              <a href={previewUrl} target="_blank" rel="noreferrer" className="text-xs text-teal-400 hover:underline mt-1 inline-block">
                Open full invoice ↗
              </a>
            </div>
          )}

          {/* Extracted fields vs Ledger */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Field Comparison</div>
              {ledger && (
                <div className="flex gap-3 text-xs">
                  <span className="text-slate-300">Invoice</span>
                  <span className="text-slate-500">Ledger</span>
                </div>
              )}
            </div>
            <div className="bg-white/5 rounded-xl p-3">
              {ledger ? (
                <>
                  <div className="grid grid-cols-3 gap-2 py-1 text-xs font-semibold text-slate-500 border-b border-white/10 mb-1">
                    <span>Field</span><span>Invoice</span><span>Ledger</span>
                  </div>
                  <FieldRow label="Invoice #" invoiceVal={data.invoice_number} ledgerVal={ledger.ledger_invoice_number} />
                  <FieldRow label="Vendor" invoiceVal={data.vendor_name} ledgerVal={ledger.ledger_vendor_name} />
                  <FieldRow label="Date" invoiceVal={data.invoice_date} ledgerVal={ledger.ledger_date} />
                  <FieldRow label="Total (₹)" invoiceVal={data.total_amount} ledgerVal={ledger.ledger_amount} />
                  <FieldRow label="GSTIN" invoiceVal={data.gstin} ledgerVal={ledger.ledger_gstin} />
                </>
              ) : (
                <>
                  <FieldRow label="Invoice #" invoiceVal={data.invoice_number} />
                  <FieldRow label="Vendor" invoiceVal={data.vendor_name} />
                  <FieldRow label="Date" invoiceVal={data.invoice_date} />
                  <FieldRow label="Taxable (₹)" invoiceVal={data.taxable_value} />
                  <FieldRow label="CGST (₹)" invoiceVal={data.cgst} />
                  <FieldRow label="SGST (₹)" invoiceVal={data.sgst} />
                  <FieldRow label="IGST (₹)" invoiceVal={data.igst} />
                  <FieldRow label="Total (₹)" invoiceVal={data.total_amount} />
                  <FieldRow label="GSTIN" invoiceVal={data.gstin} />
                </>
              )}
            </div>
          </div>

          {/* Confidence scores */}
          {Object.keys(confidence).length > 0 && (
            <div>
              <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-2">Extraction Confidence</div>
              <div className="bg-white/5 rounded-xl p-3 space-y-1">
                {Object.entries(confidence).map(([field, score]) => (
                  <ConfidenceBar key={field} label={field.replace(/_/g, ' ')} score={score} />
                ))}
              </div>
            </div>
          )}

          {/* Duplicate invoice link */}
          {data.duplicate_invoice && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30">
              <div className="text-rose-400 font-semibold text-xs mb-1">🔁 Duplicate Of</div>
              <div className="text-slate-200 text-xs font-mono">{data.duplicate_invoice.filename}</div>
              <div className="text-slate-400 text-xs mt-0.5">
                Invoice #{data.duplicate_invoice.invoice_number} · {data.duplicate_invoice.vendor_name}
              </div>
            </div>
          )}

          {/* Ledger row snapshot */}
          {ledger && (
            <div>
              <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-2">Matched Ledger Row</div>
              <div className="bg-white/5 rounded-xl p-3 space-y-1">
                {Object.entries(ledger).map(([k, v]) => (
                  k !== 'id' && k !== 'session_id' && (
                    <div key={k} className="flex justify-between text-xs">
                      <span className="text-slate-500">{k.replace(/ledger_/g, '').replace(/_/g, ' ')}</span>
                      <span className="text-slate-300 font-mono">{v ?? '—'}</span>
                    </div>
                  )
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
