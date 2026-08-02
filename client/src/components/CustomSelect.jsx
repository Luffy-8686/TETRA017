import { useState, useRef, useEffect } from 'react';

/**
 * CustomSelect — Replaces the native <select> with a styled glassmorphism dropdown.
 *
 * Props:
 *   value       — current value
 *   onChange    — (newValue) => void
 *   options     — [{ value, label, icon? }]
 *   placeholder — string (shown when no value selected)
 *   minWidth    — number (px, default 180)
 */
export default function CustomSelect({ value, onChange, options = [], placeholder = 'Select…', minWidth = 180 }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Close when clicking outside
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const selected = options.find(o => o.value === value);

  return (
    <div ref={ref} className="custom-select-container" style={{ minWidth }}>
      {/* Trigger */}
      <button
        type="button"
        className={`custom-select-trigger ${open ? 'open' : ''}`}
        onClick={() => setOpen(v => !v)}
        style={{ width: '100%' }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {selected?.icon && <span>{selected.icon}</span>}
          <span>{selected ? selected.label : placeholder}</span>
        </span>
        <svg
          className={`custom-select-chevron ${open ? 'open' : ''}`}
          width="14" height="14" viewBox="0 0 24 24"
          fill="none" stroke="currentColor" strokeWidth="2.5"
          strokeLinecap="round" strokeLinejoin="round"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {/* Panel */}
      {open && (
        <div className="custom-select-panel">
          {options.map(opt => {
            const isSelected = opt.value === value;
            return (
              <div
                key={opt.value}
                className={`custom-select-option ${isSelected ? 'selected' : ''}`}
                onClick={() => { onChange(opt.value); setOpen(false); }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {opt.icon && <span style={{ fontSize: 15 }}>{opt.icon}</span>}
                  <span>{opt.label}</span>
                </span>
                {isSelected && <span className="check">✓</span>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
