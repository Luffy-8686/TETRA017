import { createContext, useContext, useReducer } from 'react';

const AppContext = createContext(null);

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
};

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
    case 'RESET': return { ...initialState };
    default: return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
