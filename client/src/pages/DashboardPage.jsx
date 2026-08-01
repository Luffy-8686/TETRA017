import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { getExceptions, getStats, getAuditLog, getException } from '../api/client';
import ExceptionDetailDrawer from '../components/ExceptionDetailDrawer';
import SummaryCards from '../components/SummaryCards';
import AuditLogTable from '../components/AuditLogTable';

const TIER_COLORS = {
  HIGH:   { bg: 'bg-rose-500/20',    text: 'text-rose-400',    border: 'border-rose-500/40',    dot: 'bg-rose-400' },
  MEDIUM: { bg: 'bg-amber-500/20',   text: 'text-amber-400',   border: 'border-amber-500/40',   dot: 'bg-amber-400' },
  LOW:    { bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/40', dot: 'bg-emerald-400' },
};

const TYPE_LABELS = {
  DUPLICATE:             '🔁 Duplicate',
  AMOUNT_MISMATCH:       '💰 Amount Mismatch',
  MISSING_LEDGER:        '📭 Missing Ledger',
  VENDOR_NOT_IN_MASTER:  '🏢 Unknown Vendor',
  INVALID_GSTIN:         '🔴 Invalid GSTIN',
  DATE_MISMATCH:         '📅 Date Mismatch',
  UNUSUAL_ACTIVITY:      '📈 Unusual Activity',
};

function ExceptionRow({ ex, isActive, onClick }) {
  const tier = TIER_COLORS[ex.risk_tier] || TIER_COLORS.LOW;
  return (
    <tr
      className={`border-b border-white/5 cursor-pointer transition-all duration-150
        ${isActive ? 'bg-teal-500/10' : 'hover:bg-white/5'}`}
      onClick={onClick}
    >
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${tier.dot}`} />
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${tier.bg} ${tier.text} ${tier.border}`}>
            {ex.risk_tier}
          </span>
          <span className="text-white font-mono text-sm font-semibold">{ex.risk_score}</span>
        </div>
      </td>
      <td className="px-4 py-3">
        <span className="text-xs font-medium text-slate-200 bg-white/10 px-2 py-1 rounded-lg">
          {TYPE_LABELS[ex.exception_type] || ex.exception_type}
        </span>
      </td>
      <td className="px-4 py-3">
        <div className="text-sm text-white font-medium truncate max-w-[180px]">{ex.vendor_name || '—'}</div>
        <div className="text-xs text-slate-400 font-mono">{ex.invoice_number || '—'}</div>
      </td>
      <td className="px-4 py-3">
        <div className="text-sm text-slate-300 truncate max-w-[240px]">{ex.description}</div>
      </td>
      <td className="px-4 py-3 text-right">
        <div className="text-sm text-white font-medium">
          {ex.total_amount ? `₹${ex.total_amount.toLocaleString('en-IN')}` : '—'}
        </div>
      </td>
      <td className="px-4 py-3 text-xs text-slate-500 font-mono">
        {ex.filename?.split('_').slice(0, -1).join('_') || ex.filename || '—'}
      </td>
    </tr>
  );
}

export default function DashboardPage() {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('exceptions');
  const [drawerExId, setDrawerExId] = useState(null);
  const [drawerData, setDrawerData] = useState(null);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [auditSearch, setAuditSearch] = useState('');
  const [auditResult, setAuditResult] = useState('');
  const [auditLog, setAuditLog] = useState(state.auditLog || []);

  const sessionId = state.sessionId;
  const exceptions = state.exceptions || [];
  const stats = state.stats;

  useEffect(() => {
    if (!sessionId) { navigate('/'); return; }
  }, []);

  // Open exception drawer
  const openDrawer = async (exId) => {
    if (drawerExId === exId) { setDrawerExId(null); setDrawerData(null); return; }
    setDrawerExId(exId);
    setDrawerLoading(true);
    try {
      const detail = await getException(exId);
      setDrawerData(detail);
    } catch (e) {
      console.error(e);
    } finally {
      setDrawerLoading(false);
    }
  };

  // Filter exceptions
  const filtered = useMemo(() => {
    return exceptions.filter(ex => {
      if (tierFilter && ex.risk_tier !== tierFilter) return false;
      if (typeFilter && ex.exception_type !== typeFilter) return false;
      if (search) {
        const s = search.toLowerCase();
        return (
          ex.vendor_name?.toLowerCase().includes(s) ||
          ex.invoice_number?.toLowerCase().includes(s) ||
          ex.description?.toLowerCase().includes(s) ||
          ex.filename?.toLowerCase().includes(s)
        );
      }
      return true;
    });
  }, [exceptions, tierFilter, typeFilter, search]);

  // Filter audit log
  const filteredAudit = useMemo(() => {
    return auditLog.filter(entry => {
      if (auditResult && entry.result !== auditResult) return false;
      if (auditSearch) {
        const s = auditSearch.toLowerCase();
        return (
          entry.vendor_name?.toLowerCase().includes(s) ||
          entry.invoice_number?.toLowerCase().includes(s) ||
          entry.check_type?.toLowerCase().includes(s) ||
          entry.detail?.toLowerCase().includes(s)
        );
      }
      return true;
    });
  }, [auditLog, auditSearch, auditResult]);

  const highCount = exceptions.filter(e => e.risk_tier === 'HIGH').length;
  const medCount = exceptions.filter(e => e.risk_tier === 'MEDIUM').length;
  const lowCount = exceptions.filter(e => e.risk_tier === 'LOW').length;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">Exception Dashboard</h1>
          <p className="text-slate-400 text-sm mt-1">
            Session <span className="font-mono text-teal-400">{sessionId?.slice(0, 8)}</span> ·{' '}
            {exceptions.length} exceptions across {stats?.total_invoices || 0} invoices
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 text-sm hover:bg-white/10 transition-colors"
          >
            + New Session
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <SummaryCards stats={stats} exceptions={exceptions} />

      {/* Risk tier quick filter */}
      <div className="flex gap-2 mb-4">
        {[
          { label: `All (${exceptions.length})`, value: '' },
          { label: `🔴 HIGH (${highCount})`, value: 'HIGH' },
          { label: `🟡 MEDIUM (${medCount})`, value: 'MEDIUM' },
          { label: `🟢 LOW (${lowCount})`, value: 'LOW' },
        ].map(btn => (
          <button
            key={btn.value}
            onClick={() => setTierFilter(btn.value)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-150
              ${tierFilter === btn.value
                ? 'bg-teal-500/20 text-teal-400 border border-teal-500/30'
                : 'bg-white/5 text-slate-400 border border-white/10 hover:border-white/20'}`}
          >
            {btn.label}
          </button>
        ))}

        {/* Exception type filter */}
        <select
          value={typeFilter}
          onChange={e => setTypeFilter(e.target.value)}
          className="ml-auto px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 text-sm outline-none hover:border-white/20"
        >
          <option value="">All Types</option>
          {Object.entries(TYPE_LABELS).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4 border-b border-white/10">
        {[
          { id: 'exceptions', label: `Exceptions (${filtered.length})` },
          { id: 'audit', label: `Audit Log (${auditLog.length})` },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-5 py-2.5 text-sm font-medium border-b-2 transition-all duration-150
              ${activeTab === tab.id
                ? 'border-teal-400 text-teal-400'
                : 'border-transparent text-slate-400 hover:text-white'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search bar */}
      <div className="mb-4">
        <input
          type="text"
          placeholder={activeTab === 'exceptions' ? 'Search by vendor, invoice number, description...' : 'Search audit log...'}
          value={activeTab === 'exceptions' ? search : auditSearch}
          onChange={e => activeTab === 'exceptions' ? setSearch(e.target.value) : setAuditSearch(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-500 text-sm outline-none focus:border-teal-500/50 transition-colors"
        />
      </div>

      <div className="flex gap-4">
        {/* Main table */}
        <div className={`flex-1 min-w-0 transition-all duration-300 ${drawerExId ? 'w-3/5' : 'w-full'}`}>
          {activeTab === 'exceptions' ? (
            <div className="glass rounded-2xl overflow-hidden">
              {filtered.length === 0 ? (
                <div className="text-center py-16 text-slate-400">
                  <div className="text-4xl mb-3">✅</div>
                  <div className="font-medium">No exceptions match your filters</div>
                </div>
              ) : (
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/5">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Risk Score</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Type</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Vendor / Invoice</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Description</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-slate-400 uppercase tracking-wider">Amount</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">File</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(ex => (
                      <ExceptionRow
                        key={ex.id}
                        ex={ex}
                        isActive={drawerExId === ex.id}
                        onClick={() => openDrawer(ex.id)}
                      />
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ) : (
            <AuditLogTable
              entries={filteredAudit}
              auditResult={auditResult}
              setAuditResult={setAuditResult}
            />
          )}
        </div>

        {/* Detail Drawer */}
        {drawerExId && (
          <ExceptionDetailDrawer
            exId={drawerExId}
            data={drawerData}
            loading={drawerLoading}
            onClose={() => { setDrawerExId(null); setDrawerData(null); }}
          />
        )}
      </div>
    </div>
  );
}
