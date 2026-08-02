import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { getVendorProfiles, getAllTimeVendors, computeVendorProfiles } from '../api/client';
import CustomSelect from '../components/CustomSelect';

const TRUST_STYLES = {
  TRUSTED:     { bg: 'rgba(52,211,153,0.08)',  text: '#34d399', border: '1px solid rgba(52,211,153,0.25)',  icon: '🟢', barColor: '#34d399' },
  CAUTION:     { bg: 'rgba(251,191,36,0.08)',  text: '#fbbf24', border: '1px solid rgba(251,191,36,0.25)',  icon: '🟡', barColor: '#fbbf24' },
  WATCH:       { bg: 'rgba(251,146,60,0.08)',  text: '#fb923c', border: '1px solid rgba(251,146,60,0.25)',  icon: '🟠', barColor: '#fb923c' },
  BLACKLISTED: { bg: 'rgba(248,113,113,0.08)', text: '#f87171', border: '1px solid rgba(248,113,113,0.25)', icon: '🔴', barColor: '#f87171' },
};

const TRUST_DESCRIPTIONS = {
  TRUSTED:     'No significant anomalies. Safe to process invoices from this vendor.',
  CAUTION:     'Some exceptions found. Review invoices carefully before approval.',
  WATCH:       'Multiple issues detected. Place on watchlist and require additional verification.',
  BLACKLISTED: 'High risk vendor. Invoice(s) rejected or multiple HIGH severity exceptions. Escalate immediately.',
};

const SORT_OPTIONS = [
  { value: 'risk',       label: 'Sort: Riskiest First',   icon: '🔴' },
  { value: 'exceptions', label: 'Sort: Most Exceptions',  icon: '⚠️' },
  { value: 'amount',     label: 'Sort: Highest Amount',   icon: '💰' },
  { value: 'name',       label: 'Sort: A–Z',              icon: '🔤' },
];

/* ── Derives trust label from server data (business logic) ── */
function deriveTrustLabel(vendor) {
  // If server already classified and it's meaningful, trust it.
  // But apply override rules based on user actions:
  const rejected  = vendor.rejected_count  || 0;
  const accepted  = vendor.accepted_count  || 0;
  const exceptions = vendor.exception_count || 0;

  // User explicitly rejected an invoice → BLACKLISTED
  if (rejected > 0) return 'BLACKLISTED';
  // Has exceptions and user accepted some → CAUTION or WATCH
  if (exceptions > 0 && accepted > 0) {
    return exceptions >= 5 ? 'WATCH' : 'CAUTION';
  }
  // Has exceptions but no user action yet
  if (exceptions > 0 && accepted === 0 && rejected === 0) {
    // Use server label if it exists and is not BLACKLISTED (which would need rejected>0)
    if (vendor.trust_label && vendor.trust_label !== 'BLACKLISTED') return vendor.trust_label;
    return 'WATCH';
  }
  // Clean record
  return 'TRUSTED';
}

function TrustScoreBar({ score, label }) {
  const style = TRUST_STYLES[label] || TRUST_STYLES.TRUSTED;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ flex: 1, height: 6, background: 'var(--border-subtle)', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{
          height: '100%', borderRadius: 4, background: style.barColor,
          width: `${Math.min(score || 0, 100)}%`, transition: 'width 0.5s ease',
        }} />
      </div>
      <span style={{ fontSize: 12, fontWeight: 700, fontFamily: 'monospace', color: style.text, minWidth: 24, textAlign: 'right' }}>
        {score || 0}
      </span>
    </div>
  );
}

function VendorCard({ vendor, effectiveLabel, isSelected, onClick }) {
  const style = TRUST_STYLES[effectiveLabel] || TRUST_STYLES.TRUSTED;
  const exceptionRate = vendor.total_invoices > 0
    ? Math.round((vendor.exception_count / vendor.total_invoices) * 100)
    : 0;

  return (
    <div
      onClick={onClick}
      style={{
        background: 'var(--bg-card)', borderRadius: 16, padding: 20, cursor: 'pointer',
        border: isSelected ? '1px solid #14b8a6' : '1px solid var(--border-subtle)',
        transform: isSelected ? 'scale(1.01)' : 'none',
        boxShadow: isSelected ? '0 0 0 2px rgba(20,184,166,0.2)' : 'none',
        transition: 'all 0.2s ease',
      }}
      onMouseOver={e => { if (!isSelected) e.currentTarget.style.borderColor = 'var(--border-base)'; }}
      onMouseOut={e => { if (!isSelected) e.currentTarget.style.borderColor = 'var(--border-subtle)'; }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {vendor.vendor_name}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'monospace', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {vendor.gstin || 'GSTIN not captured'}
          </div>
        </div>
        <span style={{
          display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 700,
          padding: '3px 10px', borderRadius: 20, flexShrink: 0, marginLeft: 8,
          background: style.bg, color: style.text, border: style.border,
        }}>
          {style.icon} {effectiveLabel}
        </span>
      </div>

      {/* Trust Score Bar */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>
          <span>Trust Score</span>
          <span style={{ color: style.text, fontWeight: 600 }}>{effectiveLabel}</span>
        </div>
        <TrustScoreBar score={vendor.trust_score} label={effectiveLabel} />
      </div>

      {/* Stats grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, textAlign: 'center' }}>
        {[
          { label: 'Invoices',   val: vendor.total_invoices,       color: '#2dd4bf' },
          { label: 'Exceptions', val: vendor.exception_count,      color: vendor.exception_count > 0 ? '#f87171' : 'var(--text-muted)' },
          { label: 'Accepted',   val: vendor.accepted_count  || 0, color: '#34d399' },
          { label: 'Rejected',   val: vendor.rejected_count  || 0, color: '#f87171' },
        ].map(s => (
          <div key={s.label} style={{ background: 'var(--bg-elevated)', borderRadius: 8, padding: '8px 4px' }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: s.color, fontFamily: 'Outfit, sans-serif' }}>{s.val}</div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Exception rate */}
      {vendor.exception_count > 0 && (
        <div style={{ marginTop: 10, display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
          <span style={{ color: 'var(--text-muted)' }}>Exception rate</span>
          <span style={{ fontWeight: 600, color: exceptionRate > 50 ? '#f87171' : exceptionRate > 20 ? '#fbbf24' : '#34d399' }}>
            {exceptionRate}%
          </span>
        </div>
      )}

      {vendor.last_exception_type && (
        <div style={{ marginTop: 6, fontSize: 11, color: 'var(--text-muted)' }}>
          Last flag: <span style={{ color: '#fbbf24' }}>{vendor.last_exception_type.replace(/_/g, ' ')}</span>
        </div>
      )}

      {!vendor.in_vendor_master && (
        <div style={{
          marginTop: 8, fontSize: 11, color: '#f87171',
          background: 'rgba(248,113,113,0.08)', borderRadius: 6, padding: '4px 8px',
          border: '1px solid rgba(248,113,113,0.2)',
        }}>
          ⚠ Not in approved vendor master
        </div>
      )}

      <div style={{
        marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border-subtle)',
        display: 'flex', justifyContent: 'space-between', fontSize: 11,
      }}>
        <span style={{ color: 'var(--text-muted)' }}>Total invoiced</span>
        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
          ₹{(vendor.total_amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
        </span>
      </div>
    </div>
  );
}

function VendorDetailPanel({ vendor, effectiveLabel, onClose }) {
  if (!vendor) return null;
  const style = TRUST_STYLES[effectiveLabel] || TRUST_STYLES.TRUSTED;

  return (
    <div style={{
      background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 16,
      padding: 24, position: 'sticky', top: 72,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <h2 style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: 16, fontFamily: 'Outfit,sans-serif' }}>Vendor Profile</h2>
        <button onClick={onClose} style={{ color: 'var(--text-muted)', fontSize: 22, background: 'none', border: 'none', cursor: 'pointer', lineHeight: 1 }}>×</button>
      </div>

      {/* Trust hero */}
      <div style={{
        borderRadius: 12, padding: 20, marginBottom: 16, textAlign: 'center',
        background: style.bg, border: style.border,
      }}>
        <div style={{ fontSize: 40, marginBottom: 8 }}>{style.icon}</div>
        <div style={{ fontSize: 36, fontWeight: 800, fontFamily: 'Outfit', color: style.text }}>
          {vendor.trust_score || 0}
        </div>
        <div style={{ color: 'var(--text-primary)', fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Trust Score</div>
        <div style={{ fontSize: 11, fontWeight: 700, color: style.text, marginBottom: 12 }}>{effectiveLabel}</div>
        <TrustScoreBar score={vendor.trust_score} label={effectiveLabel} />
      </div>

      {/* Info rows */}
      <div style={{ background: 'var(--bg-elevated)', borderRadius: 12, padding: 16, marginBottom: 14 }}>
        {[
          { label: 'Vendor Name', val: vendor.vendor_name },
          { label: 'GSTIN', val: vendor.gstin || 'Not captured' },
          { label: 'In Vendor Master', val: vendor.in_vendor_master ? '✅ Yes' : '❌ No — Unapproved' },
          { label: 'Last Invoice', val: vendor.last_invoice_date || '—' },
          { label: 'Sessions', val: vendor.session_count || 1 },
        ].map(f => (
          <div key={f.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 10 }}>
            <span style={{ color: 'var(--text-muted)' }}>{f.label}</span>
            <span style={{ fontWeight: 500, color: f.label === 'In Vendor Master' && !vendor.in_vendor_master ? '#f87171' : 'var(--text-primary)' }}>
              {f.val}
            </span>
          </div>
        ))}
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
        {[
          { label: 'Total Invoices',  val: vendor.total_invoices, color: '#2dd4bf' },
          { label: 'Total Amount',    val: `₹${(vendor.total_amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, color: 'var(--text-primary)' },
          { label: 'Exceptions',      val: vendor.exception_count, color: vendor.exception_count > 0 ? '#f87171' : 'var(--text-muted)' },
          { label: 'Exception Rate',  val: `${vendor.total_invoices > 0 ? Math.round((vendor.exception_count / vendor.total_invoices) * 100) : 0}%`, color: vendor.exception_count > 0 ? '#fbbf24' : '#34d399' },
          { label: 'Accepted',        val: vendor.accepted_count || 0, color: '#34d399' },
          { label: 'Rejected',        val: vendor.rejected_count || 0, color: '#f87171' },
        ].map(s => (
          <div key={s.label} style={{ background: 'var(--bg-elevated)', borderRadius: 10, padding: '10px 12px', textAlign: 'center' }}>
            <div style={{ fontSize: 18, fontWeight: 700, fontFamily: 'Outfit', color: s.color }}>{s.val}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Trust explanation */}
      <div style={{ borderRadius: 10, padding: 12, background: style.bg, border: style.border }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: style.text, marginBottom: 6 }}>📋 Trust Assessment</div>
        <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
          {TRUST_DESCRIPTIONS[effectiveLabel]}
        </div>
      </div>
    </div>
  );
}

export default function VendorsPage() {
  const { state } = useApp();
  const navigate  = useNavigate();
  const [vendors,      setVendors]      = useState([]);
  const [allTime,      setAllTime]      = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [recomputing,  setRecomputing]  = useState(false);
  const [selected,     setSelected]     = useState(null);
  const [tab,          setTab]          = useState('session');
  const [sortBy,       setSortBy]       = useState('risk');
  const [filterLabel,  setFilterLabel]  = useState('');
  const [search,       setSearch]       = useState('');

  useEffect(() => { fetchData(); }, [state.sessionId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [all] = await Promise.all([getAllTimeVendors()]);
      setAllTime(Array.isArray(all) ? all : []);
      if (state.sessionId) {
        const sess = await getVendorProfiles(state.sessionId);
        setVendors(Array.isArray(sess) ? sess : []);
      }
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleRecompute = async () => {
    if (!state.sessionId) return;
    setRecomputing(true);
    try {
      const result = await computeVendorProfiles(state.sessionId);
      setVendors(result.profiles || []);
    } catch(e) { console.error(e); }
    finally { setRecomputing(false); }
  };

  // Enrich each vendor with a derived trust label
  const enriched = useMemo(() => {
    const raw = tab === 'session' ? vendors : allTime;
    return raw.map(v => ({ ...v, effectiveLabel: deriveTrustLabel(v) }));
  }, [vendors, allTime, tab]);

  // Trust counts (always from full enriched list — not filtered)
  const trustCounts = useMemo(() => ({
    TRUSTED:     enriched.filter(v => v.effectiveLabel === 'TRUSTED').length,
    CAUTION:     enriched.filter(v => v.effectiveLabel === 'CAUTION').length,
    WATCH:       enriched.filter(v => v.effectiveLabel === 'WATCH').length,
    BLACKLISTED: enriched.filter(v => v.effectiveLabel === 'BLACKLISTED').length,
  }), [enriched]);

  // Filtered + sorted display data
  const displayData = useMemo(() => {
    let list = enriched;
    if (filterLabel)  list = list.filter(v => v.effectiveLabel === filterLabel);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(v =>
        v.vendor_name?.toLowerCase().includes(q) ||
        v.gstin?.toLowerCase().includes(q)
      );
    }
    return [...list].sort((a, b) => {
      if (sortBy === 'risk')       return a.trust_score - b.trust_score;
      if (sortBy === 'exceptions') return b.exception_count - a.exception_count;
      if (sortBy === 'amount')     return b.total_amount - a.total_amount;
      return a.vendor_name.localeCompare(b.vendor_name);
    });
  }, [enriched, filterLabel, search, sortBy]);

  // Keep selected in sync when displayData changes
  const selectedEnriched = selected
    ? displayData.find(v => v.vendor_name === selected.vendor_name) || null
    : null;

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '24px 20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, fontFamily: 'Outfit,sans-serif', color: 'var(--text-primary)', margin: 0 }}>
            Vendor Trust Profiles
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
            Historical trust records — {enriched.length} vendors tracked
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {state.sessionId ? (
            <button
              onClick={handleRecompute}
              disabled={recomputing}
              style={{
                padding: '8px 16px', borderRadius: 10, fontSize: 13, fontWeight: 600,
                background: 'rgba(20,184,166,0.12)', border: '1px solid rgba(20,184,166,0.3)',
                color: '#2dd4bf', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8,
                opacity: recomputing ? 0.6 : 1,
              }}
            >
              {recomputing ? '⏳ Recomputing...' : '🔄 Recompute Profiles'}
            </button>
          ) : (
            <button
              onClick={() => navigate('/upload')}
              style={{
                padding: '8px 16px', borderRadius: 10, fontSize: 13,
                background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)', cursor: 'pointer',
              }}
            >
              ← Upload Session First
            </button>
          )}
        </div>
      </div>

      {/* Trust overview bar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
        {Object.entries(TRUST_STYLES).map(([label, style]) => (
          <button
            key={label}
            onClick={() => setFilterLabel(filterLabel === label ? '' : label)}
            style={{
              background: filterLabel === label ? style.bg : 'var(--bg-card)',
              border: filterLabel === label ? style.border : '1px solid var(--border-subtle)',
              borderRadius: 12, padding: '14px 16px', textAlign: 'left',
              cursor: 'pointer', transition: 'all 0.15s',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: 20 }}>{style.icon}</span>
              <span style={{ fontSize: 26, fontWeight: 800, fontFamily: 'Outfit', color: style.text }}>
                {trustCounts[label]}
              </span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.04em' }}>{label}</div>
          </button>
        ))}
      </div>

      {/* Tabs + Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 2, borderBottom: '1px solid var(--border-subtle)' }}>
          {[
            { id: 'session', label: `This Session (${vendors.length})` },
            { id: 'alltime', label: `All-Time History (${allTime.length})` },
          ].map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              style={{
                padding: '8px 18px', fontSize: 13, fontWeight: 500, cursor: 'pointer',
                borderBottom: tab === t.id ? '2px solid #2dd4bf' : '2px solid transparent',
                color: tab === t.id ? '#2dd4bf' : 'var(--text-muted)',
                background: 'none', border: 'none', borderRadius: 0,
                transition: 'all 0.15s',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Search */}
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Search vendors..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input"
              style={{ paddingLeft: 32, width: 200, fontSize: 13 }}
            />
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: 14 }}>
              🔍
            </span>
          </div>

          {/* Custom sort dropdown */}
          <CustomSelect
            value={sortBy}
            onChange={setSortBy}
            options={SORT_OPTIONS}
            minWidth={200}
          />
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '64px 0', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: 32, marginBottom: 12, animation: 'spin 1s linear infinite', display: 'inline-block' }}>⟳</div>
          <div>Loading vendor profiles...</div>
        </div>
      ) : displayData.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '64px 0' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🏢</div>
          <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>
            {search ? 'No vendors match your search.' :
             tab === 'session' && !state.sessionId
               ? 'Upload and process a session to see vendor profiles'
               : 'No vendor profiles found. Process a session first.'}
          </div>
          {search && (
            <button onClick={() => setSearch('')}
              style={{ marginTop: 12, padding: '8px 16px', borderRadius: 8, fontSize: 13, cursor: 'pointer',
                background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}>
              Clear Search
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start' }}>
          {/* Vendor grid */}
          <div style={{
            display: 'grid', gap: 16, flex: 1,
            gridTemplateColumns: selectedEnriched ? 'repeat(2, 1fr)' : 'repeat(auto-fill, minmax(280px, 1fr))',
            transition: 'grid-template-columns 0.3s',
          }}>
            {displayData.map(v => (
              <VendorCard
                key={v.id || v.vendor_name}
                vendor={v}
                effectiveLabel={v.effectiveLabel}
                isSelected={selectedEnriched?.vendor_name === v.vendor_name}
                onClick={() => setSelected(selectedEnriched?.vendor_name === v.vendor_name ? null : v)}
              />
            ))}
          </div>

          {/* Detail panel */}
          {selectedEnriched && (
            <div style={{ width: 300, flexShrink: 0 }}>
              <VendorDetailPanel
                vendor={selectedEnriched}
                effectiveLabel={selectedEnriched.effectiveLabel}
                onClose={() => setSelected(null)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
