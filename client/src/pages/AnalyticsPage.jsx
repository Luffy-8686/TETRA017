import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { getStats, getExceptions, getInvoices } from '../api/client';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell,
  AreaChart, Area,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from 'recharts';

const EX_COLORS = ['#3b82f6','#f59e0b','#10b981','#8b5cf6','#ef4444','#06b6d4','#f472b6'];
const TIER_COLORS = { HIGH:'#ef4444', MEDIUM:'#f59e0b', LOW:'#10b981' };

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background:'#0f172a', border:'1px solid #374151',
      borderRadius:8, padding:'8px 12px', fontSize:12,
    }}>
      {label && <div style={{ color:'#6b7280', marginBottom:4 }}>{label}</div>}
      {payload.map((p,i) => (
        <div key={i} style={{ display:'flex', alignItems:'center', gap:6, color:'#e5e7eb' }}>
          <span style={{ width:8, height:8, borderRadius:'50%', background:p.color, display:'inline-block' }} />
          {p.name}: <strong style={{ color:'#f9fafb' }}>
            {typeof p.value === 'number' && p.value > 999
              ? `₹${p.value.toLocaleString('en-IN')}` : p.value}
          </strong>
        </div>
      ))}
    </div>
  );
}

function ChartCard({ title, subtitle, children, wide }) {
  return (
    <div style={{
      background:'#1f2937', border:'1px solid #374151',
      borderRadius:12, padding:20,
      gridColumn: wide ? 'span 2' : 'span 1',
    }}>
      <div style={{ marginBottom:14 }}>
        <div style={{ fontSize:14, fontWeight:600, color:'#f9fafb' }}>{title}</div>
        {subtitle && <div style={{ fontSize:11, color:'#6b7280', marginTop:2 }}>{subtitle}</div>}
      </div>
      {children}
    </div>
  );
}

function EmptyChart({ message }) {
  return (
    <div style={{
      height:180, display:'flex', flexDirection:'column',
      alignItems:'center', justifyContent:'center', gap:8,
    }}>
      <div style={{ fontSize:28, opacity:0.3 }}>📊</div>
      <div style={{ fontSize:12, color:'#4b5563' }}>{message || 'No data yet'}</div>
      <div style={{ fontSize:11, color:'#374151' }}>Run a session to populate this chart</div>
    </div>
  );
}

export default function AnalyticsPage() {
  const { state } = useApp();
  const navigate  = useNavigate();
  const [stats,      setStats]      = useState(null);
  const [exceptions, setExceptions] = useState([]);
  const [invoices,   setInvoices]   = useState([]);
  const [loading,    setLoading]    = useState(true);

  useEffect(() => {
    if (!state.sessionId) { navigate('/upload'); return; }
    fetchData();
  }, [state.sessionId]);

  const fetchData = async () => {
    try {
      const [s, ex, inv] = await Promise.all([
        getStats(state.sessionId),
        getExceptions(state.sessionId),
        getInvoices(state.sessionId),
      ]);
      setStats(s);
      setExceptions(Array.isArray(ex) ? ex : []);
      setInvoices(Array.isArray(inv) ? inv : []);
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  };

  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'60vh' }}>
      <span style={{ color:'#6b7280', fontSize:14 }}>Loading analytics…</span>
    </div>
  );

  // ── Data ──────────────────────────────────────────────────────────
  const byType = (stats?.by_exception_type || [])
    .sort((a,b) => b.cnt - a.cnt)
    .map(t => ({ name: t.exception_type.replace(/_/g,' '), count: Number(t.cnt) }));

  const byTier = (stats?.by_risk_tier || []).map(t => ({
    name: t.risk_tier, value: Number(t.cnt), color: TIER_COLORS[t.risk_tier] || '#888',
  }));

  // Only invoices that have a real amount > 0
  const amountData = invoices
    .filter(i => i.total_amount > 0)
    .sort((a,b) => (a.invoice_date||'').localeCompare(b.invoice_date||''))
    .map(i => ({
      name: i.invoice_number || i.filename?.slice(0,10) || '?',
      amount: Math.round(i.total_amount),
    }));

  const reviewPie = [
    { name:'Pending',  value: exceptions.filter(e=>(e.status||'PENDING')==='PENDING').length,  color:'#4b5563' },
    { name:'Accepted', value: exceptions.filter(e=>e.status==='ACCEPTED').length,  color:'#10b981' },
    { name:'Rejected', value: exceptions.filter(e=>e.status==='REJECTED').length,  color:'#ef4444' },
  ].filter(d=>d.value>0);

  const buckets = {'0-20':0,'21-40':0,'41-60':0,'61-80':0,'81-100':0};
  exceptions.forEach(ex => {
    const s = ex.risk_score || 0;
    if (s<=20) buckets['0-20']++;
    else if (s<=40) buckets['21-40']++;
    else if (s<=60) buckets['41-60']++;
    else if (s<=80) buckets['61-80']++;
    else buckets['81-100']++;
  });
  const histogram = Object.entries(buckets).map(([r,c]) => ({ range:r, count:c }));
  const histHasData = histogram.some(h=>h.count>0);

  const radarData = [
    { subject:'Duplicate',  count: exceptions.filter(e=>e.exception_type==='DUPLICATE').length },
    { subject:'Amount',     count: exceptions.filter(e=>e.exception_type==='AMOUNT_MISMATCH').length },
    { subject:'GSTIN',      count: exceptions.filter(e=>e.exception_type==='INVALID_GSTIN').length },
    { subject:'Vendor',     count: exceptions.filter(e=>e.exception_type==='VENDOR_NOT_IN_MASTER').length },
    { subject:'Ledger',     count: exceptions.filter(e=>e.exception_type==='MISSING_LEDGER').length },
    { subject:'Date',       count: exceptions.filter(e=>e.exception_type==='DATE_MISMATCH').length },
    { subject:'Unusual',    count: exceptions.filter(e=>e.exception_type==='UNUSUAL_ACTIVITY').length },
  ];

  const topVendors = (stats?.top_vendors_by_exceptions || []).map(v => ({
    name: (v.vendor_name||'Unknown').split(' ').slice(0,2).join(' '),
    exceptions: Number(v.exception_count),
    maxRisk: Number(v.max_risk),
  }));

  const pending  = exceptions.filter(e=>(e.status||'PENDING')==='PENDING').length;
  const accepted = exceptions.filter(e=>e.status==='ACCEPTED').length;
  const rejected = exceptions.filter(e=>e.status==='REJECTED').length;

  return (
    <div style={{ maxWidth:1280, margin:'0 auto', padding:'24px 20px' }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:24 }}>
        <div>
          <h1 style={{ fontSize:20, fontWeight:700, color:'#f9fafb', fontFamily:'Outfit,sans-serif', margin:0 }}>
            Analytics
          </h1>
          <p style={{ fontSize:12, color:'#6b7280', marginTop:4 }}>
            {stats?.total_invoices || 0} invoices · {exceptions.length} exceptions
          </p>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          {[
            {l:'Pending',  v:pending,  c:'#9ca3af'},
            {l:'Accepted', v:accepted, c:'#34d399'},
            {l:'Rejected', v:rejected, c:'#f87171'},
          ].map(b=>(
            <div key={b.l} style={{
              background:'#1f2937', border:'1px solid #374151',
              borderRadius:8, padding:'8px 14px', textAlign:'center',
            }}>
              <div style={{ fontSize:18, fontWeight:700, color:b.c, fontFamily:'Outfit,sans-serif' }}>{b.v}</div>
              <div style={{ fontSize:10, color:'#6b7280' }}>{b.l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Charts grid */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>

        {/* 1. Exception Types */}
        <ChartCard title="Exceptions by Type" subtitle="Count per anomaly category">
          {byType.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={byType} margin={{ top:0, right:8, left:-20, bottom:50 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                <XAxis dataKey="name" tick={{ fill:'#6b7280', fontSize:9 }} angle={-35} textAnchor="end" interval={0} />
                <YAxis tick={{ fill:'#6b7280', fontSize:10 }} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="count" name="Exceptions" radius={[4,4,0,0]}>
                  {byType.map((_,i)=><Cell key={i} fill={EX_COLORS[i%EX_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyChart message="No exceptions detected yet" />}
        </ChartCard>

        {/* 2. Risk Tier Donut */}
        <ChartCard title="Risk Tier Distribution" subtitle="HIGH / MEDIUM / LOW breakdown">
          {byTier.length > 0 ? (
            <div style={{ display:'flex', alignItems:'center', gap:16 }}>
              <ResponsiveContainer width="55%" height={190}>
                <PieChart>
                  <Pie data={byTier} cx="50%" cy="50%" innerRadius={50} outerRadius={75}
                    dataKey="value" stroke="none" paddingAngle={3}>
                    {byTier.map((e,i)=><Cell key={i} fill={e.color} />)}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ flex:1 }}>
                {byTier.map(d=>(
                  <div key={d.name} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                      <span style={{ width:8, height:8, borderRadius:'50%', background:d.color, display:'inline-block' }} />
                      <span style={{ fontSize:12, color:'#d1d5db' }}>{d.name}</span>
                    </div>
                    <span style={{ fontSize:13, fontWeight:700, color:'#f9fafb' }}>{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : <EmptyChart message="No risk data yet" />}
        </ChartCard>

        {/* 3. Invoice Amount Timeline — only shown if data exists */}
        {amountData.length > 0 ? (
          <ChartCard title="Invoice Amount Timeline" subtitle="Total amount per invoice (by date)" wide>
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={amountData} margin={{ top:5, right:16, left:0, bottom:5 }}>
                <defs>
                  <linearGradient id="amtGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                <XAxis dataKey="name" tick={{ fill:'#6b7280', fontSize:9 }} />
                <YAxis tick={{ fill:'#6b7280', fontSize:10 }} tickFormatter={v=>`₹${(v/1000).toFixed(0)}K`} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="amount" name="Amount (₹)"
                  stroke="#3b82f6" fill="url(#amtGrad)" strokeWidth={2}
                  dot={{ r:3, fill:'#3b82f6' }} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        ) : null /* hide completely if no amount data */}

        {/* 4. Risk Score Histogram */}
        <ChartCard title="Risk Score Distribution" subtitle="Exceptions by score band">
          {histHasData ? (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={histogram} margin={{ top:5, right:8, left:-20, bottom:5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                <XAxis dataKey="range" tick={{ fill:'#6b7280', fontSize:10 }} />
                <YAxis tick={{ fill:'#6b7280', fontSize:10 }} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="count" name="Exceptions" radius={[4,4,0,0]}>
                  {histogram.map((_,i)=>{
                    const colors=['#10b981','#10b981','#f59e0b','#f97316','#ef4444'];
                    return <Cell key={i} fill={colors[i]} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyChart message="No exception scores yet" />}
        </ChartCard>

        {/* 5. Review Status Pie */}
        <ChartCard title="Review Status" subtitle="Accepted vs Rejected vs Pending">
          {reviewPie.length > 0 ? (
            <div style={{ display:'flex', alignItems:'center', gap:16 }}>
              <ResponsiveContainer width="55%" height={170}>
                <PieChart>
                  <Pie data={reviewPie} cx="50%" cy="50%" outerRadius={65}
                    dataKey="value" stroke="none" paddingAngle={2}>
                    {reviewPie.map((e,i)=><Cell key={i} fill={e.color} />)}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ flex:1 }}>
                {[
                  {l:'⏳ Pending',  v:pending,  c:'#9ca3af'},
                  {l:'✓ Accepted', v:accepted, c:'#34d399'},
                  {l:'✕ Rejected', v:rejected, c:'#f87171'},
                ].map(d=>(
                  <div key={d.l} style={{ display:'flex', justifyContent:'space-between', marginBottom:8 }}>
                    <span style={{ fontSize:12, color:d.c }}>{d.l}</span>
                    <span style={{ fontSize:13, fontWeight:700, color:'#f9fafb' }}>{d.v}</span>
                  </div>
                ))}
                <div style={{ fontSize:11, color:'#4b5563', paddingTop:8, borderTop:'1px solid #374151' }}>
                  {exceptions.length > 0
                    ? `${Math.round(((accepted+rejected)/exceptions.length)*100)}% reviewed`
                    : 'No exceptions'}
                </div>
              </div>
            </div>
          ) : <EmptyChart message="No reviews yet" />}
        </ChartCard>

        {/* 6. Radar chart */}
        <ChartCard title="Anomaly Coverage Radar" subtitle="How many of each check type fired">
          {radarData.some(r=>r.count>0) ? (
            <ResponsiveContainer width="100%" height={200}>
              <RadarChart data={radarData} margin={{ top:5, right:20, bottom:5, left:20 }}>
                <PolarGrid stroke="#374151" />
                <PolarAngleAxis dataKey="subject" tick={{ fill:'#6b7280', fontSize:10 }} />
                <PolarRadiusAxis tick={{ fill:'#4b5563', fontSize:8 }} />
                <Radar name="Count" dataKey="count" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.2} />
                <Tooltip content={<ChartTooltip />} />
              </RadarChart>
            </ResponsiveContainer>
          ) : <EmptyChart message="No anomaly data yet" />}
        </ChartCard>

        {/* 7. Top vendors — only if exists */}
        {topVendors.length > 0 && (
          <ChartCard title="Top Vendors by Exceptions" subtitle="Most flagged accounts" wide>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={topVendors} layout="vertical" margin={{ top:0, right:16, left:80, bottom:0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" horizontal={false} />
                <XAxis type="number" tick={{ fill:'#6b7280', fontSize:10 }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fill:'#d1d5db', fontSize:11 }} width={75} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="exceptions" name="Exceptions" fill="#f59e0b" radius={[0,4,4,0]} />
                <Bar dataKey="maxRisk" name="Max Risk Score" fill="#ef4444" radius={[0,4,4,0]} />
                <Legend iconType="circle" wrapperStyle={{ color:'#6b7280', fontSize:11 }} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>
    </div>
  );
}
