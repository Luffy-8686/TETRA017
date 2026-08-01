import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const steps = [
  { path: '/', label: 'Upload', icon: '📁' },
  { path: '/processing', label: 'Processing', icon: '⚙️' },
  { path: '/dashboard', label: 'Dashboard', icon: '📊' },
];

export default function Navbar() {
  const location = useLocation();
  const { state } = useApp();

  return (
    <nav className="sticky top-0 z-50 glass border-b border-white/10">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center text-lg shadow-lg">
            🛡️
          </div>
          <div>
            <span className="font-display font-bold text-white text-lg tracking-tight">InvoiceGuard</span>
            <span className="ml-2 text-xs text-teal-400/80 font-medium">AI Risk Scanner</span>
          </div>
        </div>

        {/* Steps nav */}
        <div className="flex items-center gap-1">
          {steps.map((step, i) => {
            const isActive = location.pathname === step.path;
            const isDone =
              (step.path === '/' && state.uploadedInvoices.length > 0) ||
              (step.path === '/processing' && state.processingResult) ||
              (step.path === '/dashboard' && state.exceptions.length > 0);

            return (
              <div key={step.path} className="flex items-center">
                <Link
                  to={step.path}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                    ${isActive
                      ? 'bg-teal-500/20 text-teal-400 border border-teal-500/30'
                      : isDone
                      ? 'text-emerald-400 hover:bg-white/5'
                      : 'text-slate-400 hover:bg-white/5 hover:text-white'
                    }`}
                >
                  <span>{step.icon}</span>
                  <span>{step.label}</span>
                  {isDone && !isActive && <span className="text-xs">✓</span>}
                </Link>
                {i < steps.length - 1 && (
                  <span className="mx-1 text-slate-600">›</span>
                )}
              </div>
            );
          })}
        </div>

        {/* Session badge */}
        <div className="flex items-center gap-3">
          {state.sessionId && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
              <div className={`w-2 h-2 rounded-full ${
                state.sessionStatus === 'completed' ? 'bg-emerald-400 animate-pulse' :
                state.sessionStatus === 'processing' ? 'bg-amber-400 animate-pulse' :
                state.sessionStatus === 'failed' ? 'bg-rose-400' :
                'bg-slate-500'
              }`} />
              <span className="text-xs text-slate-300 font-mono">
                {state.sessionId.slice(0, 8)}
              </span>
            </div>
          )}
          <div className="text-xs text-slate-500 font-medium">TetraTHON 2026</div>
        </div>
      </div>
    </nav>
  );
}
