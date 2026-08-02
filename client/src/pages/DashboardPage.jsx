import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { getExceptions, getStats, getAuditLog, getException } from '../api/client';
import { ExceptionRow } from '../components/ExceptionRow';
import ExceptionDetailDrawer from '../components/ExceptionDetailDrawer';
import SummaryCards from '../components/SummaryCards';
import AuditLogTable from '../components/AuditLogTable';
import CustomSelect from '../components/CustomSelect';

const TYPE_LABELS = {
  DUPLICATE:             '🔁 Duplicate',
  AMOUNT_MISMATCH:       '💰 Amount Mismatch',
  MISSING_LEDGER:        '📭 Missing Ledger',
  VENDOR_NOT_IN_MASTER:  '🏢 Unknown Vendor',
  INVALID_GSTIN:         '🔴 Invalid GSTIN',
  DATE_MISMATCH:         '📅 Date Mismatch',
  UNUSUAL_ACTIVITY:      '📈 Unusual Activity',
};

const TYPE_OPTIONS = [
  { value: '', label: 'All Types', icon: '📋' },
  { value: 'DUPLICATE',            label: 'Duplicate',        icon: '🔁' },
  { value: 'AMOUNT_MISMATCH',      label: 'Amount Mismatch',  icon: '💰' },
  { value: 'MISSING_LEDGER',       label: 'Missing Ledger',   icon: '📭' },
  { value: 'VENDOR_NOT_IN_MASTER', label: 'Unknown Vendor',   icon: '🏢' },
  { value: 'INVALID_GSTIN',        label: 'Invalid GSTIN',    icon: '🔴' },
  { value: 'DATE_MISMATCH',        label: 'Date Mismatch',    icon: '📅' },
  { value: 'UNUSUAL_ACTIVITY',     label: 'Unusual Activity', icon: '📈' },
];

export default function DashboardPage() {
  const { state, dispatch, showToast } = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('exceptions');
  const [drawerExId, setDrawerExId] = useState(null);
  const [drawerData, setDrawerData] = useState(null);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [auditSearch, setAuditSearch] = useState('');
  const [auditResult, setAuditResult] = useState('');
  const [auditLog, setAuditLog] = useState(state.auditLog || []);
  const [exceptions, setExceptions] = useState(state.exceptions || []);
  const [stats, setStats] = useState(state.stats || null);

  const sessionId = state.sessionId;

  // CSV Export helper
  const exportCSV = () => {
    if (!filtered.length) return;
    const headers = ['Risk','Type','Vendor','Invoice#','Amount','Status','Description'];
    const rows = filtered.map(ex => [
      ex.risk_tier || '',
      ex.exception_type || '',
      ex.vendor_name || '',
      ex.invoice_number || '',
      ex.amount || '',
      ex.status || 'PENDING',
      (ex.description || '').replace(/,/g, ';'),
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = `exceptions-${sessionId?.slice(0,8) || 'export'}.csv`;
    a.click(); URL.revokeObjectURL(url);
    showToast(`✅ Exported ${filtered.length} exceptions as CSV`, 'success');
  };

  useEffect(() => {
    if (!sessionId) { navigate('/upload'); return; }
  }, []);

  // Open exception drawer
  const openDrawer = async (exId) => {
    if (drawerExId === exId) { setDrawerExId(null); setDrawerData(null); return; }
    setDrawerExId(exId);
    setDrawerLoading(true);
    try {
      const detail = await getException(exId);
      setDrawerData(detail);
    } catch (e) { console.error(e); }
    finally { setDrawerLoading(false); }
  };

  // Update status locally after accept/reject
  const handleStatusChange = useCallback((exId, newStatus) => {
    setExceptions(prev =>
      prev.map(ex => ex.id === exId ? { ...ex, status: newStatus } : ex)
    );
    // Update drawer if open
    setDrawerData(prev => prev?.id === exId ? { ...prev, status: newStatus } : prev);
  }, []);

  // Filter exceptions
  const filtered = useMemo(() => {
    return exceptions.filter(ex => {
      if (tierFilter && ex.risk_tier !== tierFilter) return false;
      if (typeFilter && ex.exception_type !== typeFilter) return false;
      if (statusFilter && (ex.status || 'PENDING') !== statusFilter) return false;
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
  }, [exceptions, tierFilter, typeFilter, statusFilter, search]);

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

  const highCount    = exceptions.filter(e => e.risk_tier === 'HIGH').length;
  const medCount     = exceptions.filter(e => e.risk_tier === 'MEDIUM').length;
  const lowCount     = exceptions.filter(e => e.risk_tier === 'LOW').length;
  const pendingCount = exceptions.filter(e => !e.status || e.status === 'PENDING').length;
  const acceptedCount= exceptions.filter(e => e.status === 'ACCEPTED').length;
  const rejectedCount= exceptions.filter(e => e.status === 'REJECTED').length;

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
        <div className="flex gap-2">
          {/* Review summary */}
          <div className="flex gap-2">
            {[
              { label: 'Pending', val: pendingCount, color: 'text-slate-400', bg: 'bg-slate-500/10' },
              { label: 'Accepted', val: acceptedCount, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
              { label: 'Rejected', val: rejectedCount, color: 'text-rose-400', bg: 'bg-rose-500/10' },
            ].map(b => (
              <div key={b.label} className={`${b.bg} px-3 py-1.5 rounded-xl text-center cursor-pointer hover:opacity-80`}
                onClick={() => setStatusFilter(statusFilter === b.label.toUpperCase() ? '' : b.label.toUpperCase())}>
                <div className={`text-lg font-bold font-display ${b.color}`}>{b.val}</div>
                <div className="text-[10px] text-slate-500">{b.label}</div>
              </div>
            ))}
          </div>
          <button
            onClick={exportCSV}
            title="Export visible exceptions as CSV"
            className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 text-sm hover:bg-white/10 transition-colors flex items-center gap-2"
          >
            ⬇ Export CSV
          </button>
          <button
            onClick={() => navigate('/upload')}
            className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 text-sm hover:bg-white/10 transition-colors"
          >
            + New Session
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <SummaryCards stats={stats} exceptions={exceptions} />

      {/* Tier quick filter */}
      <div className="flex flex-wrap gap-2 mb-4">
        {[
          { label: `All (${exceptions.length})`, value: '' },
          { label: `🔴 HIGH (${highCount})`, value: 'HIGH' },
          { label: `🟡 MED (${medCount})`, value: 'MEDIUM' },
          { label: `🟢 LOW (${lowCount})`, value: 'LOW' },
        ].map(btn => (
          <button key={btn.value} onClick={() => setTierFilter(btn.value)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all
              ${tierFilter === btn.value
                ? 'bg-teal-500/20 text-teal-400 border border-teal-500/30'
                : 'bg-white/5 text-slate-400 border border-white/10 hover:border-white/20'}`}>
            {btn.label}
          </button>
        ))}

        {/* Status filter */}
        {['PENDING','ACCEPTED','REJECTED'].map(s => {
          const icons = { PENDING: '⏳', ACCEPTED: '✅', REJECTED: '❌' };
          const cnt = exceptions.filter(e => (e.status || 'PENDING') === s).length;
          return (
            <button key={s} onClick={() => setStatusFilter(statusFilter === s ? '' : s)}
              className={`px-3 py-2 rounded-xl text-xs font-medium transition-all
                ${statusFilter === s ? 'bg-white/15 text-white border border-white/30' : 'bg-white/5 text-slate-400 border border-white/10 hover:border-white/20'}`}>
              {icons[s]} {s} ({cnt})
            </button>
          );
        })}

        {/* Type filter — custom dropdown */}
        <div className="ml-auto">
          <CustomSelect
            value={typeFilter}
            onChange={setTypeFilter}
            options={TYPE_OPTIONS}
            placeholder="All Types"
            minWidth={180}
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4 border-b border-white/10">
        {[
          { id: 'exceptions', label: `Exceptions (${filtered.length})` },
          { id: 'audit', label: `Audit Log (${auditLog.length})` },
        ].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`px-5 py-2.5 text-sm font-medium border-b-2 transition-all
              ${activeTab === tab.id ? 'border-teal-400 text-teal-400' : 'border-transparent text-slate-400 hover:text-white'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          placeholder={activeTab === 'exceptions' ? 'Search vendor, invoice #, description...' : 'Search audit log...'}
          value={activeTab === 'exceptions' ? search : auditSearch}
          onChange={e => activeTab === 'exceptions' ? setSearch(e.target.value) : setAuditSearch(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-500 text-sm outline-none focus:border-teal-500/50 transition-colors"
        />
      </div>

      <div className="flex gap-4">
        {/* Main table */}
        <div className={`flex-1 min-w-0 transition-all duration-300`}>
          {activeTab === 'exceptions' ? (
            <div className="glass rounded-2xl overflow-hidden">
              {filtered.length === 0 ? (
                <div className="text-center py-16 text-slate-400">
                  <div className="text-4xl mb-3">✅</div>
                  <div className="font-medium">No exceptions match your filters</div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-white/10 bg-white/5">
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Risk</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Type</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Vendor / Invoice</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Description</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-slate-400 uppercase tracking-wider">Amount</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map(ex => (
                        <ExceptionRow
                          key={ex.id}
                          ex={ex}
                          isActive={drawerExId === ex.id}
                          onClick={() => openDrawer(ex.id)}
                          onStatusChange={handleStatusChange}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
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
            onStatusChange={handleStatusChange}
          />
        )}
      </div>
    </div>
  );
}
