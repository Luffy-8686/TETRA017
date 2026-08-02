import { useState } from 'react';
import { updateExceptionStatus } from '../api/client';

export const TIER_COLORS = {
  HIGH:   { bg:'#4c1d1d', text:'#fca5a5', border:'#7f1d1d', dot:'#ef4444' },
  MEDIUM: { bg:'#451a03', text:'#fcd34d', border:'#78350f', dot:'#f59e0b' },
  LOW:    { bg:'#064e3b', text:'#6ee7b7', border:'#065f46', dot:'#10b981' },
};

export const TYPE_LABELS = {
  DUPLICATE:            '🔁 Duplicate',
  AMOUNT_MISMATCH:      '💰 Mismatch',
  MISSING_LEDGER:       '📭 No Ledger',
  VENDOR_NOT_IN_MASTER: '🏢 Unknown Vendor',
  INVALID_GSTIN:        '🔴 Bad GSTIN',
  DATE_MISMATCH:        '📅 Date Error',
  UNUSUAL_ACTIVITY:     '📈 Unusual',
};

const STATUS_STYLES = {
  PENDING:  { color:'#9ca3af', bg:'#1f2937', border:'#374151' },
  ACCEPTED: { color:'#34d399', bg:'#064e3b', border:'#065f46' },
  REJECTED: { color:'#f87171', bg:'#4c1d1d', border:'#7f1d1d' },
};

function fmt(amount) {
  if (!amount && amount !== 0) return null;
  return '₹' + Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

function StatusButtons({ exId, currentStatus, onStatusChange }) {
  const [loading, setLoading]       = useState(false);
  const [showNote, setShowNote]     = useState(false);
  const [note, setNote]             = useState('');
  const [pending, setPending]       = useState(null);

  const doUpdate = async (status) => {
    setLoading(true);
    try {
      await updateExceptionStatus(exId, status, note);
      onStatusChange(exId, status);
      setShowNote(false); setNote(''); setPending(null);
    } catch(e){ console.error(e); }
    finally { setLoading(false); }
  };

  const handleClick = (status) => {
    if (status === 'PENDING') { doUpdate('PENDING'); return; }
    setPending(status); setShowNote(true);
  };

  if (showNote) return (
    <div style={{ display:'flex', flexDirection:'column', gap:4 }}
      onClick={e => e.stopPropagation()}>
      <input
        autoFocus value={note}
        onChange={e => setNote(e.target.value)}
        onKeyDown={e => e.key==='Enter' && doUpdate(pending)}
        placeholder="Note (optional)…"
        style={{
          background:'#111827', border:'1px solid #374151', borderRadius:6,
          padding:'4px 8px', color:'#f9fafb', fontSize:11, outline:'none', width:'100%',
        }}
      />
      <div style={{ display:'flex', gap:4 }}>
        <button onClick={() => doUpdate(pending)} disabled={loading}
          style={{
            flex:1, padding:'3px 0', borderRadius:6, fontSize:11, fontWeight:600,
            cursor:'pointer', border:'none',
            background: pending==='ACCEPTED' ? '#065f46' : '#7f1d1d',
            color: pending==='ACCEPTED' ? '#6ee7b7' : '#fca5a5',
          }}>
          {loading ? '…' : `Confirm`}
        </button>
        <button onClick={() => { setShowNote(false); setPending(null); }}
          style={{ padding:'3px 8px', borderRadius:6, fontSize:11, cursor:'pointer',
            background:'#374151', color:'#9ca3af', border:'none' }}>
          ✕
        </button>
      </div>
    </div>
  );

  const s = STATUS_STYLES[currentStatus || 'PENDING'];

  if (currentStatus === 'ACCEPTED' || currentStatus === 'REJECTED') {
    const label = currentStatus === 'ACCEPTED' ? '✓ Accepted' : '✕ Rejected';
    return (
      <div style={{ display:'flex', alignItems:'center', gap:4 }}
        onClick={e=>e.stopPropagation()}>
        <span style={{
          fontSize:11, fontWeight:600, padding:'3px 8px', borderRadius:6,
          background:s.bg, color:s.color, border:`1px solid ${s.border}`,
        }}>{label}</span>
        <button onClick={() => doUpdate('PENDING')}
          style={{ fontSize:10, color:'#6b7280', background:'none', border:'none', cursor:'pointer', padding:'0 4px' }}>
          ↩
        </button>
      </div>
    );
  }

  return (
    <div style={{ display:'flex', gap:4 }} onClick={e=>e.stopPropagation()}>
      <button onClick={() => handleClick('ACCEPTED')} disabled={loading}
        style={{
          padding:'4px 10px', borderRadius:6, fontSize:11, fontWeight:600, cursor:'pointer',
          background:'#064e3b', color:'#6ee7b7', border:'1px solid #065f46',
        }}>✓ Accept</button>
      <button onClick={() => handleClick('REJECTED')} disabled={loading}
        style={{
          padding:'4px 10px', borderRadius:6, fontSize:11, fontWeight:600, cursor:'pointer',
          background:'#4c1d1d', color:'#fca5a5', border:'1px solid #7f1d1d',
        }}>✕ Reject</button>
    </div>
  );
}

export function ExceptionRow({ ex, isActive, onClick, onStatusChange }) {
  const tier = TIER_COLORS[ex.risk_tier] || TIER_COLORS.LOW;
  const vendor      = ex.vendor_name  || null;
  const invoiceNo   = ex.invoice_number || null;
  const hasVendor   = vendor || invoiceNo;
  const amount      = fmt(ex.total_amount);

  return (
    <tr
      onClick={onClick}
      style={{
        borderBottom: '1px solid #1f2937', cursor: 'pointer',
        background: isActive ? '#1e3a5f' : 'transparent',
        transition: 'background 0.12s',
      }}
      onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = '#1a2332'; }}
      onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
    >
      {/* Risk */}
      <td style={{ padding:'11px 14px', whiteSpace:'nowrap' }}>
        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
          <span style={{ width:6, height:6, borderRadius:'50%', background:tier.dot, display:'inline-block', flexShrink:0 }} />
          <span style={{
            fontSize:10, fontWeight:700, padding:'2px 6px', borderRadius:5,
            background:tier.bg, color:tier.text, border:`1px solid ${tier.border}`,
            letterSpacing:'0.03em',
          }}>{ex.risk_tier}</span>
          <span style={{ fontSize:12, fontWeight:600, color:'#d1d5db', fontFamily:'monospace' }}>
            {ex.risk_score}
          </span>
        </div>
      </td>

      {/* Type */}
      <td style={{ padding:'11px 14px' }}>
        <span style={{
          fontSize:11, padding:'3px 8px', borderRadius:6,
          background:'#374151', color:'#d1d5db', fontWeight:500,
        }}>{TYPE_LABELS[ex.exception_type] || ex.exception_type}</span>
      </td>

      {/* Vendor + Invoice# — FIXED: two separate lines, not one column */}
      <td style={{ padding:'11px 14px', maxWidth:160 }}>
        {vendor ? (
          <div style={{ fontSize:13, fontWeight:600, color:'#f9fafb', marginBottom:2, 
            overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
            {vendor}
          </div>
        ) : (
          <div style={{ fontSize:12, color:'#4b5563', fontStyle:'italic' }}>Not extracted</div>
        )}
        {invoiceNo ? (
          <div style={{ fontSize:11, color:'#6b7280', fontFamily:'monospace' }}>#{invoiceNo}</div>
        ) : (
          vendor && <div style={{ fontSize:11, color:'#4b5563' }}>No invoice #</div>
        )}
      </td>

      {/* Description */}
      <td style={{ padding:'11px 14px', maxWidth:220 }}>
        <div style={{
          fontSize:12, color:'#9ca3af', lineHeight:1.4,
          overflow:'hidden', display:'-webkit-box',
          WebkitLineClamp:2, WebkitBoxOrient:'vertical',
        }}>
          {ex.description || '—'}
        </div>
      </td>

      {/* Amount — FIXED: show filename if amount null */}
      <td style={{ padding:'11px 14px', textAlign:'right', whiteSpace:'nowrap' }}>
        {amount ? (
          <span style={{ fontSize:13, fontWeight:600, color:'#f9fafb' }}>{amount}</span>
        ) : ex.filename ? (
          <span style={{ fontSize:11, color:'#4b5563', maxWidth:100, 
            overflow:'hidden', textOverflow:'ellipsis', display:'block' }}>
            {ex.filename.replace(/\.(html|pdf)$/i, '')}
          </span>
        ) : (
          <span style={{ color:'#4b5563', fontSize:12 }}>—</span>
        )}
      </td>

      {/* Action */}
      <td style={{ padding:'11px 14px' }} onClick={e=>e.stopPropagation()}>
        <StatusButtons
          exId={ex.id}
          currentStatus={ex.status || 'PENDING'}
          onStatusChange={onStatusChange}
        />
      </td>
    </tr>
  );
}

export { StatusButtons };
