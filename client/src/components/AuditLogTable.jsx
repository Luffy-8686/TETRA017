const CHECK_LABELS = {
  DUPLICATE_CHECK: 'Duplicate Detection',
  LEDGER_MATCH: 'Ledger Match',
  AMOUNT_CHECK: 'Amount Verification',
  DATE_CHECK: 'Date Validation',
  GSTIN_CHECK: 'GSTIN Check',
  VENDOR_MASTER_CHECK: 'Vendor Master',
  UNUSUAL_ACTIVITY_CHECK: 'Unusual Activity',
};

export default function AuditLogTable({ entries, auditResult, setAuditResult }) {
  return (
    <div className="glass rounded-2xl overflow-hidden">
      {/* Result filter */}
      <div className="flex gap-2 p-3 border-b border-white/10 bg-white/5">
        {[
          { value: '', label: `All (${entries.length})` },
          { value: 'PASS', label: '✓ Pass' },
          { value: 'FAIL', label: '⚠ Fail' },
        ].map(btn => (
          <button
            key={btn.value}
            onClick={() => setAuditResult(btn.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all
              ${auditResult === btn.value
                ? btn.value === 'FAIL' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                  : btn.value === 'PASS' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'bg-teal-500/20 text-teal-400 border border-teal-500/30'
                : 'bg-white/5 text-slate-400 border border-white/10 hover:border-white/20'}`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {entries.length === 0 ? (
        <div className="text-center py-12 text-slate-400 text-sm">No audit entries found</div>
      ) : (
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/10">
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Check</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Result</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Vendor / Invoice</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Detail</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-slate-400 uppercase tracking-wider">Risk Score</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Timestamp</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry, i) => (
              <tr key={i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                <td className="px-4 py-2.5">
                  <span className="text-xs text-slate-300 bg-white/10 px-2 py-1 rounded-lg">
                    {CHECK_LABELS[entry.check_type] || entry.check_type}
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full
                    ${entry.result === 'PASS'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-rose-500/20 text-rose-400'}`}>
                    {entry.result === 'PASS' ? '✓ PASS' : '⚠ FAIL'}
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  <div className="text-xs text-white font-medium truncate max-w-[140px]">{entry.vendor_name || '—'}</div>
                  <div className="text-xs text-slate-500 font-mono">{entry.invoice_number || '—'}</div>
                </td>
                <td className="px-4 py-2.5 text-xs text-slate-300 max-w-[220px] truncate">{entry.detail || '—'}</td>
                <td className="px-4 py-2.5 text-right">
                  {entry.risk_score ? (
                    <span className="text-xs font-bold text-rose-400">{entry.risk_score}</span>
                  ) : (
                    <span className="text-xs text-slate-600">—</span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-xs text-slate-500 font-mono">
                  {entry.checked_at ? new Date(entry.checked_at).toLocaleTimeString() : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
