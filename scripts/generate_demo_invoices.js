/**
 * Demo Invoice Generator
 * Creates 18 synthetic HTML invoices in demo_data/invoices/
 * Run: node scripts/generate_demo_invoices.js
 */

const fs = require('fs');
const path = require('path');

const OUTPUT_DIR = path.join(__dirname, '..', 'demo_data', 'invoices');
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

function invoiceHtml({ invoiceNumber, date, vendor, gstin, address, items, notes }) {
  const subtotal = items.reduce((s, i) => s + i.qty * i.rate, 0);
  const cgst = items[0]?.cgstRate ? subtotal * (items[0].cgstRate / 100) : 0;
  const sgst = items[0]?.sgstRate ? subtotal * (items[0].sgstRate / 100) : 0;
  const igst = items[0]?.igstRate ? subtotal * (items[0].igstRate / 100) : 0;
  const total = subtotal + cgst + sgst + igst;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  body { font-family: Arial, sans-serif; font-size: 12px; color: #222; margin: 0; padding: 20px; }
  .header { display: flex; justify-content: space-between; border-bottom: 2px solid #1a56db; padding-bottom: 12px; margin-bottom: 16px; }
  .company { font-size: 18px; font-weight: bold; color: #1a56db; }
  .invoice-title { font-size: 22px; font-weight: bold; text-align: right; color: #1a56db; }
  .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
  .meta-box { background: #f8fafc; padding: 10px; border-radius: 4px; border: 1px solid #e2e8f0; }
  .label { font-size: 10px; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; }
  .value { font-weight: bold; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
  th { background: #1a56db; color: white; padding: 8px; text-align: left; font-size: 11px; }
  td { padding: 7px 8px; border-bottom: 1px solid #e2e8f0; }
  tr:nth-child(even) td { background: #f8fafc; }
  .totals { float: right; width: 280px; }
  .totals table td { padding: 4px 8px; }
  .total-row td { font-weight: bold; background: #1a56db; color: white; font-size: 13px; }
  .footer { margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 12px; font-size: 10px; color: #94a3b8; }
  .gstin-box { background: #fffbeb; border: 1px solid #f59e0b; padding: 8px 12px; border-radius: 4px; margin-bottom: 12px; font-size: 11px; }
  ${notes ? '.notes { background: #fef2f2; border: 1px solid #fca5a5; padding: 8px; border-radius: 4px; font-size: 11px; color: #dc2626; margin-bottom: 12px; }' : ''}
</style>
</head>
<body>
<div class="header">
  <div>
    <div class="company">${vendor.name}</div>
    <div>${vendor.address}</div>
    <div>Email: ${vendor.email} | Tel: ${vendor.phone}</div>
  </div>
  <div>
    <div class="invoice-title">TAX INVOICE</div>
    <div style="text-align:right; margin-top:4px;">#${invoiceNumber}</div>
  </div>
</div>

<div class="gstin-box">
  <strong>Supplier GSTIN:</strong> ${gstin} &nbsp;&nbsp; <strong>PAN:</strong> ${gstin.substring(2, 12)}
</div>

${notes ? `<div class="notes">⚠ NOTE: ${notes}</div>` : ''}

<div class="meta">
  <div class="meta-box">
    <div class="label">Bill To</div>
    <div class="value">StrawHat Enterprises Pvt Ltd</div>
    <div>Plot 42, MIDC Industrial Area</div>
    <div>Pune, Maharashtra 411018</div>
    <div><strong>GSTIN:</strong> 27AABCS9999P1Z5</div>
  </div>
  <div class="meta-box">
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
      <div><div class="label">Invoice Date</div><div class="value">${date}</div></div>
      <div><div class="label">Due Date</div><div class="value">${addDays(date, 30)}</div></div>
      <div><div class="label">Place of Supply</div><div class="value">${address}</div></div>
      <div><div class="label">Currency</div><div class="value">INR ₹</div></div>
    </div>
  </div>
</div>

<table>
  <thead>
    <tr>
      <th>#</th>
      <th>Description</th>
      <th>HSN/SAC</th>
      <th style="text-align:right">Qty</th>
      <th style="text-align:right">Rate (₹)</th>
      <th style="text-align:right">Amount (₹)</th>
    </tr>
  </thead>
  <tbody>
    ${items.map((item, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${item.desc}</td>
      <td>${item.hsn}</td>
      <td style="text-align:right">${item.qty}</td>
      <td style="text-align:right">${item.rate.toLocaleString('en-IN')}</td>
      <td style="text-align:right">${(item.qty * item.rate).toLocaleString('en-IN')}</td>
    </tr>`).join('')}
  </tbody>
</table>

<div class="totals">
  <table>
    <tr><td>Taxable Value</td><td style="text-align:right">₹${subtotal.toLocaleString('en-IN', {minimumFractionDigits:2})}</td></tr>
    ${cgst > 0 ? `<tr><td>CGST @ ${items[0].cgstRate}%</td><td style="text-align:right">₹${cgst.toLocaleString('en-IN', {minimumFractionDigits:2})}</td></tr>` : ''}
    ${sgst > 0 ? `<tr><td>SGST @ ${items[0].sgstRate}%</td><td style="text-align:right">₹${sgst.toLocaleString('en-IN', {minimumFractionDigits:2})}</td></tr>` : ''}
    ${igst > 0 ? `<tr><td>IGST @ ${items[0].igstRate}%</td><td style="text-align:right">₹${igst.toLocaleString('en-IN', {minimumFractionDigits:2})}</td></tr>` : ''}
    <tr class="total-row"><td>TOTAL</td><td style="text-align:right">₹${total.toLocaleString('en-IN', {minimumFractionDigits:2})}</td></tr>
  </table>
</div>

<div style="clear:both; padding-top: 16px;">
  <div class="label">Amount in Words</div>
  <div style="font-style:italic; margin-top:4px;">Rupees ${numberToWords(total)} Only</div>
</div>

<div class="footer">
  <div><strong>Bank Details:</strong> HDFC Bank | A/C: 50200012345678 | IFSC: HDFC0001234</div>
  <div style="margin-top:6px;">This is a computer-generated invoice. No signature required.</div>
  <div>Subject to Pune jurisdiction. E&OE.</div>
</div>
</body>
</html>`;
}

function addDays(dateStr, days) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function numberToWords(n) {
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
                 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
                 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const whole = Math.floor(n);
  if (whole < 20) return ones[whole];
  if (whole < 100) return tens[Math.floor(whole / 10)] + (whole % 10 ? ' ' + ones[whole % 10] : '');
  if (whole < 1000) return ones[Math.floor(whole / 100)] + ' Hundred' + (whole % 100 ? ' ' + numberToWords(whole % 100) : '');
  if (whole < 100000) return numberToWords(Math.floor(whole / 1000)) + ' Thousand' + (whole % 1000 ? ' ' + numberToWords(whole % 1000) : '');
  if (whole < 10000000) return numberToWords(Math.floor(whole / 100000)) + ' Lakh' + (whole % 100000 ? ' ' + numberToWords(whole % 100000) : '');
  return whole.toString();
}

// ── Invoice definitions ──────────────────────────────────────────────────────
const invoices = [
  // 1. CLEAN — TechSupplies
  {
    filename: 'INV-2024-001_TechSupplies.html',
    data: {
      invoiceNumber: 'INV-2024-001', date: '2024-11-05',
      vendor: { name: 'TechSupplies Pvt Ltd', address: 'Plot 18, Andheri East, Mumbai 400069', email: 'billing@techsupplies.in', phone: '+91 22 4567 8901' },
      gstin: '27AABCT1332L1ZX', address: 'Maharashtra',
      items: [{ desc: 'Laptop — Dell Inspiron 15 3000', hsn: '8471', qty: 2, rate: 25000, cgstRate: 9, sgstRate: 9 }],
    }
  },
  // 2. CLEAN — OfficeMart
  {
    filename: 'INV-2024-002_OfficeMart.html',
    data: {
      invoiceNumber: 'INV-2024-002', date: '2024-11-08',
      vendor: { name: 'OfficeMart Solutions', address: 'Koramangala, Bengaluru 560034', email: 'billing@officemart.co.in', phone: '+91 80 2345 6789' },
      gstin: '29AABCO2345M1ZY', address: 'Karnataka',
      items: [{ desc: 'A4 Paper (Box of 10 Reams)', hsn: '4802', qty: 4, rate: 1750, cgstRate: 6, sgstRate: 6 },
              { desc: 'Ball Pens (Pack of 50)', hsn: '9608', qty: 3, rate: 350, cgstRate: 6, sgstRate: 6 }],
    }
  },
  // 3. ANOMALY — DUPLICATE of INV-2024-001
  {
    filename: 'INV-2024-001_TechSupplies_DUPLICATE.html',
    data: {
      invoiceNumber: 'INV-2024-001', date: '2024-11-05',
      vendor: { name: 'TechSupplies Pvt Ltd', address: 'Plot 18, Andheri East, Mumbai 400069', email: 'billing@techsupplies.in', phone: '+91 22 4567 8901' },
      gstin: '27AABCT1332L1ZX', address: 'Maharashtra',
      items: [{ desc: 'Laptop — Dell Inspiron 15 3000', hsn: '8471', qty: 2, rate: 25000, cgstRate: 9, sgstRate: 9 }],
      notes: 'DEMO ANOMALY: This is a duplicate of INV-2024-001',
    }
  },
  // 4. ANOMALY — Invalid GSTIN
  {
    filename: 'INV-2024-004_GlobalTrade_InvalidGSTIN.html',
    data: {
      invoiceNumber: 'INV-2024-004', date: '2024-11-10',
      vendor: { name: 'GlobalTrade Imports', address: 'Nehru Place, New Delhi 110019', email: 'invoices@globaltrade.net', phone: '+91 11 4567 1234' },
      gstin: 'INVALID-GSTIN-999', address: 'Delhi',
      items: [{ desc: 'Industrial Equipment Parts', hsn: '8431', qty: 5, rate: 8000, igstRate: 18 }],
      notes: 'DEMO ANOMALY: GSTIN format is invalid (not 15-char standard format)',
    }
  },
  // 5. ANOMALY — Vendor not in master
  {
    filename: 'INV-2024-005_SkyNet_UnknownVendor.html',
    data: {
      invoiceNumber: 'INV-2024-005', date: '2024-11-14',
      vendor: { name: 'SkyNet Vendors Pvt Ltd', address: 'Gurgaon Sector 44, Haryana 122003', email: 'billing@skynetvendors.biz', phone: '+91 98765 43210' },
      gstin: '06AABCS7890Q1ZB', address: 'Haryana',
      items: [{ desc: 'Marketing Collateral Design Services', hsn: '998399', qty: 1, rate: 45000, cgstRate: 9, sgstRate: 9 }],
      notes: 'DEMO ANOMALY: Vendor SkyNet Vendors Pvt Ltd is NOT in the approved vendor master',
    }
  },
  // 6. ANOMALY — Amount mismatch (₹7200 invoice vs ₹5900 in ledger)
  {
    filename: 'INV-2024-006_OfficeMart_AmountMismatch.html',
    data: {
      invoiceNumber: 'INV-2024-006', date: '2024-11-22',
      vendor: { name: 'OfficeMart Solutions', address: 'Koramangala, Bengaluru 560034', email: 'billing@officemart.co.in', phone: '+91 80 2345 6789' },
      gstin: '29AABCO2345M1ZY', address: 'Karnataka',
      items: [{ desc: 'Printer Ink Cartridges (Set of 4)', hsn: '8443', qty: 3, rate: 2033, cgstRate: 6, sgstRate: 6 }],
      notes: 'DEMO ANOMALY: Ledger shows ₹5,900 but this invoice total is ₹6,461 — amount mismatch',
    }
  },
  // 7. ANOMALY — Missing ledger entry
  {
    filename: 'INV-2024-007_PrintPro_MissingLedger.html',
    data: {
      invoiceNumber: 'INV-2024-015', date: '2024-12-20',
      vendor: { name: 'PrintPro Technologies', address: 'Udyog Vihar, Gurugram 122016', email: 'ar@printpro.in', phone: '+91 124 456 7890' },
      gstin: '06AABCP3456N1ZZ', address: 'Haryana',
      items: [{ desc: 'Exhibition Banners (6ft x 4ft)', hsn: '4911', qty: 10, rate: 3200, cgstRate: 6, sgstRate: 6 }],
      notes: 'DEMO ANOMALY: No matching entry in purchase ledger — unsupported/unbooked transaction',
    }
  },
  // 8. CLEAN — CloudNet
  {
    filename: 'INV-2024-009_CloudNet.html',
    data: {
      invoiceNumber: 'INV-2024-009', date: '2024-12-01',
      vendor: { name: 'CloudNet Services', address: 'Sector 62, Noida 201309', email: 'billing@cloudnet.io', phone: '+91 120 789 4560' },
      gstin: '07AABCC4567O1ZA', address: 'Uttar Pradesh',
      items: [{ desc: 'Microsoft 365 Business Premium (20 seats × 6 months)', hsn: '997331', qty: 20, rate: 2360, igstRate: 18 }],
    }
  },
  // 9. CLEAN — TechSupplies (different invoice)
  {
    filename: 'INV-2024-010_TechSupplies_Server.html',
    data: {
      invoiceNumber: 'INV-2024-010', date: '2024-12-05',
      vendor: { name: 'TechSupplies Pvt Ltd', address: 'Plot 18, Andheri East, Mumbai 400069', email: 'billing@techsupplies.in', phone: '+91 22 4567 8901' },
      gstin: '27AABCT1332L1ZX', address: 'Maharashtra',
      items: [{ desc: 'HP ProLiant DL380 Gen10 Server', hsn: '8471', qty: 1, rate: 100000, cgstRate: 9, sgstRate: 9 }],
    }
  },
  // 10. ANOMALY — Unusual activity (very high amount for Sharma Logistics)
  {
    filename: 'INV-2024-017_Sharma_UnusualAmount.html',
    data: {
      invoiceNumber: 'INV-2024-017', date: '2024-12-25',
      vendor: { name: 'Sharma Logistics', address: 'Nr. Vapi GIDC, Gujarat 396195', email: 'accounts@sharmalogistics.in', phone: '+91 260 245 7800' },
      gstin: '24AABCS5678P1ZB', address: 'Gujarat',
      items: [{ desc: 'Freight Charges — Special Consignment (Inter-state)', hsn: '996512', qty: 1, rate: 185000, cgstRate: 9, sgstRate: 9 }],
      notes: 'DEMO ANOMALY: Amount is 10x higher than this vendor\'s historical average — unusual activity',
    }
  },
  // 11. CLEAN — PrintPro
  {
    filename: 'INV-2024-003_PrintPro.html',
    data: {
      invoiceNumber: 'INV-2024-003', date: '2024-11-12',
      vendor: { name: 'PrintPro Technologies', address: 'Udyog Vihar, Gurugram 122016', email: 'ar@printpro.in', phone: '+91 124 456 7890' },
      gstin: '06AABCP3456N1ZZ', address: 'Haryana',
      items: [{ desc: 'Tri-fold Company Brochures (1000 pcs)', hsn: '4911', qty: 1000, rate: 20, cgstRate: 6, sgstRate: 6 }],
    }
  },
  // 12. CLEAN — Sharma Logistics
  {
    filename: 'INV-2024-007_Sharma.html',
    data: {
      invoiceNumber: 'INV-2024-007', date: '2024-11-25',
      vendor: { name: 'Sharma Logistics', address: 'Nr. Vapi GIDC, Gujarat 396195', email: 'accounts@sharmalogistics.in', phone: '+91 260 245 7800' },
      gstin: '24AABCS5678P1ZB', address: 'Gujarat',
      items: [{ desc: 'Freight Charges Nov — Pune to Ahmedabad', hsn: '996512', qty: 1, rate: 16000, cgstRate: 9, sgstRate: 9 }],
    }
  },
  // 13. CLEAN — CloudNet Services (Q4 hosting)
  {
    filename: 'INV-2024-004_CloudNet.html',
    data: {
      invoiceNumber: 'INV-2024-004', date: '2024-11-15',
      vendor: { name: 'CloudNet Services', address: 'Sector 62, Noida 201309', email: 'billing@cloudnet.io', phone: '+91 120 789 4560' },
      gstin: '07AABCC4567O1ZA', address: 'Uttar Pradesh',
      items: [{ desc: 'AWS Cloud Hosting Q4 (Dedicated VPC)', hsn: '997331', qty: 1, rate: 80000, igstRate: 18 }],
    }
  },
  // 14. CLEAN — OfficeMart chairs
  {
    filename: 'INV-2024-012_OfficeMart_Chairs.html',
    data: {
      invoiceNumber: 'INV-2024-012', date: '2024-12-10',
      vendor: { name: 'OfficeMart Solutions', address: 'Koramangala, Bengaluru 560034', email: 'billing@officemart.co.in', phone: '+91 80 2345 6789' },
      gstin: '29AABCO2345M1ZY', address: 'Karnataka',
      items: [{ desc: 'Ergonomic Office Chair', hsn: '9401', qty: 4, rate: 3000, cgstRate: 6, sgstRate: 6 }],
    }
  },
  // 15. CLEAN — PrintPro annual report
  {
    filename: 'INV-2024-013_PrintPro_AnnualReport.html',
    data: {
      invoiceNumber: 'INV-2024-013', date: '2024-12-15',
      vendor: { name: 'PrintPro Technologies', address: 'Udyog Vihar, Gurugram 122016', email: 'ar@printpro.in', phone: '+91 124 456 7890' },
      gstin: '06AABCP3456N1ZZ', address: 'Haryana',
      items: [{ desc: 'Annual Report Printing (500 copies, 48 pages)', hsn: '4911', qty: 500, rate: 60, cgstRate: 6, sgstRate: 6 }],
    }
  },
  // 16. CLEAN — Sharma courier
  {
    filename: 'INV-2024-018_Sharma_Courier.html',
    data: {
      invoiceNumber: 'INV-2024-018', date: '2024-12-28',
      vendor: { name: 'Sharma Logistics', address: 'Nr. Vapi GIDC, Gujarat 396195', email: 'accounts@sharmalogistics.in', phone: '+91 260 245 7800' },
      gstin: '24AABCS5678P1ZB', address: 'Gujarat',
      items: [{ desc: 'Courier Services Dec — Document Deliveries', hsn: '996812', qty: 1, rate: 11000, cgstRate: 9, sgstRate: 9 }],
    }
  },
  // 17. CLEAN — TechSupplies keyboard
  {
    filename: 'INV-2024-005_TechSupplies_KBD.html',
    data: {
      invoiceNumber: 'INV-2024-005', date: '2024-11-20',
      vendor: { name: 'TechSupplies Pvt Ltd', address: 'Plot 18, Andheri East, Mumbai 400069', email: 'billing@techsupplies.in', phone: '+91 22 4567 8901' },
      gstin: '27AABCT1332L1ZX', address: 'Maharashtra',
      items: [{ desc: 'Wireless Keyboard & Mouse Combo', hsn: '8471', qty: 5, rate: 2500, cgstRate: 9, sgstRate: 9 }],
    }
  },
  // 18. ANOMALY — MISSING LEDGER (second one)
  {
    filename: 'INV-2024-020_GlobalTrade_MissingLedger.html',
    data: {
      invoiceNumber: 'INV-2024-020', date: '2024-12-30',
      vendor: { name: 'GlobalTrade Imports', address: 'Nehru Place, New Delhi 110019', email: 'invoices@globaltrade.net', phone: '+91 11 4567 1234' },
      gstin: '07AABCG1234X1ZM', address: 'Delhi',
      items: [{ desc: 'Raw Material Import — Batch #GM-240', hsn: '2601', qty: 100, rate: 1200, igstRate: 12 }],
      notes: 'DEMO ANOMALY: No ledger entry exists for this invoice',
    }
  },
];

<<<<<<< HEAD
// Generate all HTML files
let generated = 0;
for (const inv of invoices) {
=======
// Append extra LOW-difficulty clean invoices
const extraInvoices = [
  {
    filename: 'INV-2024-021_TechSupplies_Monitor.html',
    data: {
      invoiceNumber: 'INV-2024-021', date: '2024-11-01',
      vendor: { name: 'TechSupplies Pvt Ltd', address: 'Plot 18, Andheri East, Mumbai 400069', email: 'billing@techsupplies.in', phone: '+91 22 4567 8901' },
      gstin: '27AABCT1332L1ZX', address: 'Maharashtra',
      items: [{ desc: 'Dell 24" FHD Monitor P2422H', hsn: '8528', qty: 3, rate: 9500, cgstRate: 9, sgstRate: 9 }],
    }
  },
  {
    filename: 'INV-2024-022_OfficeMart_Furniture.html',
    data: {
      invoiceNumber: 'INV-2024-022', date: '2024-11-03',
      vendor: { name: 'OfficeMart Solutions', address: 'Koramangala, Bengaluru 560034', email: 'billing@officemart.co.in', phone: '+91 80 2345 6789' },
      gstin: '29AABCO2345M1ZY', address: 'Karnataka',
      items: [
        { desc: 'Executive Desk (L-Shaped, Walnut Finish)', hsn: '9403', qty: 2, rate: 12000, cgstRate: 6, sgstRate: 6 },
        { desc: 'Filing Cabinet (3-Drawer, Steel)', hsn: '9403', qty: 3, rate: 4500, cgstRate: 6, sgstRate: 6 },
      ],
    }
  },
  {
    filename: 'INV-2024-023_CloudNet_Security.html',
    data: {
      invoiceNumber: 'INV-2024-023', date: '2024-11-18',
      vendor: { name: 'CloudNet Services', address: 'Sector 62, Noida 201309', email: 'billing@cloudnet.io', phone: '+91 120 789 4560' },
      gstin: '07AABCC4567O1ZA', address: 'Uttar Pradesh',
      items: [{ desc: 'Cybersecurity Suite Annual License (25 endpoints)', hsn: '997331', qty: 1, rate: 42000, igstRate: 18 }],
    }
  },
  {
    filename: 'INV-2024-024_Sharma_Express.html',
    data: {
      invoiceNumber: 'INV-2024-024', date: '2024-11-28',
      vendor: { name: 'Sharma Logistics', address: 'Nr. Vapi GIDC, Gujarat 396195', email: 'accounts@sharmalogistics.in', phone: '+91 260 245 7800' },
      gstin: '24AABCS5678P1ZB', address: 'Gujarat',
      items: [{ desc: 'Express Courier Nov (50 shipments)', hsn: '996812', qty: 50, rate: 180, cgstRate: 9, sgstRate: 9 }],
    }
  },
  {
    filename: 'INV-2024-025_PrintPro_BusinessCards.html',
    data: {
      invoiceNumber: 'INV-2024-025', date: '2024-12-02',
      vendor: { name: 'PrintPro Technologies', address: 'Udyog Vihar, Gurugram 122016', email: 'ar@printpro.in', phone: '+91 124 456 7890' },
      gstin: '06AABCP3456N1ZZ', address: 'Haryana',
      items: [{ desc: 'Business Cards (250 pcs, Matte Lamination)', hsn: '4911', qty: 20, rate: 350, cgstRate: 6, sgstRate: 6 }],
    }
  },
  {
    filename: 'INV-2024-026_TechSupplies_UPS.html',
    data: {
      invoiceNumber: 'INV-2024-026', date: '2024-12-08',
      vendor: { name: 'TechSupplies Pvt Ltd', address: 'Plot 18, Andheri East, Mumbai 400069', email: 'billing@techsupplies.in', phone: '+91 22 4567 8901' },
      gstin: '27AABCT1332L1ZX', address: 'Maharashtra',
      items: [
        { desc: 'APC UPS 1500VA', hsn: '8504', qty: 4, rate: 7200, cgstRate: 9, sgstRate: 9 },
        { desc: 'CAT6 Network Patch Cables (10-pack)', hsn: '8544', qty: 3, rate: 800, cgstRate: 9, sgstRate: 9 },
      ],
    }
  },
  {
    filename: 'INV-2024-027_OfficeMart_Stationery.html',
    data: {
      invoiceNumber: 'INV-2024-027', date: '2024-12-18',
      vendor: { name: 'OfficeMart Solutions', address: 'Koramangala, Bengaluru 560034', email: 'billing@officemart.co.in', phone: '+91 80 2345 6789' },
      gstin: '29AABCO2345M1ZY', address: 'Karnataka',
      items: [
        { desc: 'Sticky Notes (100-pack)', hsn: '4820', qty: 10, rate: 120, cgstRate: 6, sgstRate: 6 },
        { desc: 'Whiteboard Markers (Box of 12)', hsn: '9608', qty: 5, rate: 250, cgstRate: 6, sgstRate: 6 },
        { desc: 'Presentation Folders (50-pack)', hsn: '4820', qty: 2, rate: 900, cgstRate: 6, sgstRate: 6 },
      ],
    }
  },
];

const allInvoices = [...invoices, ...extraInvoices];

let generated = 0;

for (const inv of allInvoices) {
>>>>>>> 4a0536bc33c6777f687d41fe87895a3939457459
  const html = invoiceHtml({ ...inv.data });
  const outPath = path.join(OUTPUT_DIR, inv.filename);
  fs.writeFileSync(outPath, html, 'utf-8');
  console.log(`✅ Generated: ${inv.filename}`);
  generated++;
}

console.log(`\n🎉 Generated ${generated} synthetic invoices in ${OUTPUT_DIR}`);
console.log('📌 Anomalies included:');
console.log('   • INV-2024-001_TechSupplies_DUPLICATE.html — Duplicate of INV-001');
console.log('   • INV-2024-004_GlobalTrade_InvalidGSTIN.html — Invalid GSTIN format');
console.log('   • INV-2024-005_SkyNet_UnknownVendor.html — Vendor not in master');
console.log('   • INV-2024-006_OfficeMart_AmountMismatch.html — Amount mismatch vs ledger');
console.log('   • INV-2024-007_PrintPro_MissingLedger.html — No ledger entry (INV-2024-015)');
console.log('   • INV-2024-017_Sharma_UnusualAmount.html — Unusual high activity');
console.log('   • INV-2024-020_GlobalTrade_MissingLedger.html — No ledger entry');
