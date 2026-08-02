import { useNavigate } from 'react-router-dom';

const STATS = [
  { value: '7', label: 'Anomaly Detectors', icon: '🔍' },
  { value: '99%+', label: 'Field Accuracy', icon: '🎯' },
  { value: '<10s', label: 'Per Invoice', icon: '⚡' },
  { value: '₹∞', label: 'Fraud Prevented', icon: '🛡️' },
  { value: 'GSTIN', label: 'Validation Built-in', icon: '✅' },
  { value: 'AI', label: 'Gemini Vision', icon: '🤖' },
];

const FEATURES = [
  {
    icon: '🤖',
    title: 'Gemini Vision AI',
    desc: 'Google\'s Gemini Vision model extracts every field from invoice images/PDFs — vendor, GSTIN, amounts, dates — with confidence scoring.',
    color: '#3b82f6',
  },
  {
    icon: '🔍',
    title: '7-Point Anomaly Engine',
    desc: 'Detects Duplicates, Amount Mismatches, Missing Ledger Entries, Unknown Vendors, Invalid GSTINs, Date Mismatches, and Unusual Activity patterns.',
    color: '#8b5cf6',
  },
  {
    icon: '🏢',
    title: 'Vendor Trust Profiles',
    desc: 'Every vendor automatically receives a trust score — TRUSTED, CAUTION, WATCH, or BLACKLISTED — based on historical invoice behaviour.',
    color: '#14b8a6',
  },
  {
    icon: '📊',
    title: 'Risk-Ranked Dashboard',
    desc: 'Each detected exception is scored HIGH / MEDIUM / LOW. Reviewers can accept or reject with audit notes — fully traceable.',
    color: '#f59e0b',
  },
  {
    icon: '📷',
    title: 'Live Invoice Scanner',
    desc: 'Scan physical invoices in real-time using your device camera. AI extracts all fields instantly — no manual entry needed.',
    color: '#10b981',
  },
  {
    icon: '📈',
    title: 'Analytics & Trends',
    desc: 'Visual analytics of exception types over time, vendor risk distribution, and total exposure. Export audit-ready reports.',
    color: '#ef4444',
  },
];

const TEAM = [
  { name: 'Meghraj', role: 'Team Lead & Full-Stack Dev' },
  { name: 'StrawHat FinTech', role: 'TetraTHON 2026 — Track C: FinTech' },
];

export default function HomePage() {
  const navigate = useNavigate();

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)' }}>
      {/* ══ HERO ══════════════════════════════════════════ */}
      <section className="home-hero" style={{ padding: '80px 24px 60px', textAlign: 'center' }}>
        <div style={{ maxWidth: 800, margin: '0 auto' }}>
          {/* Badge */}
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '6px 16px', borderRadius: 999,
            background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.25)',
            color: '#60a5fa', fontSize: 12, fontWeight: 600, marginBottom: 24,
          }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#60a5fa', animation: 'pulseGlow 2s infinite', display: 'inline-block' }} />
            TetraTHON 2026 · Track C: FinTech · Problem Statement PS-1
          </div>

          {/* Title */}
          <h1 style={{
            fontSize: 'clamp(36px, 6vw, 64px)', fontWeight: 800,
            fontFamily: 'Outfit, sans-serif', lineHeight: 1.1,
            color: 'var(--text-primary)', marginBottom: 20,
          }}>
            AI-Powered{' '}
            <span className="gradient-text">Invoice Guard</span>
          </h1>

          {/* Subtitle */}
          <p style={{
            fontSize: 18, color: 'var(--text-secondary)', lineHeight: 1.7,
            maxWidth: 620, margin: '0 auto 40px',
          }}>
            An intelligent invoice fraud detection platform that uses <strong style={{ color: 'var(--text-primary)' }}>Google Gemini Vision AI</strong> to extract fields, 
            cross-reference ledgers, and flag financial anomalies in seconds — not hours.
          </p>

          {/* CTA Buttons */}
          <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => navigate('/upload')}
              style={{
                padding: '14px 32px', borderRadius: 12, fontSize: 15, fontWeight: 700,
                background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                color: '#fff', border: 'none', cursor: 'pointer',
                boxShadow: '0 8px 24px rgba(59,130,246,0.35)',
                transition: 'all 0.2s',
                display: 'flex', alignItems: 'center', gap: 10,
              }}
              onMouseOver={e => e.currentTarget.style.transform = 'translateY(-2px)'}
              onMouseOut={e => e.currentTarget.style.transform = 'none'}
            >
              🚀 Launch AI Invoice Guard
            </button>
            <button
              onClick={() => navigate('/scan')}
              style={{
                padding: '14px 32px', borderRadius: 12, fontSize: 15, fontWeight: 700,
                background: 'var(--bg-card)', color: 'var(--text-primary)',
                border: '1px solid var(--border-subtle)', cursor: 'pointer',
                transition: 'all 0.2s',
                display: 'flex', alignItems: 'center', gap: 10,
              }}
              onMouseOver={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.borderColor = '#14b8a6'; }}
              onMouseOut={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.borderColor = 'var(--border-subtle)'; }}
            >
              📷 Open Invoice Scanner
            </button>
          </div>
        </div>
      </section>

      {/* ══ TOOL CARDS ═══════════════════════════════════ */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '60px 24px' }}>
        <h2 style={{
          textAlign: 'center', fontSize: 28, fontWeight: 700,
          fontFamily: 'Outfit, sans-serif', color: 'var(--text-primary)', marginBottom: 8,
        }}>
          Choose Your Tool
        </h2>
        <p style={{ textAlign: 'center', color: 'var(--text-secondary)', marginBottom: 40, fontSize: 14 }}>
          Two powerful ways to guard your finances
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
          {/* Tool 1: AI Invoice Guard */}
          <div
            className="tool-card"
            onClick={() => navigate('/upload')}
          >
            <div style={{
              width: 56, height: 56, borderRadius: 16, marginBottom: 20,
              background: 'linear-gradient(135deg, rgba(59,130,246,0.2), rgba(139,92,246,0.2))',
              border: '1px solid rgba(59,130,246,0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26,
            }}>🤖</div>
            <h3 style={{ fontSize: 22, fontWeight: 700, fontFamily: 'Outfit,sans-serif', color: 'var(--text-primary)', marginBottom: 10 }}>
              AI Invoice Guard
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.65, marginBottom: 20 }}>
              Upload batches of invoices with your purchase ledger and vendor master. 
              Gemini AI extracts all fields and our 7-point reconciliation engine instantly 
              flags anomalies, duplicates, and fraud patterns.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 24 }}>
              {['Batch Processing', 'Ledger Matching', 'Vendor Trust', 'Full Dashboard'].map(tag => (
                <span key={tag} style={{
                  padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 600,
                  background: 'rgba(59,130,246,0.1)', color: '#60a5fa',
                  border: '1px solid rgba(59,130,246,0.2)',
                }}>{tag}</span>
              ))}
            </div>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              color: '#60a5fa', fontSize: 13, fontWeight: 600,
            }}>
              Start Analysis <span>→</span>
            </div>
          </div>

          {/* Tool 2: Invoice Scanner */}
          <div
            className="tool-card tool-card-teal"
            onClick={() => navigate('/scan')}
          >
            <div style={{
              width: 56, height: 56, borderRadius: 16, marginBottom: 20,
              background: 'linear-gradient(135deg, rgba(20,184,166,0.2), rgba(6,182,212,0.2))',
              border: '1px solid rgba(20,184,166,0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26,
            }}>📷</div>
            <h3 style={{ fontSize: 22, fontWeight: 700, fontFamily: 'Outfit,sans-serif', color: 'var(--text-primary)', marginBottom: 10 }}>
              Invoice Scanner
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.65, marginBottom: 20 }}>
              Capture any physical invoice with your device camera or upload a photo. 
              AI instantly extracts vendor name, invoice number, GSTIN, amounts, and 
              dates — zero manual data entry.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 24 }}>
              {['Live Camera', 'PDF Support', 'Instant Fields', 'Risk Detection'].map(tag => (
                <span key={tag} style={{
                  padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 600,
                  background: 'rgba(20,184,166,0.1)', color: '#2dd4bf',
                  border: '1px solid rgba(20,184,166,0.2)',
                }}>{tag}</span>
              ))}
            </div>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              color: '#2dd4bf', fontSize: 13, fontWeight: 600,
            }}>
              Open Scanner <span>→</span>
            </div>
          </div>
        </div>
      </section>

      {/* ══ STATS STRIP ═══════════════════════════════════ */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px 60px' }}>
        <div className="stats-strip" style={{ padding: '32px 24px' }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
            gap: 16,
          }}>
            {STATS.map(s => (
              <div key={s.label} style={{ textAlign: 'center', padding: '12px 8px' }}>
                <div style={{ fontSize: 24, marginBottom: 6 }}>{s.icon}</div>
                <div style={{
                  fontSize: 28, fontWeight: 800, fontFamily: 'Outfit, sans-serif',
                  background: 'var(--gradient-brand)',
                  WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text', marginBottom: 4,
                }}>{s.value}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ PROJECT SUMMARY ═══════════════════════════════ */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px 60px' }}>
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 32, alignItems: 'start',
        }}>
          <div>
            <h2 style={{
              fontSize: 28, fontWeight: 700, fontFamily: 'Outfit, sans-serif',
              color: 'var(--text-primary)', marginBottom: 16,
            }}>
              The Problem We Solve
            </h2>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.8, fontSize: 14, marginBottom: 16 }}>
              Indian enterprises process <strong style={{ color: 'var(--text-primary)' }}>millions of invoices</strong> monthly. 
              Manual verification is slow, error-prone, and often misses sophisticated fraud patterns 
              like duplicate billing, GSTIN spoofing, and amount manipulation.
            </p>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.8, fontSize: 14, marginBottom: 16 }}>
              According to ACFE's 2024 report, <strong style={{ color: '#f87171' }}>billing fraud accounts for 22%</strong> of all 
              occupational fraud, with a median loss of <strong style={{ color: '#f87171' }}>$100,000 per case</strong>. 
              GST mismatches and vendor impersonation are rising at 35% year-over-year.
            </p>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.8, fontSize: 14 }}>
              InvoiceGuard bridges the gap between raw financial data and actionable intelligence — 
              giving finance teams a <strong style={{ color: '#34d399' }}>real-time fraud detection layer</strong> powered by Google Gemini AI.
            </p>
          </div>

          <div>
            <h2 style={{
              fontSize: 28, fontWeight: 700, fontFamily: 'Outfit, sans-serif',
              color: 'var(--text-primary)', marginBottom: 16,
            }}>
              How It Works
            </h2>
            {[
              { num: '01', title: 'Upload Invoices + Data', desc: 'Batch upload PDF/image invoices alongside your purchase ledger (CSV) and vendor master (CSV).' },
              { num: '02', title: 'AI Extracts Fields', desc: 'Gemini Vision AI reads every invoice and extracts: vendor, GSTIN, invoice#, amounts, dates, tax lines.' },
              { num: '03', title: '7-Point Reconciliation', desc: 'Our engine cross-references against ledger, vendor master, and historical patterns to flag anomalies.' },
              { num: '04', title: 'Review & Act', desc: 'Finance teams accept/reject exceptions with full audit trail. Vendor trust scores auto-update.' },
            ].map(step => (
              <div key={step.num} style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                  background: 'linear-gradient(135deg, rgba(59,130,246,0.2), rgba(139,92,246,0.2))',
                  border: '1px solid rgba(59,130,246,0.25)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 11, fontWeight: 700, color: '#60a5fa', fontFamily: 'monospace',
                }}>{step.num}</div>
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 14, marginBottom: 4 }}>{step.title}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{step.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ FEATURES GRID ═════════════════════════════════ */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px 60px' }}>
        <h2 style={{
          textAlign: 'center', fontSize: 28, fontWeight: 700,
          fontFamily: 'Outfit, sans-serif', color: 'var(--text-primary)', marginBottom: 8,
        }}>
          Powerful Features
        </h2>
        <p style={{ textAlign: 'center', color: 'var(--text-secondary)', marginBottom: 40, fontSize: 14 }}>
          Built for modern finance teams that demand speed and accuracy
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
          {FEATURES.map(f => (
            <div key={f.title} className="feature-card">
              <div style={{
                width: 44, height: 44, borderRadius: 12, marginBottom: 16,
                background: `${f.color}18`, border: `1px solid ${f.color}30`,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22,
              }}>{f.icon}</div>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>{f.title}</h3>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.65 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ══ BUILT FOR INDIA SECTION ═══════════════════════ */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px 60px' }}>
        <div style={{
          borderRadius: 20,
          background: 'linear-gradient(135deg, rgba(59,130,246,0.08), rgba(139,92,246,0.08))',
          border: '1px solid rgba(59,130,246,0.2)',
          padding: '40px 32px', textAlign: 'center',
        }}>
          <div style={{ fontSize: 40, marginBottom: 16 }}>🇮🇳</div>
          <h2 style={{ fontSize: 26, fontWeight: 700, fontFamily: 'Outfit, sans-serif', color: 'var(--text-primary)', marginBottom: 12 }}>
            Built for India's GST Ecosystem
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.8, maxWidth: 600, margin: '0 auto 24px' }}>
            Full GSTIN format validation (15-character PAN-based), HSN code verification, 
            CGST/SGST/IGST tax structure checks, and compliance with Indian invoice numbering standards.
            Designed for the ₹1.5 trillion GST digital economy.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            {['GSTIN Validator', 'GST Tax Checks', 'HSN Codes', 'Indian Date Formats', 'INR Amounts', 'Audit Ready'].map(tag => (
              <span key={tag} style={{
                padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600,
                background: 'rgba(59,130,246,0.1)', color: '#93c5fd',
                border: '1px solid rgba(59,130,246,0.2)',
              }}>{tag}</span>
            ))}
          </div>
        </div>
      </section>

      {/* ══ FOOTER ════════════════════════════════════════ */}
      <footer className="footer-bg" style={{ padding: '40px 24px 24px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 32, marginBottom: 40 }}>
            {/* Brand */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: 8,
                  background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontWeight: 700, fontSize: 13, fontFamily: 'Outfit',
                }}>IG</div>
                <span style={{ fontWeight: 700, fontSize: 16, color: 'var(--text-primary)', fontFamily: 'Outfit' }}>Invoice Guard</span>
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                AI-powered invoice fraud detection for modern finance teams.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h4 style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 14 }}>Quick Links</h4>
              {[
                { label: 'AI Invoice Guard', path: '/upload' },
                { label: 'Invoice Scanner', path: '/scan' },
                { label: 'Dashboard', path: '/dashboard' },
                { label: 'Vendor Profiles', path: '/vendors' },
              ].map(l => (
                <div key={l.label}
                  onClick={() => navigate(l.path)}
                  style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8, cursor: 'pointer' }}
                  onMouseOver={e => e.currentTarget.style.color = '#60a5fa'}
                  onMouseOut={e => e.currentTarget.style.color = 'var(--text-secondary)'}
                >
                  → {l.label}
                </div>
              ))}
            </div>

            {/* Social Links */}
            <div>
              <h4 style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 14 }}>Connect</h4>
              {[
                { label: 'GitHub', icon: '⌨️', url: 'https://github.com/Luffy-8686/StrawHat-FinTech' },
                { label: 'LinkedIn', icon: '💼', url: 'https://linkedin.com' },
                { label: 'Twitter / X', icon: '🐦', url: 'https://twitter.com' },
                { label: 'Instagram', icon: '📷', url: 'https://instagram.com' },
              ].map(s => (
                <a key={s.label} href={s.url} target="_blank" rel="noopener noreferrer"
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8,
                    textDecoration: 'none', transition: 'color 0.15s',
                  }}
                  onMouseOver={e => e.currentTarget.style.color = '#60a5fa'}
                  onMouseOut={e => e.currentTarget.style.color = 'var(--text-secondary)'}
                >
                  <span>{s.icon}</span> {s.label}
                </a>
              ))}
            </div>

            {/* Contact */}
            <div>
              <h4 style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 14 }}>Contact Us</h4>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 14 }}>
                Have questions, feedback, or partnership inquiries? We'd love to hear from you.
              </p>
              <button
                onClick={() => navigate('/contact')}
                style={{
                  padding: '9px 18px', borderRadius: 8, fontSize: 13, fontWeight: 600,
                  background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                  color: '#fff', border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 8,
                }}
                onMouseOver={e => e.currentTarget.style.opacity = '0.85'}
                onMouseOut={e => e.currentTarget.style.opacity = '1'}
              >
                ✉️ Contact Us
              </button>
            </div>
          </div>

          {/* Bottom bar */}
          <div style={{
            paddingTop: 20, borderTop: '1px solid var(--border-subtle)',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12,
          }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              © 2026 Invoice Guard · StrawHat FinTech · TetraTHON 2026
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', gap: 16 }}>
              <span>Built with ❤️ and ☕ by Team Straw Hats.</span>
              <span>·</span>
              <span>Track C: FinTech · PS-1</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
