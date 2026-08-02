import { createContext, useContext, useReducer, useEffect } from 'react';

const AppContext = createContext(null);

const savedTheme = localStorage.getItem('ig-theme') || 'dark';

const initialState = {
  sessionId: null,
  sessionStatus: 'idle', // idle | uploading | processing | completed | failed
  uploadedInvoices: [],
  ledgerUploaded: false,
  vendorUploaded: false,
  processingResult: null,
  exceptions: [],
  stats: null,
  auditLog: [],
  activeExceptionId: null,
  filters: { tier: '', type: '', search: '' },
  theme: savedTheme,       // 'dark' | 'light'
  toasts: [],              // [{ id, message, type }]
};

let toastCounter = 0;

function reducer(state, action) {
  switch (action.type) {
    case 'SET_SESSION': return { ...state, sessionId: action.payload };
    case 'SET_STATUS': return { ...state, sessionStatus: action.payload };
    case 'SET_INVOICES': return { ...state, uploadedInvoices: action.payload };
    case 'SET_LEDGER': return { ...state, ledgerUploaded: action.payload };
    case 'SET_VENDOR': return { ...state, vendorUploaded: action.payload };
    case 'SET_PROCESSING_RESULT': return { ...state, processingResult: action.payload };
    case 'SET_EXCEPTIONS': return { ...state, exceptions: action.payload };
    case 'SET_STATS': return { ...state, stats: action.payload };
    case 'SET_AUDIT_LOG': return { ...state, auditLog: action.payload };
    case 'SET_ACTIVE_EXCEPTION': return { ...state, activeExceptionId: action.payload };
    case 'SET_FILTERS': return { ...state, filters: { ...state.filters, ...action.payload } };
    case 'SET_THEME':
      localStorage.setItem('ig-theme', action.payload);
      return { ...state, theme: action.payload };
    case 'ADD_TOAST':
      return { ...state, toasts: [...state.toasts, action.payload] };
    case 'REMOVE_TOAST':
      return { ...state, toasts: state.toasts.filter(t => t.id !== action.payload) };
    case 'RESET': return { ...initialState, theme: state.theme };
    default: return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  // Apply theme to document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
  }, [state.theme]);

  // Helper: show toast
  const showToast = (message, type = 'info', duration = 3500) => {
    const id = ++toastCounter;
    dispatch({ type: 'ADD_TOAST', payload: { id, message, type } });
    setTimeout(() => dispatch({ type: 'REMOVE_TOAST', payload: id }), duration);
  };

  return (
    <AppContext.Provider value={{ state, dispatch, showToast }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
