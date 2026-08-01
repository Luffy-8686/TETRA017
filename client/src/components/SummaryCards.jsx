import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

const TIER_COLORS_MAP = {
  HIGH: '#ff4757',
  MEDIUM: '#ffa502',
  LOW: '#2ed573',
};

export default function SummaryCards({ stats, exceptions }) {
  if (!stats) return null;

  const byTier = (stats.by_risk_tier || []).reduce((acc, r) => {
    acc[r.risk_tier] = r.cnt;
    return acc;
  }, {});

  const byType = stats.by_exception_type || [];

  const pieData = Object.entries(byTier)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => ({ name: k, value: v, color: TIER_COLORS_MAP[k] || '#888' }));

  const riskValue = stats.total_risk_adjusted_value || 0;

  return (
    <div className="grid grid-cols-5 gap-4 mb-6">
      {/* Total invoices */}
      <div className="col-span-1 glass rounded-2xl p-4">
        <div className="text-3xl font-display font-bold text-teal-400">{stats.total_invoices}</div>
        <div className="text-xs text-slate-400 mt-1 font-medium">Invoices Processed</div>
        <div className="text-xs text-slate-500 mt-2">Full batch scanned</div>
      </div>

      {/* Exceptions */}
      <div className="col-span-1 glass rounded-2xl p-4">
        <div className="text-3xl font-display font-bold text-rose-400">{stats.total_exceptions}</div>
        <div className="text-xs text-slate-400 mt-1 font-medium">Total Exceptions</div>
        <div className="flex gap-1.5 mt-2 flex-wrap">
          {[
            { tier: 'HIGH', count: byTier.HIGH || 0, color: 'text-rose-400' },
            { tier: 'MED', count: byTier.MEDIUM || 0, color: 'text-amber-400' },
            { tier: 'LOW', count: byTier.LOW || 0, color: 'text-emerald-400' },
          ].map(t => (
            <span key={t.tier} className={`text-xs font-bold ${t.color}`}>{t.count} {t.tier}</span>
          ))}
        </div>
      </div>

      {/* Risk-adjusted value */}
      <div className="col-span-1 glass rounded-2xl p-4">
        <div className="text-2xl font-display font-bold text-gold-400">
          ₹{(riskValue / 100000).toFixed(1)}L
        </div>
        <div className="text-xs text-slate-400 mt-1 font-medium">Risk-Adjusted Value</div>
        <div className="text-xs text-slate-500 mt-2">Total amount at risk</div>
      </div>

      {/* Avg risk score */}
      <div className="col-span-1 glass rounded-2xl p-4">
        <div className="text-3xl font-display font-bold text-amber-400">{stats.avg_risk_score}</div>
        <div className="text-xs text-slate-400 mt-1 font-medium">Avg Risk Score</div>
        <div className="h-1.5 bg-white/10 rounded-full mt-2 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500"
            style={{ width: `${stats.avg_risk_score}%` }}
          />
        </div>
      </div>

      {/* Pie chart — risk breakdown */}
      <div className="col-span-1 glass rounded-2xl p-4 flex flex-col">
        <div className="text-xs text-slate-400 font-medium mb-2">Risk Breakdown</div>
        {pieData.length > 0 ? (
          <ResponsiveContainer width="100%" height={80}>
            <PieChart>
              <Pie data={pieData} dataKey="value" cx="50%" cy="50%" outerRadius={35} stroke="none">
                {pieData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ background: '#0d1529', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                labelStyle={{ color: '#e2e8f0' }}
                itemStyle={{ color: '#e2e8f0' }}
              />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-600 text-xs">No data</div>
        )}
      </div>

      {/* Exception type breakdown — full width row */}
      {byType.length > 0 && (
        <div className="col-span-5 glass rounded-2xl p-4">
          <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-3">Exception Type Breakdown</div>
          <div className="flex gap-3 flex-wrap">
            {byType.sort((a, b) => b.cnt - a.cnt).map(t => (
              <div key={t.exception_type} className="flex items-center gap-2 px-3 py-2 bg-white/5 rounded-xl border border-white/10">
                <span className="text-sm">{
                  { DUPLICATE: '🔁', AMOUNT_MISMATCH: '💰', MISSING_LEDGER: '📭',
                    VENDOR_NOT_IN_MASTER: '🏢', INVALID_GSTIN: '🔴', DATE_MISMATCH: '📅',
                    UNUSUAL_ACTIVITY: '📈' }[t.exception_type] || '⚠️'
                }</span>
                <span className="text-xs text-slate-300">{t.exception_type.replace(/_/g, ' ')}</span>
                <span className="text-xs font-bold text-white bg-white/10 px-1.5 py-0.5 rounded">{t.cnt}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
