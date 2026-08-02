import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const NAV_ITEMS = [
  { path: '/home',       label: 'Home',       icon: '⌂',  step: 0 },
  { path: '/upload',     label: 'Upload',     icon: '↑',  step: 1 },
  { path: '/processing', label: 'Processing', icon: '⚙',  step: 2 },
  { path: '/dashboard',  label: 'Dashboard',  icon: '▦',  step: 3 },
  { path: '/analytics',  label: 'Analytics',  icon: '◈',  step: 4 },
  { path: '/vendors',    label: 'Vendors',    icon: '◎',  step: 5 },
  { path: '/scan',       label: 'Scan',       icon: '⊡',  step: 6 },
  { path: '/contact',    label: 'Contact',    icon: '✉',  step: -1 },
];

export default function Navbar() {
  const navigate    = useNavigate();
  const location    = useLocation();
  const { state, dispatch } = useApp();
  const currentStep = NAV_ITEMS.find(n => n.path === location.pathname)?.step || 1;

  const toggleTheme = () => {
    dispatch({ type: 'SET_THEME', payload: state.theme === 'dark' ? 'light' : 'dark' });
  };

  return (
    <nav style={{
      background: 'var(--nav-bg)',
      borderBottom: '1px solid var(--nav-border)',
      position: 'sticky', top: 0, zIndex: 50,
      transition: 'background 0.3s, border-color 0.3s',
    }}>
      <div style={{
        maxWidth: 1280, margin: '0 auto',
        padding: '0 20px',
        display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', height: 52,
      }}>
        {/* Logo */}
        <div
          onClick={() => navigate('/home')}
          style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
        >
          <div style={{
            width: 30, height: 30, borderRadius: 8,
            background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontWeight: 700, fontSize: 13, fontFamily: 'Outfit, sans-serif',
            boxShadow: '0 2px 8px rgba(59,130,246,0.4)',
          }}>IG</div>
          <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)', fontFamily: 'Outfit, sans-serif', letterSpacing: '-0.02em' }}>
            Invoice Guard
          </span>
          <span style={{
            fontSize: 10, fontWeight: 600, color: '#60a5fa',
            background: '#1e3a5f', border: '1px solid #1d4ed8',
            padding: '1px 6px', borderRadius: 4,
          }}>AI</span>
        </div>

        {/* Nav links */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {NAV_ITEMS.map(item => {
            const isActive = location.pathname === item.path;
            const isDone   = item.step > 0 && item.step < currentStep;
            const isLocked = item.step > 1 && !state.sessionId
              && item.path !== '/home' && item.path !== '/upload'
              && item.path !== '/vendors' && item.path !== '/scan'
              && item.path !== '/contact';

            return (
              <button
                key={item.path}
                onClick={() => !isLocked && navigate(item.path)}
                disabled={isLocked}
                className={`nav-item ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}
                style={{ opacity: isLocked ? 0.35 : 1, cursor: isLocked ? 'not-allowed' : 'pointer' }}
              >
                <span style={{ fontSize: 14 }}>{item.icon}</span>
                <span>{item.label}</span>
                {isDone && <span style={{ fontSize: 10, color: '#34d399' }}>✓</span>}
              </button>
            );
          })}
        </div>

        {/* Right side: theme toggle + session badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Theme toggle */}
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            title={state.theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {state.theme === 'dark' ? '☀️' : '🌙'}
          </button>

          {/* Session badge */}
          {state.sessionId && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '5px 10px', borderRadius: 8,
              background: 'var(--bg-input)', border: '1px solid var(--border-subtle)',
            }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#34d399', display: 'inline-block' }} />
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                <span style={{ color: '#60a5fa' }}>{state.sessionId.slice(0, 8)}</span>
              </span>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
