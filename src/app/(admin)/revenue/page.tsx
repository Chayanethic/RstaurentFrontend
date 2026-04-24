"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { TrendingUp, Download, Activity, Crown, Receipt, ArrowLeft, Filter, Zap, AlertTriangle, Package, RefreshCw, PieChart, List } from "lucide-react";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

// NATIVE, TURBOPACK-SAFE CHART
const NativeBarChart = ({ data }: { data: any[] }) => {
  const maxVal = data.length > 0 ? Math.max(...data.map(d => Number(d.amount || 0))) : 1;
  const safeMax = maxVal < 1 ? 1 : maxVal;

  return (
    <div className="relative w-full h-[240px] flex items-end justify-between pt-6 pb-6 px-2 mt-2">
      <div className="absolute inset-0 flex flex-col justify-between pointer-events-none px-2 py-6">
        <div className="border-t border-slate-100 w-full relative"><span className="text-[9px] font-black text-slate-300 absolute -top-2 right-0 bg-white pl-2">₹{safeMax.toLocaleString('en-IN')}</span></div>
        <div className="border-t border-slate-100 w-full relative"><span className="text-[9px] font-black text-slate-300 absolute -top-2 right-0 bg-white pl-2">₹{Math.round(safeMax / 2).toLocaleString('en-IN')}</span></div>
        <div className="border-t border-slate-200 w-full relative"><span className="text-[9px] font-black text-slate-300 absolute -top-2 right-0 bg-white pl-2">₹0</span></div>
      </div>
      
      {data.map((d, i) => {
        const heightPercent = Math.max((Number(d.amount || 0) / safeMax) * 100, 2);
        return (
          <div key={i} className="relative flex flex-col items-center group z-10 w-full px-1.5 h-full justify-end cursor-pointer">
            <div className="absolute -top-10 opacity-0 group-hover:opacity-100 bg-slate-900 text-white text-[10px] font-black px-2.5 py-1.5 rounded-lg transition-opacity shadow-lg whitespace-nowrap pointer-events-none z-50">
              ₹{Number(d.amount || 0).toLocaleString('en-IN')}
            </div>
            <div 
              className="w-full max-w-[32px] bg-gradient-to-t from-emerald-500 to-teal-400 rounded-t-md transition-all duration-300 group-hover:from-emerald-400 group-hover:to-teal-300 shadow-sm" 
              style={{ height: `${heightPercent}%` }}
            ></div>
            <div className="absolute -bottom-6 text-[9px] font-black text-slate-400 truncate w-full text-center">{d.date || '--'}</div>
          </div>
        );
      })}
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
  
  const [startDate, setStartDate] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 7); return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  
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

  // 🚨 REMOVED STALE SESSION STORAGE. WE NOW RELY 100% ON THE FAST GO CACHE!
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
          setChartData(data.chartData || []);
          if (!analyze) setTransactions(data.transactions || []);
        } else {
          setTransactions(prev => [...prev, ...(data.transactions || [])]);
        }
        if (data.advancedStats) setAdvancedData(data.advancedStats);
        if (!analyze) setHasMore(data.hasMore || false);
        setPage(pageNum);
      }
    } catch (error) {
      console.error("Fetch error", error);
    } finally {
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
    const res = await fetch(url);
    const data = await res.json();
    if (res.ok) {
      let csvContent = "Date,Time,Type,Table Number,Total Amount\n";
      (data.transactions || []).forEach((tx: any) => {
        const d = new Date(tx.createdAt);
        csvContent += `"${d.toLocaleDateString('en-IN')}","${d.toLocaleTimeString('en-IN')}","${tx.orderType}","${tx.tableNumber || 'N/A'}","${tx.totalAmount}"\n`;
      });
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `Revenue_${startDate}_to_${endDate}.csv`;
      link.click();
    }
  };

  if (isLoading && transactions.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8fafc]">
        <div className="w-10 h-10 border-2 border-slate-200 border-t-emerald-500 rounded-full animate-spin mb-4 shadow-sm"></div>
        <h2 className="text-[10px] font-black text-slate-400 tracking-widest uppercase animate-pulse">Loading Analytics...</h2>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans p-4 md:p-8 pb-20 relative selection:bg-emerald-200 selection:text-emerald-900">
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-emerald-400/5 rounded-full blur-[120px] pointer-events-none -translate-y-1/4"></div>

      <div className="max-w-[1200px] mx-auto relative z-10 animate-fade-in-up">
        
        {/* HEADER & CONTROLS */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6 mb-8">
          <div>
            <button onClick={() => router.push("/dashboard")} className="text-emerald-600 mb-3 hover:text-emerald-700 font-black text-[10px] tracking-widest uppercase transition-colors flex items-center gap-1.5">
              <ArrowLeft size={14}/> Back to Hub
            </button>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
              Revenue Center <Activity className="text-emerald-500" size={28} />
            </h1>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
            {/* Filter */}
            <form onSubmit={(e) => { e.preventDefault(); if(hotelId) loadData(hotelId, startDate, endDate, 1, false, false); }} className="flex items-center bg-white p-1 rounded-xl shadow-sm border border-slate-200 w-full sm:w-auto">
              <div className="flex items-center px-3 gap-2 flex-1">
                <Filter size={14} className="text-slate-400"/>
                <input type="date" required value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-transparent py-2 text-[11px] font-bold text-slate-700 outline-none w-full"/>
                <span className="text-slate-300 font-black text-[10px]">TO</span>
                <input type="date" required value={endDate} onChange={e => setEndDate(e.target.value)} className="bg-transparent py-2 text-[11px] font-bold text-slate-700 outline-none w-full"/>
              </div>
              <button type="submit" className="bg-slate-900 text-white px-5 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-colors shrink-0">
                Apply
              </button>
            </form>

            {/* Sync Button (Safely forces cache refresh) */}
            <button onClick={() => hotelId && loadData(hotelId, startDate, endDate, 1, false, true)} disabled={isRefreshing} className="flex items-center justify-center gap-2 bg-white text-slate-600 border border-slate-200 px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all shadow-sm shrink-0 w-full sm:w-auto">
              <RefreshCw size={14} className={isRefreshing ? "animate-spin text-emerald-500" : ""} /> Sync Data
            </button>
          </div>
        </div>

        {/* STRUCTURED NAVIGATION TABS */}
        <div className="flex gap-2 mb-6 border-b border-slate-200 pb-px overflow-x-auto custom-scrollbar">
          <button onClick={() => setActiveTab("OVERVIEW")} className={`px-6 py-3 text-[11px] font-black uppercase tracking-widest flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${activeTab === "OVERVIEW" ? "border-emerald-500 text-emerald-600" : "border-transparent text-slate-400 hover:text-slate-700"}`}>
            <PieChart size={14}/> Overview
          </button>
          <button onClick={() => setActiveTab("LEDGER")} className={`px-6 py-3 text-[11px] font-black uppercase tracking-widest flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${activeTab === "LEDGER" ? "border-emerald-500 text-emerald-600" : "border-transparent text-slate-400 hover:text-slate-700"}`}>
            <List size={14}/> Full Ledger
          </button>
          <button onClick={() => { setActiveTab("INSIGHTS"); if(!advancedData) runDeepAnalysis(); }} className={`px-6 py-3 text-[11px] font-black uppercase tracking-widest flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${activeTab === "INSIGHTS" ? "border-indigo-500 text-indigo-600" : "border-transparent text-slate-400 hover:text-slate-700"}`}>
            <Zap size={14} className={activeTab === "INSIGHTS" ? "text-indigo-500" : ""}/> AI Insights
          </button>
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === "OVERVIEW" && (
          <div className="animate-fade-in">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-white p-5 rounded-[1.5rem] shadow-sm border border-slate-200">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Today's Pulse</p>
                <h2 className="text-2xl font-black text-slate-900">₹{Number(stats?.todayRevenue || 0).toLocaleString('en-IN')}</h2>
              </div>
              <div className="bg-white p-5 rounded-[1.5rem] shadow-sm border border-slate-200">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Period ({Number(stats?.totalOrders || 0)} Orders)</p>
                <h2 className="text-2xl font-black text-blue-600">₹{Number(stats?.periodRevenue || 0).toLocaleString('en-IN')}</h2>
              </div>
              <div className="bg-white p-5 rounded-[1.5rem] shadow-sm border border-slate-200">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Avg Order Value</p>
                <h2 className="text-2xl font-black text-emerald-600">₹{Math.round(Number(stats?.averageOrderValue || 0)).toLocaleString('en-IN')}</h2>
              </div>
              <div className="bg-slate-900 p-5 rounded-[1.5rem] shadow-lg border border-slate-800 flex flex-col justify-center relative overflow-hidden group cursor-pointer" onClick={runDeepAnalysis}>
                <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/20 rounded-full blur-xl group-hover:scale-150 transition-transform duration-500"></div>
                <div className="relative z-10 w-full flex flex-col items-center justify-center text-white">
                  {isAnalyzing ? <span className="animate-pulse text-xs font-black uppercase tracking-widest text-indigo-300">Mining Data...</span> : <><Zap size={24} className="text-indigo-400 mb-2"/><span className="text-[11px] font-black uppercase tracking-widest">Generate Insights</span></>}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white rounded-[1.5rem] shadow-sm border border-slate-200 p-6 flex flex-col">
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-2"><TrendingUp size={16}/> Revenue Trend</h3>
                {(!chartData || chartData.length === 0) ? (
                  <div className="flex-1 flex items-center justify-center text-slate-400 font-bold text-xs">No chart data for this period.</div>
                ) : (
                  <NativeBarChart data={chartData} />
                )}
              </div>

              <div className="bg-white rounded-[1.5rem] shadow-sm border border-slate-200 p-6 flex flex-col">
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-6 flex items-center gap-2"><Crown size={16} className="text-amber-500"/> Top 3 Patrons</h3>
                {(!topCustomers || topCustomers.length === 0) ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-400"><p className="font-bold text-[10px] uppercase tracking-widest">No customer data.</p></div>
                ) : (
                  <div className="space-y-3 flex-1 flex flex-col justify-center">
                    {topCustomers.map((cust: any, idx: number) => (
                      <div key={idx} className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-[11px] font-black shadow-sm ${idx === 0 ? 'bg-amber-100 text-amber-700 border border-amber-200' : 'bg-white text-slate-400 border border-slate-200'}`}>#{idx + 1}</div>
                        <div className="flex-1 overflow-hidden">
                          <p className="text-sm font-black text-slate-900 truncate">{cust?.name || 'Unknown'}</p>
                          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{Number(cust?.totalVisits || 0)} orders</p>
                        </div>
                        <div className="text-right">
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

        {/* TAB 2: INSIGHTS */}
        {activeTab === "INSIGHTS" && (
          <div className="animate-fade-in">
            {!advancedData ? (
              <div className="bg-white p-12 rounded-[2rem] shadow-sm border border-slate-200 text-center flex flex-col items-center justify-center min-h-[400px]">
                <Zap size={48} className="text-indigo-200 mb-4" />
                <h2 className="text-xl font-black text-slate-800 mb-2">Deep Analysis Required</h2>
                <p className="text-sm font-medium text-slate-500 max-w-sm mb-6">Running inventory cost analysis and projections requires database computation.</p>
                <button onClick={runDeepAnalysis} disabled={isAnalyzing} className="bg-indigo-600 text-white px-8 py-4 rounded-xl text-xs font-black uppercase tracking-widest shadow-lg hover:bg-indigo-700 transition-colors disabled:opacity-50">
                  {isAnalyzing ? "Computing Data..." : "Run Analysis Now"}
                </button>
              </div>
            ) : (
              <div className="bg-slate-900 rounded-[2rem] p-8 border border-slate-800 text-white shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[100px] pointer-events-none"></div>
                <h3 className="text-sm font-black text-indigo-400 uppercase tracking-widest mb-8 flex items-center gap-2"><Zap size={16}/> AI Computed Insights</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative z-10">
                  <div className="space-y-6 md:border-r border-slate-800 md:pr-6">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><Package size={14}/> Est. Raw Material Cost</p>
                      <p className="text-2xl font-black text-white mt-1">₹{Math.round(Number(advancedData.inventoryCost || 0)).toLocaleString('en-IN')}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><AlertTriangle size={14} className="text-rose-400"/> Est. Wastage & Shrinkage</p>
                      <p className="text-2xl font-black text-rose-400 mt-1">₹{Math.round(Number(advancedData.wastageLoss || 0)).toLocaleString('en-IN')}</p>
                    </div>
                  </div>

                  <div className="md:border-r border-slate-800 md:pr-6 flex flex-col justify-center">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><TrendingUp size={14} className="text-blue-400"/> Projected Next 7 Days</p>
                    <p className="text-4xl font-black text-blue-400 mt-2">₹{Math.round(Number(advancedData.projectedRev || 0)).toLocaleString('en-IN')}</p>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mb-4"><Crown size={14} className="text-amber-400"/> Top Movers</p>
                    <div className="space-y-2">
                      {(advancedData.topItems || []).map((item: any, idx: number) => (
                        <div key={idx} className="flex justify-between items-center bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
                          <span className="text-xs font-black text-slate-200 truncate pr-2">{item.name}</span>
                          <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded whitespace-nowrap">{item.totalSold} sold</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: LEDGER */}
        {activeTab === "LEDGER" && (
          <div className="bg-white rounded-[1.5rem] shadow-sm border border-slate-200 overflow-hidden animate-fade-in">
            <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest flex items-center gap-2"><Receipt size={14}/> Ledger Database</h3>
              <button onClick={downloadReport} className="text-[9px] font-black text-emerald-600 uppercase tracking-widest flex items-center gap-1.5"><Download size={12}/> Export</button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="bg-white text-[10px] uppercase tracking-widest text-slate-400 border-b border-slate-100">
                    <th className="p-4 font-black pl-6">Date & Time</th>
                    <th className="p-4 font-black">Details</th>
                    <th className="p-4 font-black">Status</th>
                    <th className="p-4 font-black text-right pr-6">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {(!transactions || transactions.length === 0) ? (
                    <tr><td colSpan={4} className="p-12 text-center text-slate-400 font-bold text-xs">No transaction records found.</td></tr>
                  ) : (
                    transactions.map((tx: any) => (
                      <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-4 pl-6">
                          <p className="text-sm font-bold text-slate-800">{new Date(tx.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-0.5">{new Date(tx.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</p>
                        </td>
                        <td className="p-4">
                          <p className="text-sm font-black text-slate-900">{tx.orderType === 'DINE_IN' ? `Table ${tx.tableNumber || '?'}` : 'Delivery'}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{tx.paymentMethod || 'UNKNOWN'}</p>
                        </td>
                        <td className="p-4">
                          <span className="bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest border border-emerald-100">
                            {tx.status || 'COMPLETED'}
                          </span>
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <p className="text-base font-black text-slate-900">₹{Number(tx.totalAmount || 0).toLocaleString('en-IN')}</p>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {hasMore && (
              <div className="p-4 bg-slate-50 border-t border-slate-100 text-center">
                <button onClick={loadMore} disabled={isLoadingMore} className="text-[11px] font-black text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-8 py-3 rounded-xl uppercase tracking-widest disabled:opacity-50 shadow-sm">
                  {isLoadingMore ? "Loading..." : "↓ Load More"}
                </button>
              </div>
            )}
          </div>
        )}

      </div>
      <style dangerouslySetInnerHTML={{__html: `.custom-scrollbar::-webkit-scrollbar { height: 3px; } .custom-scrollbar::-webkit-scrollbar-track { background: transparent; } .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; } .animate-fade-in { animation: fadeIn 0.3s ease-out forwards; } .animate-fade-in-up { animation: fadeInUp 0.4s ease-out forwards; } @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } } @keyframes fadeInUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }`}} />
    </div>
  );
}