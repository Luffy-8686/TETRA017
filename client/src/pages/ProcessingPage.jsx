import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { processSession, getExceptions, getStats, getAuditLog } from '../api/client';

const CHECK_LABELS = {
  DUPLICATE_CHECK: 'Duplicate Detection',
  LEDGER_MATCH: 'Ledger Matching',
  AMOUNT_CHECK: 'Amount Verification',
  DATE_CHECK: 'Date Validation',
  GSTIN_CHECK: 'GSTIN Format Check',
  VENDOR_MASTER_CHECK: 'Vendor Authorization',
  UNUSUAL_ACTIVITY_CHECK: 'Unusual Activity Scan',
};

const ANOMALY_TYPES = [
  'DUPLICATE_CHECK',
  'LEDGER_MATCH',
  'AMOUNT_CHECK',
  'DATE_CHECK',
  'GSTIN_CHECK',
  'VENDOR_MASTER_CHECK',
  'UNUSUAL_ACTIVITY_CHECK',
];

function CheckRow({ label, status }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
      <span className="text-sm text-slate-300">{label}</span>
      <span className={`flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-full
        ${status === 'done' ? 'bg-emerald-500/20 text-emerald-400' :
          status === 'running' ? 'bg-amber-500/20 text-amber-400' :
          'bg-white/5 text-slate-500'}`}>
        {status === 'done' && '✓ Complete'}
        {status === 'running' && <><span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" /> Running</>}
        {status === 'pending' && '• Queued'}
      </span>
    </div>
  );
}

export default function ProcessingPage() {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
  const [status, setStatus] = useState('idle');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [checkStatuses, setCheckStatuses] = useState(
    Object.fromEntries(ANOMALY_TYPES.map(t => [t, 'pending']))
  );
  const [currentCheck, setCurrentCheck] = useState(0);

  const sessionId = state.sessionId;

  useEffect(() => {
    if (!sessionId) { navigate('/upload'); return; }
    runProcessing();
  }, []);

  const animateChecks = () => {
    ANOMALY_TYPES.forEach((check, i) => {
      setTimeout(() => {
        setCurrentCheck(i);
        setCheckStatuses(prev => ({ ...prev, [check]: 'running' }));
        setTimeout(() => {
          setCheckStatuses(prev => ({ ...prev, [check]: 'done' }));
        }, 800);
      }, i * 600);
    });
  };

  const runProcessing = async () => {
    setStatus('processing');
    setError('');
    animateChecks();

    try {
      const result = await processSession(sessionId);
      dispatch({ type: 'SET_PROCESSING_RESULT', payload: result });

      // Fetch results for dashboard
      const [exceptions, stats, auditLog] = await Promise.all([
        getExceptions(sessionId),
        getStats(sessionId),
        getAuditLog(sessionId),
      ]);

      dispatch({ type: 'SET_EXCEPTIONS', payload: exceptions });
      dispatch({ type: 'SET_STATS', payload: stats });
      dispatch({ type: 'SET_AUDIT_LOG', payload: auditLog.entries });
      dispatch({ type: 'SET_STATUS', payload: 'completed' });
      setResult(result);
      setStatus('done');
    } catch (err) {
      setError(err.message);
      setStatus('error');
      dispatch({ type: 'SET_STATUS', payload: 'failed' });
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-10">
      <div className="text-center mb-8 animate-fade-in-up">
        <div className="text-5xl mb-4">
          {status === 'done' ? '🎯' : status === 'error' ? '⚠️' : '⚙️'}
        </div>
        <h1 className="text-3xl font-display font-bold text-white mb-2">
          {status === 'done' ? 'Analysis Complete!' :
           status === 'error' ? 'Processing Failed' :
           'Running Risk Analysis...'}
        </h1>
        <p className="text-slate-400">
          {status === 'done'
            ? `Found ${result?.exceptions_found} exceptions across ${result?.invoices_processed} invoices`
            : status === 'error'
            ? error
            : 'Reconciling invoices against ledger and vendor master'}
        </p>
      </div>

      {/* Check list */}
      <div className="glass rounded-2xl p-6 mb-6">
        <h2 className="text-white font-semibold mb-4">Running 7 Anomaly Checks</h2>
        {ANOMALY_TYPES.map(check => (
          <CheckRow
            key={check}
            label={CHECK_LABELS[check]}
            status={checkStatuses[check]}
          />
        ))}
      </div>

      {/* Results summary */}
      {result && (
        <div className="glass rounded-2xl p-6 mb-6 animate-fade-in">
          <h2 className="text-white font-semibold mb-4">Results Summary</h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Invoices Processed', value: result.invoices_processed, color: 'text-teal-400' },
              { label: 'Exceptions Found', value: result.exceptions_found, color: 'text-rose-400' },
              { label: 'Audit Log Entries', value: result.audit_entries, color: 'text-amber-400' },
              { label: 'Risk-Adjusted Value', value: `₹${(result.total_risk_adjusted_value || 0).toLocaleString('en-IN')}`, color: 'text-gold-400' },
            ].map(stat => (
              <div key={stat.label} className="bg-white/5 rounded-xl p-4">
                <div className={`text-2xl font-bold font-display ${stat.color}`}>{stat.value}</div>
                <div className="text-xs text-slate-400 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Exception types breakdown */}
          {result.by_type && Object.keys(result.by_type).length > 0 && (
            <div className="mt-4">
              <div className="text-sm text-slate-400 mb-2">Exception Breakdown</div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(result.by_type).map(([type, count]) => (
                  <span key={type} className="px-2 py-1 rounded-lg bg-white/5 text-xs text-slate-300 border border-white/10">
                    {type.replace(/_/g, ' ')} × {count}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm">
          ⚠️ {error}
        </div>
      )}

      {/* CTA */}
      {status === 'done' && (
        <button
          onClick={() => navigate('/dashboard')}
          className="w-full py-4 rounded-2xl font-semibold text-lg bg-gradient-to-r from-teal-500 to-teal-400 text-navy-900 hover:opacity-90 hover:scale-[1.01] transition-all glow-teal animate-fade-in"
        >
          📊 View Exception Dashboard →
        </button>
      )}
      {status === 'error' && (
        <button
          onClick={() => navigate('/upload')}
          className="w-full py-4 rounded-2xl font-semibold text-lg bg-white/10 text-white hover:bg-white/20 transition-all"
        >
          ← Go Back & Retry
        </button>
      )}
    </div>
  );
}
