import { useState } from 'react';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sent, setSent] = useState(false);

  const handleChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const mailtoLink = `mailto:invoiceguard2026@gmail.com?subject=${encodeURIComponent(
      form.subject || 'InvoiceGuard Enquiry'
    )}&body=${encodeURIComponent(
      `Name: ${form.name}\nEmail: ${form.email}\n\n${form.message}`
    )}`;
    window.location.href = mailtoLink;
    setSent(true);
  };

  const FAQS = [
    { q: 'What file formats are supported?', a: 'Invoices: PDF, PNG, JPG, JPEG. Ledger and Vendor Master: CSV, XLSX.' },
    { q: 'How accurate is the AI extraction?', a: 'Gemini Vision achieves 99%+ accuracy on clean, high-resolution invoices. Blurry or handwritten invoices may require manual review.' },
    { q: 'Is my data stored permanently?', a: 'Session data is stored locally for the duration of your session. No invoice data is sent to third-party servers beyond Gemini AI processing.' },
    { q: 'Can I export the results?', a: 'Yes! From the Dashboard you can export all flagged exceptions as a CSV for offline review or audit reports.' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)', padding: '40px 24px 60px' }}>
      <div style={{ maxWidth: 1000, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 48 }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>✉️</div>
          <h1 style={{
            fontSize: 36, fontWeight: 800, fontFamily: 'Outfit, sans-serif',
            color: 'var(--text-primary)', marginBottom: 12,
          }}>
            Get in <span className="gradient-text">Touch</span>
          </h1>
          <p style={{ fontSize: 15, color: 'var(--text-secondary)', maxWidth: 480, margin: '0 auto' }}>
            Have feedback, a bug to report, or want to collaborate? We're a student team at TetraTHON 2026 and we'd love to hear from you.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 32 }}>
          {/* Contact Form */}
          <div className="glass" style={{ padding: 32 }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 24 }}>Send a Message</h2>

            {sent ? (
              <div style={{
                textAlign: 'center', padding: '40px 20px',
                background: 'rgba(6,78,59,0.15)', border: '1px solid rgba(6,95,70,0.4)',
                borderRadius: 12,
              }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>🎉</div>
                <div style={{ color: '#34d399', fontWeight: 700, fontSize: 16, marginBottom: 8 }}>Email Client Opened!</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Your email client should open with your message pre-filled. Click Send to deliver it.</div>
                <button
                  onClick={() => setSent(false)}
                  style={{
                    marginTop: 20, padding: '8px 20px', borderRadius: 8, fontSize: 13,
                    background: 'var(--bg-elevated)', color: 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)', cursor: 'pointer',
                  }}
                >← Send Another Message</button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {[
                  { name: 'name', label: 'Your Name', type: 'text', placeholder: 'Meghraj Sharma', required: true },
                  { name: 'email', label: 'Email Address', type: 'email', placeholder: 'you@example.com', required: true },
                  { name: 'subject', label: 'Subject', type: 'text', placeholder: 'Bug Report / Feedback / Partnership', required: false },
                ].map(field => (
                  <div key={field.name}>
                    <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6, letterSpacing: '0.04em' }}>
                      {field.label.toUpperCase()} {field.required && <span style={{ color: '#f87171' }}>*</span>}
                    </label>
                    <input
                      type={field.type}
                      name={field.name}
                      value={form[field.name]}
                      onChange={handleChange}
                      placeholder={field.placeholder}
                      required={field.required}
                      className="input"
                      style={{ width: '100%' }}
                    />
                  </div>
                ))}

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6, letterSpacing: '0.04em' }}>
                    MESSAGE <span style={{ color: '#f87171' }}>*</span>
                  </label>
                  <textarea
                    name="message"
                    value={form.message}
                    onChange={handleChange}
                    placeholder="Describe your feedback, bug, or question..."
                    required
                    rows={5}
                    className="input"
                    style={{ width: '100%', resize: 'vertical', fontFamily: 'inherit' }}
                  />
                </div>

                <button
                  type="submit"
                  style={{
                    padding: '12px 24px', borderRadius: 10, fontSize: 14, fontWeight: 700,
                    background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                    color: '#fff', border: 'none', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                    transition: 'opacity 0.2s',
                  }}
                  onMouseOver={e => e.currentTarget.style.opacity = '0.85'}
                  onMouseOut={e => e.currentTarget.style.opacity = '1'}
                >
                  ✉️ Send Message
                </button>
              </form>
            )}
          </div>

          {/* Right column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* Contact Info */}
            <div className="glass" style={{ padding: 24 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>Contact Information</h3>
              {[
                { icon: '📧', label: 'Email', value: 'invoiceguard2026@gmail.com' },
                { icon: '🏫', label: 'Event', value: 'TetraTHON 2026' },
                { icon: '🏷️', label: 'Track', value: 'Track C: FinTech · PS-1' },
                { icon: '👥', label: 'Team', value: 'StrawHat FinTech' },
              ].map(info => (
                <div key={info.label} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 14 }}>
                  <span style={{ fontSize: 18, flexShrink: 0, marginTop: 1 }}>{info.icon}</span>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: 2 }}>{info.label}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500 }}>{info.value}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* FAQ */}
            <div className="glass" style={{ padding: 24 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>FAQs</h3>
              {FAQS.map((faq, i) => (
                <details key={i} style={{ marginBottom: 12 }}>
                  <summary style={{
                    fontSize: 13, fontWeight: 600, color: 'var(--text-primary)',
                    cursor: 'pointer', padding: '8px 0', listStyle: 'none',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  }}>
                    <span>{faq.q}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: 16 }}>›</span>
                  </summary>
                  <div style={{
                    fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.65,
                    paddingTop: 8, paddingBottom: 4,
                    borderTop: '1px solid var(--border-subtle)', marginTop: 4,
                  }}>{faq.a}</div>
                </details>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
