import { useApp } from '../context/AppContext';

const ICONS = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' };

export default function ToastContainer() {
  const { state, dispatch } = useApp();

  if (!state.toasts.length) return null;

  return (
    <div className="toast-container">
      {state.toasts.map(t => (
        <div
          key={t.id}
          className={`toast toast-${t.type || 'info'} animate-toast`}
          onClick={() => dispatch({ type: 'REMOVE_TOAST', payload: t.id })}
          style={{ cursor: 'pointer' }}
        >
          <span style={{ fontSize: 16, flexShrink: 0 }}>{ICONS[t.type] || ICONS.info}</span>
          <span style={{ flex: 1 }}>{t.message}</span>
          <span style={{ opacity: 0.5, fontSize: 12, flexShrink: 0 }}>✕</span>
        </div>
      ))}
    </div>
  );
}
