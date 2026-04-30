"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { TrendingUp, Download, Activity, Crown, Receipt, ArrowLeft, Filter, Zap, AlertTriangle, Package, RefreshCw, PieChart, List, DollarSign, MonitorSmartphone, Utensils, Truck } from "lucide-react";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

const getISTDate = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
};

// Pure String Formatter - Immune to browser timezone shifts
const formatSafeDate = (dateStr: string) => {
  if (!dateStr) return '--';
  const rawDate = dateStr.includes('T') ? dateStr.split('T')[0] : dateStr.split(' ')[0];
  const [year, month, day] = rawDate.split('-');
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${day} ${months[parseInt(month, 10) - 1]} ${year}`;
};

const formatSafeTime = (dateStr: string) => {
  if (!dateStr) return '--';
  const timePart = dateStr.includes('T') ? dateStr.split('T')[1] : dateStr.split(' ')[1];
  if (!timePart) return '--';
  const [h, m] = timePart.split(':');
  let hrs = parseInt(h, 10);
  const ampm = hrs >= 12 ? 'PM' : 'AM';
  hrs = hrs % 12;
  hrs = hrs ? hrs : 12;
  return `${hrs.toString().padStart(2, '0')}:${m} ${ampm}`;
};

// EXCEL FIX: Uses strictly DD-MMM-YYYY so Excel never shrinks it to ####
const formatCSVDate = (dateStr: string) => {
  if (!dateStr) return '--';
  const rawDate = dateStr.includes('T') ? dateStr.split('T')[0] : dateStr.split(' ')[0];
  const [year, month, day] = rawDate.split('-');
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${day}-${months[parseInt(month, 10) - 1]}-${year}`; 
};

// 🚨 THE GRAPH UI FIX: Upgraded spacing, sticky Y-Axis, and perfectly centered tooltips
const NativeBarChart = ({ data }: { data: any[] }) => {
  const maxVal = data.length > 0 ? Math.max(...data.map(d => Number(d.amount || 0))) : 1;
  const safeMax = maxVal < 1 ? 1 : maxVal;

  return (
    <div className="relative w-full h-[260px] flex items-end justify-between pt-8 pb-8 mt-4 overflow-x-auto custom-scrollbar">
      
      {/* Background Lines */}
      <div className="absolute inset-0 flex flex-col justify-between pointer-events-none py-8 min-w-full z-0">
        <div className="border-t border-slate-100 w-full relative"></div>
        <div className="border-t border-slate-100 w-full relative"></div>
        <div className="border-t border-slate-200 w-full relative"></div>
      </div>
      
      {/* Sticky Y-Axis Prices */}
      <div className="sticky left-0 top-0 bottom-0 w-0 z-20 flex flex-col justify-between py-8 pointer-events-none overflow-visible">
        <span className="text-[9px] font-black text-emerald-700 absolute -top-2 left-0 bg-emerald-50 px-1.5 py-0.5 rounded shadow-sm whitespace-nowrap">₹{safeMax.toLocaleString('en-IN')}</span>
        <span className="text-[9px] font-black text-emerald-700/60 absolute top-1/2 -translate-y-1/2 left-0 bg-white/80 px-1 backdrop-blur-sm whitespace-nowrap">₹{Math.round(safeMax / 2).toLocaleString('en-IN')}</span>
        <span className="text-[9px] font-black text-slate-400 absolute -bottom-2 left-0 bg-white px-1 whitespace-nowrap">₹0</span>
      </div>
      
      {/* Bars Container */}
      <div className="flex items-end justify-start w-full h-full min-w-max gap-3 sm:gap-4 z-10 pl-12 pr-4">
        {data.map((d, i) => {
          const heightPercent = Math.max((Number(d.amount || 0) / safeMax) * 100, 2);
          return (
            <div key={i} className="relative flex flex-col items-center group w-10 sm:w-14 h-full justify-end cursor-pointer shrink-0">
              
              {/* Centered Hover Tooltip */}
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 bg-slate-900 text-white text-[10px] font-black px-2.5 py-1 rounded-lg transition-all duration-200 shadow-xl whitespace-nowrap pointer-events-none z-[100] transform group-hover:-translate-y-1">
                ₹{Number(d.amount || 0).toLocaleString('en-IN')}
              </div>
              
              {/* Bar Column */}
              <div 
                className={`w-full bg-gradient-to-t rounded-t-lg transition-all duration-500 shadow-sm ${d.amount > 0 ? 'from-emerald-400 to-emerald-600 group-hover:from-emerald-300 group-hover:to-emerald-500' : 'from-slate-200 to-slate-300'}`} 
                style={{ height: `${heightPercent}%` }}
              ></div>
              
              {/* Date Text */}
              <div className="absolute -bottom-6 text-[9px] font-bold text-slate-500 w-[200%] text-center left-1/2 -translate-x-1/2 whitespace-nowrap">
                {d.date || '--'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default function RevenueDashboard() {
  const router = useRouter();
  const [hotelId, setHotelId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"OVERVIEW" | "LEDGER" | "INSIGHTS">("OVERVIEW");
  
  const [stats, setStats] = useState<any>({ todayRevenue: 0, periodRevenue: 0, averageOrderValue: 0, totalOrders: 0 });
  const [chartData, setChartData] = useState<any[]>([]);
  const [topCustomers, setTopCustomers] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  
  const [advancedData, setAdvancedData] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  const [todayStr] = useState(() => getISTDate(0));
  const [startDate, setStartDate] = useState(() => getISTDate(-7));
  const [endDate, setEndDate] = useState(() => getISTDate(0));
  
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.push("/login");

      const res = await fetch(`${BACKEND_URL}/api/setup-hotel`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: session.user.email }),
      });
      const data = await res.json();
      if (data.hotelId) {
        setHotelId(data.hotelId);
        await loadData(data.hotelId, startDate, endDate, 1, false, false);
      }
    };
    init();
  }, [router]);

  const loadData = async (id: string, start: string, end: string, pageNum: number, analyze: boolean, forceRefresh: boolean) => {
    if (pageNum === 1 && !analyze && !forceRefresh) setIsLoading(true);
    if (forceRefresh) setIsRefreshing(true);

    try {
      const url = `${BACKEND_URL}/api/revenue?hotelId=${id}&page=${pageNum}&startDate=${start}&endDate=${end}&analyze=${analyze}&forceRefresh=${forceRefresh}`;
      const res = await fetch(url);
      const data = await res.json();
      
      if (res.ok) {
        if (pageNum === 1) {
          setStats(data.stats || stats);
          setTopCustomers(data.topCustomers || []);
          
          // GRAPH ZERO-FILL ALGORITHM: Force 0 on days with no earnings
          if (data.chartData) {
             const startD = new Date(start + "T00:00:00");
             const endD = new Date(end + "T00:00:00");
             const filledChart = [];
             let curr = new Date(startD);

             while (curr <= endD) {
                const isoDate = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(curr);
                const found = data.chartData.find((d: any) => d.date === isoDate);
                
                const dayStr = curr.getDate().toString().padStart(2, '0');
                const monthStr = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][curr.getMonth()];

                filledChart.push({
                   date: `${dayStr} ${monthStr}`,
                   amount: found ? found.amount : 0
                });
                curr.setDate(curr.getDate() + 1);
             }
             setChartData(filledChart);
          }

          if (!analyze) setTransactions(data.transactions || []);
        } else {
          setTransactions(prev => [...prev, ...(data.transactions || [])]);
        }
        if (data.advancedStats) setAdvancedData(data.advancedStats);
        if (!analyze) setHasMore(data.hasMore || false);
        setPage(pageNum);
      }
    } catch (error) {} finally {
      setIsLoading(false);
      setIsAnalyzing(false);
      setIsLoadingMore(false);
      setIsRefreshing(false);
    }
  };

  const loadMore = () => {
    if (!hotelId || isLoadingMore) return;
    setIsLoadingMore(true);
    loadData(hotelId, startDate, endDate, page + 1, false, false);
  };

  const runDeepAnalysis = () => {
    if (!hotelId) return;
    setIsAnalyzing(true);
    loadData(hotelId, startDate, endDate, 1, true, false);
    setActiveTab("INSIGHTS");
  };

  const downloadReport = async () => {
    if (!hotelId) return;
    
    const url = `${BACKEND_URL}/api/revenue?hotelId=${hotelId}&download=true&startDate=${startDate}&endDate=${endDate}`;
    try {
      const res = await fetch(url);
      const data = await res.json();
      
      if (res.ok && data.transactions) {
        let csvContent = "Date,Time,Order Type,Table Number,Payment Method,Status,Amount\n";
        let totalAmount = 0;

        data.transactions.forEach((tx: any) => {
          // Excel-Safe Format (DD-MMM-YYYY)
          const safeDate = formatCSVDate(tx.createdAt);
          const safeTime = formatSafeTime(tx.createdAt);
          const amount = Number(tx.totalAmount || 0);
          totalAmount += amount;

          const type = tx.orderType || 'UNKNOWN';
          const table = tx.tableNumber ? `Table ${tx.tableNumber}` : 'N/A';
          const method = tx.paymentMethod || 'UNKNOWN';
          const status = tx.status || 'COMPLETED';

          csvContent += `"${safeDate}","${safeTime}","${type}","${table}","${method}","${status}","${amount}"\n`;
        });

        // Bold Total Row at the bottom
        csvContent += `\n"","","","","","TOTAL REVENUE:","Rs.${totalAmount}"\n`;

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `Revenue_${startDate}_to_${endDate}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (error) {
      console.error("Download failed", error);
    }
  };

  if (isLoading && transactions.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8faf9]">
        <div className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mb-4 shadow-sm"></div>
        <h2 className="text-[10px] font-black text-emerald-800 tracking-widest uppercase animate-pulse">Loading Analytics...</h2>
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#f8faf9] text-slate-900 font-sans flex flex-col overflow-hidden selection:bg-emerald-100">
      
      {/* HEADER */}
      <div className="bg-white border-b border-emerald-100 shrink-0 z-30 shadow-sm print-hide">
        <div className="max-w-[1200px] mx-auto px-4 py-3 sm:py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-4">
            <button onClick={() => router.push("/dashboard")} className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 hover:bg-emerald-100 font-black transition-colors active:scale-95">
              <ArrowLeft size={18} />
            </button>
            <div className="flex flex-col">
              <h1 className="text-xl font-black text-emerald-950 tracking-tight flex items-center gap-2">
                 <Activity size={20} className="text-emerald-600"/> Dining Analytics
              </h1>
              <p className="text-[10px] font-bold text-emerald-600/70 uppercase tracking-widest mt-0.5">Sales, Profit & Ledger</p>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
            <form onSubmit={(e) => { e.preventDefault(); if(hotelId) loadData(hotelId, startDate, endDate, 1, activeTab === "INSIGHTS", false); }} className="flex items-center bg-slate-50 p-1 rounded-xl shadow-inner border border-slate-200 w-full sm:w-auto">
              <div className="flex items-center px-3 gap-2 flex-1">
                <Filter size={14} className="text-slate-400"/>
                <input type="date" required max={endDate || todayStr} value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-transparent py-1.5 text-[10px] sm:text-[11px] font-black text-slate-700 outline-none w-full uppercase cursor-pointer"/>
                <span className="text-emerald-600/50 font-black text-[10px]">TO</span>
                <input type="date" required min={startDate} max={todayStr} value={endDate} onChange={e => setEndDate(e.target.value)} className="bg-transparent py-1.5 text-[10px] sm:text-[11px] font-black text-slate-700 outline-none w-full uppercase cursor-pointer"/>
              </div>
              <button type="submit" className="bg-white text-emerald-800 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-emerald-50 transition-colors shrink-0 shadow-sm border border-emerald-100">
                Apply
              </button>
            </form>

            <button onClick={() => hotelId && loadData(hotelId, startDate, endDate, 1, activeTab === "INSIGHTS", true)} disabled={isRefreshing} className="flex items-center justify-center gap-2 bg-emerald-600 text-white px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-sm shrink-0 w-full sm:w-auto">
              <RefreshCw size={14} className={isRefreshing ? "animate-spin text-emerald-200" : ""} /> Sync
            </button>
          </div>
        </div>
      </div>

      {/* WORKSPACE */}
      <div className="flex-1 overflow-y-auto p-4 lg:p-6 custom-scrollbar w-full max-w-[1200px] mx-auto relative">
        
        {/* TABS */}
        <div className="bg-white border border-emerald-100 rounded-xl p-1.5 flex gap-1 mb-6 overflow-x-auto custom-scrollbar shadow-sm">
           {[
             { id: 'OVERVIEW', label: 'Sales Overview', icon: PieChart },
             { id: 'INSIGHTS', label: 'Profit & Costs', icon: Zap },
             { id: 'LEDGER', label: 'Full Ledger', icon: List },
           ].map(tab => (
             <button 
               key={tab.id} onClick={() => { setActiveTab(tab.id as any); if (tab.id === 'INSIGHTS' && !advancedData) runDeepAnalysis(); }}
               className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === tab.id ? (tab.id === 'INSIGHTS' ? 'bg-indigo-50 text-indigo-700' : 'bg-emerald-50 text-emerald-700') : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'}`}
             >
               <tab.icon size={14} className={activeTab === 'INSIGHTS' && tab.id === 'INSIGHTS' ? 'text-indigo-600 animate-pulse' : ''}/> {tab.label}
             </button>
           ))}
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === "OVERVIEW" && (
          <div className="animate-fade-in pb-10">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-emerald-100">
                <p className="text-[9px] font-black text-emerald-600/70 uppercase tracking-widest mb-1.5">Today's Pulse</p>
                <h2 className="text-2xl font-black text-emerald-950">₹{Number(stats?.todayRevenue || 0).toLocaleString('en-IN')}</h2>
              </div>
              <div className="bg-emerald-700 p-5 rounded-2xl shadow-md text-white relative overflow-hidden">
                <TrendingUp size={60} className="absolute right-0 bottom-0 text-emerald-500/30 opacity-50"/>
                <p className="text-[9px] font-black text-emerald-200 uppercase tracking-widest mb-1.5 z-10 relative">Period Rev ({Number(stats?.totalOrders || 0)} Ords)</p>
                <h2 className="text-2xl font-black z-10 relative">₹{Number(stats?.periodRevenue || 0).toLocaleString('en-IN')}</h2>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-emerald-100">
                <p className="text-[9px] font-black text-emerald-600/70 uppercase tracking-widest mb-1.5">Avg Order Value</p>
                <h2 className="text-2xl font-black text-emerald-600">₹{Math.round(Number(stats?.averageOrderValue || 0)).toLocaleString('en-IN')}</h2>
              </div>
              <div className="bg-indigo-900 p-5 rounded-2xl shadow-md text-white flex flex-col justify-center relative overflow-hidden group cursor-pointer" onClick={runDeepAnalysis}>
                <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/20 rounded-full blur-xl group-hover:scale-150 transition-transform duration-500"></div>
                <div className="relative z-10 w-full flex flex-col items-center justify-center">
                  {isAnalyzing ? <span className="animate-pulse text-xs font-black uppercase tracking-widest text-indigo-300">Mining Data...</span> : <><Zap size={24} className="text-indigo-400 mb-2"/><span className="text-[10px] font-black uppercase tracking-widest">Compute Profit</span></>}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <div className="bg-purple-50/50 p-4 rounded-2xl border border-purple-100 flex items-center justify-between shadow-sm">
                <div>
                  <p className="text-[9px] font-black text-purple-600/70 uppercase tracking-widest mb-0.5">Kiosk POS Sales</p>
                  <h3 className="text-xl font-black text-purple-900">₹{Number(stats?.kioskRevenue || 0).toLocaleString('en-IN')}</h3>
                </div>
                <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 border border-purple-200"><MonitorSmartphone size={16}/></div>
              </div>
              <div className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100 flex items-center justify-between shadow-sm">
                <div>
                  <p className="text-[9px] font-black text-emerald-600/70 uppercase tracking-widest mb-0.5">Table Dine-In</p>
                  <h3 className="text-xl font-black text-emerald-900">₹{Number(stats?.dineInRevenue || 0).toLocaleString('en-IN')}</h3>
                </div>
                <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 border border-emerald-200"><Utensils size={16}/></div>
              </div>
              <div className="bg-blue-50/50 p-4 rounded-2xl border border-blue-100 flex items-center justify-between shadow-sm">
                <div>
                  <p className="text-[9px] font-black text-blue-600/70 uppercase tracking-widest mb-0.5">Online Delivery</p>
                  <h3 className="text-xl font-black text-blue-900">₹{Number(stats?.deliveryRevenue || 0).toLocaleString('en-IN')}</h3>
                </div>
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 border border-blue-200"><Truck size={16}/></div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white rounded-[1.5rem] shadow-sm border border-emerald-100 p-6 flex flex-col">
                <h3 className="text-xs font-black text-emerald-900 uppercase tracking-widest mb-4 flex items-center gap-2"><TrendingUp size={16} className="text-emerald-500"/> Revenue Trend</h3>
                {(!chartData || chartData.length === 0) ? (
                  <div className="flex-1 flex items-center justify-center text-emerald-600/50 font-bold text-[10px] uppercase tracking-widest">No chart data.</div>
                ) : (
                  <NativeBarChart data={chartData} />
                )}
              </div>

              <div className="bg-white rounded-[1.5rem] shadow-sm border border-emerald-100 p-6 flex flex-col">
                <h3 className="text-xs font-black text-emerald-900 uppercase tracking-widest mb-6 flex items-center gap-2"><Crown size={16} className="text-amber-500"/> Top 3 Patrons</h3>
                {(!topCustomers || topCustomers.length === 0) ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-emerald-600/50 font-bold text-[10px] uppercase tracking-widest">No customer data.</div>
                ) : (
                  <div className="space-y-4 flex-1 flex flex-col justify-center">
                    {topCustomers.map((cust: any, idx: number) => (
                      <div key={idx} className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-black shadow-sm shrink-0 ${idx === 0 ? 'bg-amber-100 text-amber-700 border border-amber-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-100'}`}>#{idx + 1}</div>
                        <div className="flex-1 overflow-hidden min-w-0 pr-2">
                          <p className="text-xs font-black text-emerald-950 truncate">{cust?.name || 'Unknown'}</p>
                          <p className="text-[9px] font-bold text-emerald-600/60 uppercase tracking-widest">{Number(cust?.totalVisits || 0)} orders</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-black text-emerald-600">₹{Number(cust?.totalSpent || 0).toLocaleString('en-IN')}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: INSIGHTS (TRUE PROFIT) */}
        {activeTab === "INSIGHTS" && (
          <div className="animate-fade-in pb-10">
            {!advancedData ? (
              <div className="bg-white p-12 rounded-[2rem] shadow-sm border border-indigo-100 text-center flex flex-col items-center justify-center min-h-[400px]">
                <Zap size={48} className="text-indigo-200 mb-4" />
                <h2 className="text-xl font-black text-indigo-950 mb-2">Cost & Profit Analysis</h2>
                <p className="text-xs font-bold text-indigo-600/60 max-w-sm mb-6">We need to query the Usage and Wastage database to compute your true profit for {startDate} to {endDate}.</p>
                <button onClick={runDeepAnalysis} disabled={isAnalyzing} className="bg-indigo-600 text-white px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest shadow-md hover:bg-indigo-700 transition-colors disabled:opacity-50">
                  {isAnalyzing ? "Computing Database..." : "Calculate Profit Now"}
                </button>
              </div>
            ) : (
              <div className="bg-indigo-950 rounded-[2rem] p-6 sm:p-8 border border-indigo-900 text-white shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-indigo-500/10 rounded-full blur-[80px] pointer-events-none"></div>
                <div className="flex justify-between items-start mb-8 relative z-10">
                  <div>
                    <h3 className="text-sm font-black text-indigo-300 uppercase tracking-widest flex items-center gap-2"><DollarSign size={16}/> True Profit Report</h3>
                    <p className="text-[10px] font-bold text-indigo-400/70 mt-1 uppercase tracking-widest">For period: {new Date(startDate).toLocaleDateString('en-IN')} to {new Date(endDate).toLocaleDateString('en-IN')}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 relative z-10">
                  
                  {/* COSTS COLUMN */}
                  <div className="space-y-6 md:border-r border-indigo-800/50 md:pr-6">
                    <div>
                      <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-1.5"><Package size={14}/> Raw Material Used</p>
                      <p className="text-2xl font-black text-white mt-1">₹{Math.round(Number(advancedData.inventoryCost || 0)).toLocaleString('en-IN')}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-rose-400/80 uppercase tracking-widest flex items-center gap-1.5"><AlertTriangle size={14}/> Wastage & Loss</p>
                      <p className="text-2xl font-black text-rose-400 mt-1">₹{Math.round(Number(advancedData.wastageLoss || 0)).toLocaleString('en-IN')}</p>
                    </div>
                  </div>

                  {/* PROFIT COLUMN */}
                  <div className="md:border-r border-indigo-800/50 md:pr-6 flex flex-col justify-center">
                    <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest flex items-center gap-1.5"><TrendingUp size={14}/> Gross Profit</p>
                    <p className={`text-4xl sm:text-5xl font-black mt-2 ${advancedData.profit >= 0 ? 'text-emerald-400' : 'text-rose-500'}`}>
                      {advancedData.profit < 0 ? '-' : ''}₹{Math.abs(Math.round(Number(advancedData.profit || 0))).toLocaleString('en-IN')}
                    </p>
                    <p className="text-[9px] font-bold text-indigo-400/50 mt-2 uppercase tracking-widest">Revenue minus Raw Material & Loss</p>
                  </div>

                  {/* TOP SELLERS */}
                  <div>
                    <p className="text-[10px] font-black text-amber-400 uppercase tracking-widest flex items-center gap-1.5 mb-4"><Crown size={14}/> Top Movers</p>
                    <div className="space-y-2">
                      {(advancedData.topItems || []).map((item: any, idx: number) => (
                        <div key={idx} className="flex justify-between items-center bg-indigo-900/50 p-2.5 px-3 rounded-xl border border-indigo-800/50">
                          <span className="text-xs font-black text-indigo-100 truncate pr-2">{item.name}</span>
                          <span className="text-[9px] font-black text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded uppercase tracking-widest shrink-0">{item.totalSold} sold</span>
                        </div>
                      ))}
                      {(advancedData.topItems || []).length === 0 && <p className="text-[10px] font-bold text-indigo-500">No items sold in this period.</p>}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: LEDGER */}
        {activeTab === "LEDGER" && (
          <div className="bg-white rounded-[1.5rem] shadow-sm border border-emerald-100 overflow-hidden animate-fade-in pb-10">
            <div className="p-4 sm:p-5 border-b border-emerald-50 bg-[#f9fdfa] flex justify-between items-center">
              <h3 className="text-xs font-black text-emerald-900 uppercase tracking-widest flex items-center gap-2"><Receipt size={14} className="text-emerald-500"/> Full Ledger</h3>
              <button onClick={downloadReport} className="text-[9px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-md hover:bg-emerald-100 uppercase tracking-widest flex items-center gap-1.5 transition-colors"><Download size={12}/> Export CSV</button>
            </div>
            
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="bg-white text-[9px] uppercase tracking-widest text-emerald-600/60 border-b border-emerald-50">
                    <th className="p-4 font-black pl-5 sm:pl-6">Date & Time</th>
                    <th className="p-4 font-black">Details</th>
                    <th className="p-4 font-black">Status</th>
                    <th className="p-4 font-black text-right pr-5 sm:pr-6">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-50">
                  {(!transactions || transactions.length === 0) ? (
                    <tr><td colSpan={4} className="p-12 text-center text-emerald-600/50 font-bold text-[10px] uppercase tracking-widest">No transaction records found.</td></tr>
                  ) : (
                    transactions.map((tx: any) => (
                      <tr key={tx.id} className="hover:bg-emerald-50/30 transition-colors">
                        <td className="p-4 pl-5 sm:pl-6">
                          <p className="text-xs font-black text-emerald-950">{formatSafeDate(tx.createdAt)}</p>
                          <p className="text-[9px] font-bold text-emerald-600/60 uppercase tracking-widest mt-0.5">{formatSafeTime(tx.createdAt)}</p>
                        </td>
                        <td className="p-4">
                          <p className="text-xs font-black text-emerald-900">{tx.orderType === 'DINE_IN' ? `Table ${tx.tableNumber || '?'}` : (tx.orderType === 'KIOSK' ? 'Kiosk POS' : 'Delivery')}</p>
                          <p className="text-[9px] font-bold text-emerald-600/60 uppercase tracking-widest mt-0.5">{tx.paymentMethod || 'UNKNOWN'}</p>
                        </td>
                        <td className="p-4">
                          <span className="bg-emerald-50 text-emerald-700 px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border border-emerald-100">
                            {tx.status || 'COMPLETED'}
                          </span>
                        </td>
                        <td className="p-4 pr-5 sm:pr-6 text-right">
                          <p className="text-sm font-black text-emerald-950">₹{Number(tx.totalAmount || 0).toLocaleString('en-IN')}</p>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {hasMore && (
              <div className="p-4 border-t border-emerald-50 flex justify-center">
                <button onClick={loadMore} disabled={isLoadingMore} className="text-[10px] font-black text-emerald-700 bg-white border border-emerald-200 hover:bg-emerald-50 px-6 py-2.5 rounded-xl uppercase tracking-widest disabled:opacity-50 shadow-sm transition-colors">
                  {isLoadingMore ? "Loading..." : "Load More"}
                </button>
              </div>
            )}
          </div>
        )}

      </div>
      <style dangerouslySetInnerHTML={{__html: `.custom-scrollbar::-webkit-scrollbar { height: 4px; width: 4px; } .custom-scrollbar::-webkit-scrollbar-track { background: transparent; } .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; } .animate-fade-in { animation: fadeIn 0.2s ease-out forwards; } .animate-fade-in-up { animation: fadeInUp 0.3s ease-out forwards; } @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } } @keyframes fadeInUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }`}} />
    </div>
  );
}