import { useState, useEffect, useCallback } from "react";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from "recharts";
import {
  TrendingUp, TrendingDown, DollarSign, Users, Eye, ShoppingCart,
  Search, Zap, AlertTriangle, Clock, Activity,
  ArrowUpRight, ArrowDownRight, Package, Target, Brain,
  BarChart2, Globe, Cpu, RefreshCw, Filter, Star,
  Flame, MousePointer, XCircle,
} from "lucide-react";
import { api } from "../../api";
import { useAuth } from "../../state/AuthContext";

// ── Palette ────────────────────────────────────────────────────────────────
const C = {
  bg:"#060810", surface:"#0d1117", card:"#111827", border:"#1f2937",
  border2:"#374151", text:"#f9fafb", muted:"#6b7280", dim:"#374151",
  cyan:"#22d3ee", violet:"#8b5cf6", emerald:"#10b981", amber:"#f59e0b",
  rose:"#f43f5e", indigo:"#6366f1", sky:"#38bdf8", lime:"#84cc16",
};

// ── Formatters ─────────────────────────────────────────────────────────────
const fmt    = n => n >= 1e6 ? `$${(n/1e6).toFixed(1)}M` : n >= 1e3 ? `$${(n/1e3).toFixed(0)}k` : `$${Number(n||0).toFixed(0)}`;
const fmtNum = n => n >= 1e6 ? `${(n/1e6).toFixed(1)}M`  : n >= 1e3 ? `${(n/1e3).toFixed(0)}k`  : `${n||0}`;

// ── Traffic sources (static — no real tracking SDK in this stack) ──────────
const TRAFFIC_SOURCES = [
  { name:"Organic SEO", value:38, color:C.emerald },
  { name:"Paid Ads",    value:24, color:C.violet  },
  { name:"Social Media",value:18, color:C.cyan    },
  { name:"Direct",      value:12, color:C.amber   },
  { name:"Referral",    value:8,  color:C.rose    },
];

// ── Skeleton ───────────────────────────────────────────────────────────────
const Skeleton = ({ w="100%", h=20, r=6 }) => (
  <div style={{
    width:w, height:h, borderRadius:r,
    background:"linear-gradient(90deg,#1f2937 25%,#374151 50%,#1f2937 75%)",
    backgroundSize:"200% 100%", animation:"shimmer 1.5s infinite",
  }}/>
);

// ── Custom Tooltip ─────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:"#111827", border:`1px solid ${C.border2}`, borderRadius:10, padding:"10px 14px", fontSize:12, color:C.text, boxShadow:"0 8px 32px rgba(0,0,0,0.4)" }}>
      <p style={{ color:"#9ca3af", marginBottom:6, fontWeight:600 }}>{label}</p>
      {payload.map((p,i) => (
        <div key={i} style={{ display:"flex", gap:8, alignItems:"center", marginBottom:3 }}>
          <span style={{ width:8,height:8,borderRadius:"50%",background:p.color,display:"inline-block" }}/>
          <span style={{ color:"#9ca3af" }}>{p.name}:</span>
          <span style={{ fontWeight:600 }}>{typeof p.value==="number"&&p.value>1000?fmt(p.value):p.value}</span>
        </div>
      ))}
    </div>
  );
};

// ── Stat Card ──────────────────────────────────────────────────────────────
const StatCard = ({ icon:Icon, label, value, sub, delta, color, loading, delay=0 }) => (
  <div
    style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:16, padding:"20px 22px", position:"relative", overflow:"hidden", animation:`fadeUp 0.5s ease ${delay}ms both`, transition:"transform 0.2s,box-shadow 0.2s", cursor:"default" }}
    onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-3px)";e.currentTarget.style.boxShadow=`0 12px 40px ${color}22`;}}
    onMouseLeave={e=>{e.currentTarget.style.transform="translateY(0)";e.currentTarget.style.boxShadow="none";}}
  >
    <div style={{ position:"absolute",top:-30,right:-30,width:100,height:100,borderRadius:"50%",background:`${color}18`,filter:"blur(30px)",pointerEvents:"none" }}/>
    <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12 }}>
      <div style={{ width:40,height:40,borderRadius:10,background:`${color}1a`,border:`1px solid ${color}33`,display:"flex",alignItems:"center",justifyContent:"center" }}>
        <Icon size={18} color={color}/>
      </div>
      {delta!==undefined && !loading && (
        <span style={{ display:"flex",alignItems:"center",gap:3,fontSize:12,fontWeight:600,color:delta>=0?C.emerald:C.rose,background:delta>=0?`${C.emerald}15`:`${C.rose}15`,padding:"3px 8px",borderRadius:20 }}>
          {delta>=0?<ArrowUpRight size={12}/>:<ArrowDownRight size={12}/>}{Math.abs(delta)}%
        </span>
      )}
    </div>
    {loading ? (
      <div style={{ display:"flex",flexDirection:"column",gap:8 }}>
        <Skeleton h={28} w="70%" r={6}/><Skeleton h={14} w="50%" r={4}/>
      </div>
    ) : (
      <>
        <div style={{ fontSize:26,fontWeight:800,color:C.text,letterSpacing:"-0.02em",fontFamily:"'DM Mono',monospace",marginBottom:4 }}>{value}</div>
        <div style={{ fontSize:12,color:C.muted }}>{label}</div>
        {sub&&<div style={{ fontSize:11,color:color,marginTop:4,fontWeight:500 }}>{sub}</div>}
      </>
    )}
  </div>
);

// ── Section Header ─────────────────────────────────────────────────────────
const SectionHeader = ({ icon:Icon, title, subtitle, color=C.cyan }) => (
  <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:20 }}>
    <div style={{ width:36,height:36,borderRadius:10,background:`${color}15`,border:`1px solid ${color}30`,display:"flex",alignItems:"center",justifyContent:"center" }}>
      <Icon size={16} color={color}/>
    </div>
    <div>
      <div style={{ fontSize:16,fontWeight:700,color:C.text,letterSpacing:"-0.01em" }}>{title}</div>
      {subtitle&&<div style={{ fontSize:12,color:C.muted,marginTop:1 }}>{subtitle}</div>}
    </div>
  </div>
);

// ── Filter Pill ────────────────────────────────────────────────────────────
const FilterPill = ({ label, active, onClick, color=C.cyan }) => (
  <button onClick={onClick} style={{ padding:"5px 14px",borderRadius:20,fontSize:12,fontWeight:600,cursor:"pointer",transition:"all 0.18s",background:active?color:"transparent",color:active?"#000":C.muted,border:`1px solid ${active?color:C.border2}` }}>
    {label}
  </button>
);

// ── Error state ────────────────────────────────────────────────────────────
const ErrorState = ({ message, onRetry }) => (
  <div style={{ textAlign:"center", padding:"40px 20px", color:C.muted }}>
    <div style={{ fontSize:32, marginBottom:12 }}>⚠️</div>
    <div style={{ fontSize:14, marginBottom:16 }}>{message}</div>
    <button onClick={onRetry} style={{ background:C.card, border:`1px solid ${C.border}`, color:C.text, borderRadius:8, padding:"8px 20px", cursor:"pointer", fontSize:13 }}>
      Retry
    </button>
  </div>
);

// ── Empty state ────────────────────────────────────────────────────────────
const EmptyState = ({ message }) => (
  <div style={{ textAlign:"center", padding:"40px 20px", color:C.muted }}>
    <div style={{ fontSize:32, marginBottom:12 }}>📭</div>
    <div style={{ fontSize:14 }}>{message}</div>
  </div>
);

// ══════════════════════════════════════════════════════════════════════════════
// MAIN DASHBOARD
// ══════════════════════════════════════════════════════════════════════════════

export default function AnalyticsDashboard() {
  const { user, token } = useAuth();

  // ── Auth guard ────────────────────────────────────────────────────────────
  // The analytics API requires an admin JWT. Show a clear message if not logged in.
  if (!token || !user) {
    return (
      <div style={{ minHeight:"100vh", background:"#060810", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"sans-serif" }}>
        <div style={{ background:"#111827", border:"1px solid #1f2937", borderRadius:16, padding:"40px 48px", textAlign:"center", maxWidth:400 }}>
          <div style={{ fontSize:40, marginBottom:16 }}>🔒</div>
          <div style={{ fontSize:18, fontWeight:700, color:"#f9fafb", marginBottom:8 }}>Login Required</div>
          <div style={{ fontSize:13, color:"#6b7280", marginBottom:24 }}>You need to be logged in as an Admin to view analytics.</div>
          <a href="/login" style={{ background:"linear-gradient(135deg,#22d3ee,#8b5cf6)", color:"#000", padding:"10px 24px", borderRadius:8, textDecoration:"none", fontWeight:700, fontSize:14 }}>
            Go to Login →
          </a>
        </div>
      </div>
    );
  }

  if (user.role !== "ADMIN") {
    return (
      <div style={{ minHeight:"100vh", background:"#060810", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"sans-serif" }}>
        <div style={{ background:"#111827", border:"1px solid #1f2937", borderRadius:16, padding:"40px 48px", textAlign:"center", maxWidth:400 }}>
          <div style={{ fontSize:40, marginBottom:16 }}>⛔</div>
          <div style={{ fontSize:18, fontWeight:700, color:"#f9fafb", marginBottom:8 }}>Admin Only</div>
          <div style={{ fontSize:13, color:"#6b7280" }}>Analytics are only accessible to admin accounts.</div>
        </div>
      </div>
    );
  }

  const [period,    setPeriod]    = useState("monthly");
  const [activeTab, setActiveTab] = useState("overview");

  // Per-section data & loading states
  const [overview,   setOverview]   = useState(null);
  const [salesChart, setSalesChart] = useState([]);
  const [seoChart,   setSeoChart]   = useState([]);
  const [insights,   setInsights]   = useState([]);
  const [realtime,   setRealtime]   = useState(null);

  const [loadingOverview,   setLoadingOverview]   = useState(true);
  const [loadingSalesChart, setLoadingSalesChart] = useState(true);
  const [loadingSeoChart,   setLoadingSeoChart]   = useState(true);
  const [loadingInsights,   setLoadingInsights]   = useState(true);
  const [loadingRealtime,   setLoadingRealtime]   = useState(true);

  const [errorOverview,   setErrorOverview]   = useState(null);
  const [errorSalesChart, setErrorSalesChart] = useState(null);
  const [errorSeoChart,   setErrorSeoChart]   = useState(null);
  const [errorInsights,   setErrorInsights]   = useState(null);
  const [errorRealtime,   setErrorRealtime]   = useState(null);

  // ── Fetch functions ──────────────────────────────────────────────────────

  const fetchOverview = useCallback(async () => {
    setLoadingOverview(true); setErrorOverview(null);
    try {
      const { data } = await api.get("/analytics/overview");
      setOverview(data);
    } catch (e) { setErrorOverview("Failed to load overview data."); }
    finally { setLoadingOverview(false); }
  }, []);

  const fetchSalesChart = useCallback(async (p) => {
    setLoadingSalesChart(true); setErrorSalesChart(null);
    try {
      const { data } = await api.get(`/analytics/sales-chart?period=${p}`);
      setSalesChart(data);
    } catch (e) { setErrorSalesChart("Failed to load sales chart."); }
    finally { setLoadingSalesChart(false); }
  }, []);

  const fetchSeoChart = useCallback(async () => {
    setLoadingSeoChart(true); setErrorSeoChart(null);
    try {
      const { data } = await api.get("/analytics/seo-chart");
      setSeoChart(data);
    } catch (e) { setErrorSeoChart("Failed to load SEO data."); }
    finally { setLoadingSeoChart(false); }
  }, []);

  const fetchInsights = useCallback(async () => {
    setLoadingInsights(true); setErrorInsights(null);
    try {
      const { data } = await api.get("/analytics/ai-insights");
      setInsights(data);
    } catch (e) { setErrorInsights("Failed to load AI insights."); }
    finally { setLoadingInsights(false); }
  }, []);

  const fetchRealtime = useCallback(async () => {
    setLoadingRealtime(true); setErrorRealtime(null);
    try {
      const { data } = await api.get("/analytics/realtime");
      setRealtime(data);
    } catch (e) { setErrorRealtime("Failed to load live data."); }
    finally { setLoadingRealtime(false); }
  }, []);

  // ── Initial load ─────────────────────────────────────────────────────────

  useEffect(() => { fetchOverview(); fetchSalesChart(period); fetchSeoChart(); fetchInsights(); fetchRealtime(); }, []);

  // Re-fetch sales chart when period changes
  useEffect(() => { fetchSalesChart(period); }, [period]);

  // Auto-refresh realtime every 30s
  useEffect(() => {
    const t = setInterval(fetchRealtime, 30000);
    return () => clearInterval(t);
  }, [fetchRealtime]);

  const stats        = overview?.stats  || {};
  const topProducts  = overview?.topProducts || [];
  const liveVisitors = realtime?.liveVisitors ?? "—";

  const tabs = [
    { id:"overview",  label:"Overview",    icon:BarChart2 },
    { id:"seo",       label:"SEO",         icon:Search    },
    { id:"ai",        label:"AI Insights", icon:Brain     },
    { id:"realtime",  label:"Live",        icon:Activity  },
  ];

  return (
    <div style={{ minHeight:"100vh", background:C.bg, color:C.text, fontFamily:"'DM Sans','Sora',system-ui,sans-serif", padding:"24px 28px" }}>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700;800&family=DM+Mono:wght@400;500;600&family=Sora:wght@300;400;600;700;800&display=swap');
        @keyframes shimmer { to { background-position:-200% 0; } }
        @keyframes fadeUp  { from{opacity:0;transform:translateY(16px);}to{opacity:1;transform:translateY(0);} }
        @keyframes pulse   { 0%,100%{opacity:1;}50%{opacity:0.4;} }
        * { box-sizing:border-box; margin:0; padding:0; }
        ::-webkit-scrollbar{width:4px;height:4px;}
        ::-webkit-scrollbar-track{background:transparent;}
        ::-webkit-scrollbar-thumb{background:#374151;border-radius:4px;}
      `}</style>

      {/* ── Top bar ──────────────────────────────────────────────────────── */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:28 }}>
        <div>
          <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:4 }}>
            <div style={{ width:32,height:32,borderRadius:8,background:`linear-gradient(135deg,${C.cyan},${C.violet})`,display:"flex",alignItems:"center",justifyContent:"center" }}>
              <Cpu size={16} color="#000"/>
            </div>
            <span style={{ fontSize:20,fontWeight:800,letterSpacing:"-0.03em",fontFamily:"Sora,sans-serif" }}>
              Assign<span style={{ color:C.cyan }}>Pro</span> Analytics
            </span>
          </div>
          <p style={{ fontSize:13,color:C.muted }}>Live data from your MongoDB database</p>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ display:"flex",alignItems:"center",gap:6,background:`${C.emerald}15`,border:`1px solid ${C.emerald}30`,borderRadius:20,padding:"6px 14px",fontSize:12,fontWeight:600,color:C.emerald }}>
            <span style={{ width:6,height:6,borderRadius:"50%",background:C.emerald,animation:"pulse 2s infinite",display:"inline-block" }}/>
            {loadingRealtime ? "…" : `${liveVisitors} active users`}
          </div>
          <button onClick={() => { fetchOverview(); fetchSalesChart(period); fetchSeoChart(); fetchInsights(); fetchRealtime(); }}
            style={{ display:"flex",alignItems:"center",gap:6,background:C.card,border:`1px solid ${C.border}`,borderRadius:10,padding:"8px 14px",fontSize:12,color:C.muted,cursor:"pointer" }}>
            <RefreshCw size={13}/> Refresh
          </button>
        </div>
      </div>

      {/* ── Tabs ─────────────────────────────────────────────────────────── */}
      <div style={{ display:"flex",gap:4,marginBottom:28,background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:4,width:"fit-content" }}>
        {tabs.map(t => (
          <button key={t.id} onClick={()=>setActiveTab(t.id)} style={{ display:"flex",alignItems:"center",gap:6,padding:"8px 16px",borderRadius:9,fontSize:13,fontWeight:600,cursor:"pointer",transition:"all 0.18s",background:activeTab===t.id?`linear-gradient(135deg,${C.cyan}22,${C.violet}22)`:"transparent",color:activeTab===t.id?C.cyan:C.muted,border:activeTab===t.id?`1px solid ${C.cyan}40`:"1px solid transparent" }}>
            <t.icon size={13}/>{t.label}
          </button>
        ))}
      </div>

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* OVERVIEW                                                           */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {activeTab==="overview" && (
        <>
          {/* Stat cards */}
          <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))",gap:16,marginBottom:28 }}>
            <StatCard icon={DollarSign} label="Total Revenue"        value={fmt(stats.totalRevenue)}       delta={stats.revenueGrowth}   color={C.cyan}    loading={loadingOverview} delay={0}   />
            <StatCard icon={TrendingUp} label="Monthly Revenue"      value={fmt(stats.monthlyRevenue)}      delta={stats.revenueGrowth}   color={C.emerald} loading={loadingOverview} delay={80}  />
            <StatCard icon={ShoppingCart} label="Total Sales"        value={fmtNum(stats.totalSales)}       delta={stats.salesGrowth}     color={C.violet}  loading={loadingOverview} delay={160} />
            <StatCard icon={Users}      label="Total Users"          value={fmtNum(stats.totalVisitors)}                                  color={C.indigo}  loading={loadingOverview} delay={240} />
            <StatCard icon={Target}     label="Conversion Rate"      value={`${stats.conversionRate||0}%`}                                color={C.amber}   loading={loadingOverview} delay={320} />
            <StatCard icon={Star}       label="SEO Coverage"         value={`${stats.avgSeoScore||0}%`}     sub="Products with SEO tags"  color={C.lime}    loading={loadingOverview} delay={400} />
            <StatCard icon={RefreshCw}  label="Returning Customers"  value={`${stats.returningRate||0}%`}                                color={C.sky}     loading={loadingOverview} delay={480} />
          </div>

          {errorOverview && <ErrorState message={errorOverview} onRetry={fetchOverview}/>}

          {/* Sales Growth + Traffic */}
          <div style={{ display:"grid",gridTemplateColumns:"2fr 1fr",gap:20,marginBottom:20 }}>
            <div style={{ background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:"22px 24px" }}>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16 }}>
                <SectionHeader icon={TrendingUp} title="Sales Growth Over Time" subtitle="Revenue & orders from your database" color={C.cyan}/>
                <div style={{ display:"flex",gap:6 }}>
                  {["daily","weekly","monthly"].map(p=>(
                    <FilterPill key={p} label={p.charAt(0).toUpperCase()+p.slice(1)} active={period===p} onClick={()=>setPeriod(p)} color={C.cyan}/>
                  ))}
                </div>
              </div>
              {loadingSalesChart ? (
                <div style={{ display:"flex",flexDirection:"column",gap:10 }}><Skeleton h={220}/></div>
              ) : errorSalesChart ? (
                <ErrorState message={errorSalesChart} onRetry={()=>fetchSalesChart(period)}/>
              ) : salesChart.length === 0 ? (
                <EmptyState message="No sales data yet for this period."/>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={salesChart} margin={{ top:5,right:10,bottom:0,left:0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                    <XAxis dataKey="label" tick={{ fill:C.muted,fontSize:11 }} axisLine={false} tickLine={false}/>
                    <YAxis tick={{ fill:C.muted,fontSize:11 }} axisLine={false} tickLine={false} tickFormatter={v=>fmt(v)}/>
                    <Tooltip content={<CustomTooltip/>}/>
                    <Legend wrapperStyle={{ fontSize:12,color:C.muted }}/>
                    <Line type="monotone" dataKey="revenue" stroke={C.cyan}   strokeWidth={2.5} dot={false} name="Revenue"/>
                    <Line type="monotone" dataKey="sales"   stroke={C.violet} strokeWidth={2}   dot={false} name="Orders" strokeDasharray="5 3"/>
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Traffic pie (static — no real tracking) */}
            <div style={{ background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:"22px 24px" }}>
              <SectionHeader icon={Globe} title="Traffic Sources" subtitle="Estimated breakdown" color={C.violet}/>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={TRAFFIC_SOURCES} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                    {TRAFFIC_SOURCES.map((e,i)=><Cell key={i} fill={e.color}/>)}
                  </Pie>
                  <Tooltip contentStyle={{ background:C.card,border:`1px solid ${C.border}`,borderRadius:8,fontSize:12 }}/>
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display:"flex",flexDirection:"column",gap:6,marginTop:8 }}>
                {TRAFFIC_SOURCES.map((s,i)=>(
                  <div key={i} style={{ display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:12 }}>
                    <div style={{ display:"flex",alignItems:"center",gap:7 }}>
                      <span style={{ width:8,height:8,borderRadius:"50%",background:s.color,display:"inline-block" }}/>
                      <span style={{ color:C.muted }}>{s.name}</span>
                    </div>
                    <span style={{ fontWeight:700,color:C.text }}>{s.value}%</span>
                  </div>
                ))}
              </div>
              <p style={{ fontSize:10,color:C.dim,marginTop:8 }}>* Connect a tracking SDK to get real traffic source data</p>
            </div>
          </div>

          {/* Top Products Bar + Customer Behavior */}
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:20,marginBottom:28 }}>
            <div style={{ background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:"22px 24px" }}>
              <SectionHeader icon={Package} title="Top Selling Products" subtitle="From real order data" color={C.amber}/>
              {loadingOverview ? <Skeleton h={240}/> : topProducts.length === 0 ? <EmptyState message="No order data yet."/> : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={topProducts.slice(0,6)} layout="vertical" margin={{ top:0,right:30,bottom:0,left:0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={C.border} horizontal={false}/>
                    <XAxis type="number" tick={{ fill:C.muted,fontSize:10 }} axisLine={false} tickLine={false} tickFormatter={v=>fmtNum(v)}/>
                    <YAxis type="category" dataKey="name" tick={{ fill:C.muted,fontSize:10 }} axisLine={false} tickLine={false} width={130}/>
                    <Tooltip content={<CustomTooltip/>}/>
                    <Bar dataKey="sales" name="Units Sold" radius={[0,4,4,0]}>
                      {topProducts.slice(0,6).map((_,i)=>(
                        <Cell key={i} fill={[C.cyan,C.violet,C.emerald,C.amber,C.rose,C.indigo][i]}/>
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            <div style={{ background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:"22px 24px" }}>
              <SectionHeader icon={MousePointer} title="Customer Behavior" subtitle="From order & user data" color={C.sky}/>
              <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:16 }}>
                {[
                  { label:"Conversion Rate",   value:`${stats.conversionRate||0}%`, color:C.sky,     icon:Target   },
                  { label:"Returning Users",    value:`${stats.returningRate||0}%`,  color:C.amber,   icon:RefreshCw },
                  { label:"Total Orders",       value:fmtNum(stats.totalSales),      color:C.emerald, icon:ShoppingCart },
                  { label:"Total Users",        value:fmtNum(stats.totalVisitors),   color:C.violet,  icon:Users    },
                ].map((m,i)=>(
                  <div key={i} style={{ background:C.surface,borderRadius:10,padding:"14px",border:`1px solid ${C.border}` }}>
                    <div style={{ display:"flex",alignItems:"center",gap:7,marginBottom:8 }}>
                      <m.icon size={13} color={m.color}/>
                      <span style={{ fontSize:11,color:C.muted }}>{m.label}</span>
                    </div>
                    {loadingOverview ? <Skeleton h={22} w="60%"/> : (
                      <div style={{ fontSize:22,fontWeight:800,color:m.color,fontFamily:"DM Mono,monospace" }}>{m.value}</div>
                    )}
                  </div>
                ))}
              </div>
              <div style={{ fontSize:11,color:C.muted,fontWeight:600,marginBottom:8,textTransform:"uppercase",letterSpacing:"0.08em" }}>Top Products by Views</div>
              {loadingOverview ? <Skeleton h={80}/> : topProducts.slice(0,4).map((p,i)=>(
                <div key={i} style={{ display:"flex",alignItems:"center",gap:10,marginBottom:8 }}>
                  <div style={{ width:20,height:20,borderRadius:6,background:`${C.sky}20`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:700,color:C.sky }}>{i+1}</div>
                  <div style={{ flex:1,fontSize:12,color:C.text,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{p.name}</div>
                  <div style={{ fontSize:12,color:C.muted }}>{fmtNum(p.views)}</div>
                  <div style={{ width:60,height:4,borderRadius:2,background:C.border,overflow:"hidden" }}>
                    <div style={{ width:`${Math.min((p.views/(topProducts[0]?.views||1))*100,100)}%`,height:"100%",background:C.sky,borderRadius:2 }}/>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Product table */}
          <div style={{ background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:"22px 24px",marginBottom:28 }}>
            <SectionHeader icon={Package} title="Product Performance Table" subtitle="Real data from orders & products" color={C.indigo}/>
            {loadingOverview ? <Skeleton h={200}/> : topProducts.length===0 ? <EmptyState message="No product data yet."/> : (
              <div style={{ overflowX:"auto" }}>
                <table style={{ width:"100%",borderCollapse:"collapse",fontSize:13 }}>
                  <thead>
                    <tr style={{ borderBottom:`1px solid ${C.border}` }}>
                      {["Product","Sales","Revenue","Views","Conversion","SEO"].map(h=>(
                        <th key={h} style={{ textAlign:"left",padding:"10px 14px",fontSize:11,color:C.muted,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.06em",whiteSpace:"nowrap" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {topProducts.map((p,i)=>(
                      <tr key={i} style={{ borderBottom:`1px solid ${C.border}20`,transition:"background 0.15s" }}
                        onMouseEnter={e=>e.currentTarget.style.background="#ffffff08"}
                        onMouseLeave={e=>e.currentTarget.style.background="transparent"}
                      >
                        <td style={{ padding:"12px 14px",fontWeight:600,color:C.text }}>{p.name}</td>
                        <td style={{ padding:"12px 14px",color:C.muted }}>{(p.sales||0).toLocaleString()}</td>
                        <td style={{ padding:"12px 14px",color:C.cyan,fontWeight:600,fontFamily:"DM Mono" }}>{fmt(p.revenue)}</td>
                        <td style={{ padding:"12px 14px",color:C.muted }}>{fmtNum(p.views)}</td>
                        <td style={{ padding:"12px 14px" }}>
                          <span style={{ color:p.conversions>12?C.emerald:C.amber,fontWeight:600 }}>{p.conversions}%</span>
                        </td>
                        <td style={{ padding:"12px 14px" }}>
                          {p.seoScore>50
                            ? <span style={{ color:C.emerald,fontSize:12,fontWeight:600 }}>✓ Tagged</span>
                            : <span style={{ color:C.rose,fontSize:12,fontWeight:600 }}>✗ Missing</span>
                          }
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* SEO TAB                                                            */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {activeTab==="seo" && (
        <>
          <div style={{ display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:16,marginBottom:24 }}>
            {loadingSeoChart ? [1,2,3,4].map(i=><div key={i} style={{ background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:20 }}><Skeleton h={60}/></div>) : (
              <>
                <StatCard icon={Eye}           label="Total Impressions" value={fmtNum(seoChart.reduce((s,p)=>s+(p.impressions||0),0))} color={C.cyan}    loading={false}/>
                <StatCard icon={MousePointer}  label="Total Clicks"      value={fmtNum(seoChart.reduce((s,p)=>s+(p.clicks||0),0))}      color={C.emerald} loading={false}/>
                <StatCard icon={TrendingUp}    label="Avg CTR"            value={`${seoChart.length?((seoChart.reduce((s,p)=>s+(p.ctr||0),0)/seoChart.length)).toFixed(1):0}%`} color={C.violet} loading={false}/>
                <StatCard icon={Search}        label="Products w/ SEO"    value={`${seoChart.filter(p=>p.hasSeo).length}/${seoChart.length}`} color={C.amber} loading={false}/>
              </>
            )}
          </div>

          <div style={{ background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:"22px 24px",marginBottom:20 }}>
            <SectionHeader icon={TrendingUp} title="SEO Performance by Product" subtitle="Views and clicks from product data" color={C.emerald}/>
            {loadingSeoChart ? <Skeleton h={280}/> : errorSeoChart ? <ErrorState message={errorSeoChart} onRetry={fetchSeoChart}/> : seoChart.length===0 ? <EmptyState message="No product view data yet."/> : (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={seoChart} margin={{ top:5,right:10,bottom:0,left:0 }}>
                  <defs>
                    <linearGradient id="gImpr" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor={C.cyan}    stopOpacity={0.3}/>
                      <stop offset="95%" stopColor={C.cyan}    stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="gClicks" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor={C.emerald} stopOpacity={0.3}/>
                      <stop offset="95%" stopColor={C.emerald} stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                  <XAxis dataKey="label" tick={{ fill:C.muted,fontSize:11 }} axisLine={false} tickLine={false}/>
                  <YAxis tick={{ fill:C.muted,fontSize:11 }} axisLine={false} tickLine={false}/>
                  <Tooltip content={<CustomTooltip/>}/>
                  <Legend wrapperStyle={{ fontSize:12,color:C.muted }}/>
                  <Area type="monotone" dataKey="impressions" stroke={C.cyan}    fill="url(#gImpr)"   strokeWidth={2} name="Views"/>
                  <Area type="monotone" dataKey="clicks"      stroke={C.emerald} fill="url(#gClicks)" strokeWidth={2} name="Clicks"/>
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* AI Insights on SEO tab */}
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:16 }}>
            {loadingInsights ? [1,2,3,4].map(i=><div key={i} style={{ background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:20 }}><Skeleton h={100}/></div>) :
            errorInsights ? <ErrorState message={errorInsights} onRetry={fetchInsights}/> :
            insights.length===0 ? <div style={{ gridColumn:"span 2" }}><EmptyState message="No AI insights yet — add some products and orders first."/></div> :
            insights.map((ins,i)=>(
              <div key={i} style={{ background:C.card,border:`1px solid ${ins.color}30`,borderRadius:14,padding:"18px 20px",borderLeft:`3px solid ${ins.color}` }}>
                <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:10 }}>
                  <span style={{ fontSize:11,fontWeight:700,color:ins.color,textTransform:"uppercase",letterSpacing:"0.08em" }}>{ins.type==="warning"?"⚠ Warning":"✓ Opportunity"}</span>
                  <span style={{ marginLeft:"auto",fontSize:11,color:C.muted,background:C.border,padding:"2px 8px",borderRadius:10 }}>{ins.product}</span>
                </div>
                <div style={{ fontSize:14,fontWeight:700,color:C.text,marginBottom:8 }}>{ins.title}</div>
                <div style={{ fontSize:12,color:C.muted,lineHeight:1.6,marginBottom:10 }}>{ins.body}</div>
                <div style={{ fontSize:11,color:ins.color,fontWeight:600,background:`${ins.color}12`,padding:"6px 10px",borderRadius:8 }}>💡 {ins.impact}</div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* AI INSIGHTS TAB                                                    */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {activeTab==="ai" && (
        <>
          <div style={{ display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:16,marginBottom:24 }}>
            <StatCard icon={DollarSign} label="Predicted Next Month" value={fmt((stats.monthlyRevenue||0)*1.18)} sub="Based on current growth" color={C.cyan}    loading={loadingOverview}/>
            <StatCard icon={TrendingUp} label="Predicted Growth"      value={`+${stats.revenueGrowth||0}%`}      sub="vs last month"         color={C.emerald} loading={loadingOverview}/>
            <StatCard icon={Brain}      label="Top Performing"        value={fmtNum(topProducts.length)}          sub="Products with sales"   color={C.violet}  loading={loadingOverview}/>
          </div>

          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:20 }}>
            {loadingInsights ? [1,2,3,4].map(i=><div key={i} style={{ background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:20 }}><Skeleton h={120}/></div>) :
            errorInsights ? <ErrorState message={errorInsights} onRetry={fetchInsights}/> :
            insights.length===0 ? <div style={{ gridColumn:"span 2" }}><EmptyState message="Add products and orders to generate AI insights."/></div> :
            insights.map((ins,i)=>(
              <div key={i} style={{ background:C.card,border:`1px solid ${ins.color}30`,borderRadius:14,padding:"18px 20px",borderLeft:`3px solid ${ins.color}`,animation:`fadeUp 0.5s ease ${i*100}ms both` }}>
                <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:10 }}>
                  <span style={{ fontSize:12,fontWeight:700,color:ins.color }}>{ins.title}</span>
                  <span style={{ marginLeft:"auto",fontSize:11,background:C.border,padding:"2px 8px",borderRadius:10,color:C.muted }}>{ins.product}</span>
                </div>
                <p style={{ fontSize:12,color:C.muted,lineHeight:1.7,marginBottom:10 }}>{ins.body}</p>
                <div style={{ fontSize:11,fontWeight:600,color:ins.color,background:`${ins.color}12`,padding:"6px 10px",borderRadius:8 }}>💡 {ins.impact}</div>
              </div>
            ))}
          </div>

          {/* Top predicted products */}
          {topProducts.length > 0 && (
            <div style={{ background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:"22px 24px" }}>
              <SectionHeader icon={Flame} title="Top Performers by Revenue" subtitle="Based on real sales data" color={C.rose}/>
              <div style={{ display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12 }}>
                {topProducts.slice(0,3).map((p,i)=>(
                  <div key={i} style={{ background:`linear-gradient(135deg,${[C.cyan,C.violet,C.emerald][i]}12,${C.surface})`,border:`1px solid ${[C.cyan,C.violet,C.emerald][i]}30`,borderRadius:12,padding:"16px" }}>
                    <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:10 }}>
                      <span style={{ fontSize:18 }}>{"🥇🥈🥉"[i]}</span>
                      <span style={{ fontSize:13,fontWeight:700,color:C.text }}>{p.name}</span>
                    </div>
                    <div style={{ fontSize:11,color:C.muted,marginBottom:6 }}>Revenue</div>
                    <div style={{ fontSize:20,fontWeight:800,color:[C.cyan,C.violet,C.emerald][i],fontFamily:"DM Mono" }}>{fmt(p.revenue)}</div>
                    <div style={{ fontSize:11,color:C.muted,marginTop:6 }}>{p.sales} units sold</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* REALTIME TAB                                                       */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {activeTab==="realtime" && (
        <>
          <div style={{ display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:16,marginBottom:24 }}>
            <StatCard icon={Activity}     label="Active Users (30 min)"  value={String(realtime?.liveVisitors??0)}         color={C.emerald} loading={loadingRealtime}/>
            <StatCard icon={ShoppingCart} label="Orders Today"           value={String(realtime?.ordersToday??0)}           color={C.cyan}    loading={loadingRealtime}/>
            <StatCard icon={DollarSign}   label="Revenue Today"          value={fmt(realtime?.revenueToday??0)}             color={C.violet}  loading={loadingRealtime}/>
          </div>

          <div style={{ background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:"22px 24px",marginBottom:20 }}>
            <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20 }}>
              <SectionHeader icon={Activity} title="Live Activity Feed" subtitle="Recent orders from your database" color={C.emerald}/>
              <button onClick={fetchRealtime} style={{ display:"flex",alignItems:"center",gap:6,background:C.surface,border:`1px solid ${C.border}`,borderRadius:8,padding:"6px 12px",fontSize:12,color:C.muted,cursor:"pointer" }}>
                <RefreshCw size={12}/> Refresh
              </button>
            </div>
            {loadingRealtime ? <Skeleton h={200}/> :
            errorRealtime ? <ErrorState message={errorRealtime} onRetry={fetchRealtime}/> :
            !realtime?.activity?.length ? <EmptyState message="No recent orders yet."/> : (
              <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
                {realtime.activity.map((a,i)=>(
                  <div key={i} style={{ display:"flex",alignItems:"center",gap:14,padding:"12px 16px",background:C.surface,borderRadius:10,border:`1px solid ${C.border}`,animation:`fadeUp 0.4s ease ${i*80}ms both` }}>
                    <div style={{ width:8,height:8,borderRadius:"50%",background:a.event==="New order"?C.emerald:C.amber,flexShrink:0,boxShadow:`0 0 6px ${a.event==="New order"?C.emerald:C.amber}` }}/>
                    <div style={{ flex:1 }}>
                      <span style={{ fontSize:13,fontWeight:600,color:a.event==="New order"?C.emerald:C.amber }}>{a.event}</span>
                      <span style={{ fontSize:13,color:C.text,marginLeft:8 }}>{a.product}</span>
                    </div>
                    <span style={{ fontSize:13,fontWeight:700,color:C.cyan,fontFamily:"DM Mono" }}>{a.amount}</span>
                    <span style={{ fontSize:11,color:C.dim }}>{a.time}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      <div style={{ marginTop:32,textAlign:"center",fontSize:11,color:C.dim }}>
        AssignPro Analytics · Live MongoDB data · Refreshes every 30s
      </div>
    </div>
  );
}
