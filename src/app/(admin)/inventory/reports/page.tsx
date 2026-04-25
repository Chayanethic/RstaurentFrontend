"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { ArrowLeft, TrendingUp, Receipt, Truck, AlertTriangle, Calendar, Skull, ChevronDown, Printer, Download, LineChart } from "lucide-react";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function InventoryAnalytics() {
  const router = useRouter();
  const [hotelId, setHotelId] = useState<string | null>(null);
  const [hotelInfo, setHotelInfo] = useState<any>(null);
  
  const [timeframe, setTimeframe] = useState<"1m" | "3m" | "6m" | "1y">("1m");
  const [isLoading, setIsLoading] = useState(true);
  
  // 🚨 BROWSER MEMORY CACHE (Stops double fetching)
  const analyticsCache = useRef<Record<string, any>>({});
  
  const [data, setData] = useState<{
    totalSpend: number; totalLoss: number; monthlyTrends: any[]; dailyTrends: any[]; supplierStats: any[]; recentBills: any[];
  }>({ totalSpend: 0, totalLoss: 0, monthlyTrends: [], dailyTrends: [], supplierStats: [], recentBills: [] });

  const [showAllSuppliers, setShowAllSuppliers] = useState(false);
  const [printingBill, setPrintingBill] = useState<any>(null);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.push("/login");
      const res = await fetch(`${BACKEND_URL}/api/setup-hotel`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: session.user.email }) });
      const hData = await res.json();
      if (hData.hotelId) {
        setHotelId(hData.hotelId);
        fetch(`${BACKEND_URL}/api/hotel?hotelId=${hData.hotelId}`).then(r => r.json()).then(res => setHotelInfo(res)).catch(() => setHotelInfo({ name: "My Restaurant" }));
        fetchAnalytics(hData.hotelId, "1m");
      }
    };
    init();
  }, [router]);

  // 🚨 INSTANT ZERO-LAG FETCHING
  const fetchAnalytics = async (id: string, tf: string) => {
    if (analyticsCache.current[tf]) {
      setData(analyticsCache.current[tf]); // Pull from memory instantly
      return;
    }
    
    setIsLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/inventory/analytics?hotelId=${id}&timeframe=${tf}`);
      if (res.ok) {
        const payload = await res.json();
        analyticsCache.current[tf] = payload; // Save to memory
        setData(payload); 
      }
    } finally { setIsLoading(false); }
  };

  const handleTimeframeChange = (tf: "1m" | "3m" | "6m" | "1y") => {
    setTimeframe(tf);
    if (hotelId) fetchAnalytics(hotelId, tf);
  };

  const maxSupplierCost = data.supplierStats.length > 0 ? Math.max(...data.supplierStats.map((s) => s.totalCost)) : 1;
  const maxMonthlyCost = data.monthlyTrends.length > 0 ? Math.max(...data.monthlyTrends.map((t) => t.total)) : 1;
  const maxDailyCost = data.dailyTrends?.length > 0 ? Math.max(...data.dailyTrends.map((t) => t.total)) : 1;
  
  const visibleSuppliers = showAllSuppliers ? data.supplierStats : data.supplierStats.slice(0, 4);

  return (
    <div className="h-screen bg-[#f8faf9] text-slate-900 font-sans flex flex-col overflow-hidden selection:bg-emerald-100">
      
      {/* --- BEAUTIFUL MINIMAL HEADER --- */}
      <div className="bg-white border-b border-emerald-100 shrink-0 z-30 shadow-sm print-hide">
        <div className="max-w-[1200px] mx-auto px-4 py-3 sm:py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-4">
            <button onClick={() => router.push("/inventory")} className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 hover:bg-emerald-100 font-black transition-colors active:scale-95">
              <ArrowLeft size={18} />
            </button>
            <div className="flex flex-col">
              <h1 className="text-xl font-black text-emerald-950 tracking-tight">Enterprise Reports</h1>
              <p className="text-[10px] font-bold text-emerald-600/70 uppercase tracking-widest mt-0.5">Purchases, Loss & Vendors</p>
            </div>
          </div>

          {/* SASS-STYLE TIMEFRAME PILLS */}
          <div className="flex bg-slate-100 border border-slate-200 rounded-xl p-1 shadow-inner w-full sm:w-auto overflow-x-auto custom-scrollbar">
             {[ {val: '1m', label: '1 Month'}, {val: '3m', label: '3 Months'}, {val: '6m', label: '6 Months'}, {val: '1y', label: '1 Year'} ].map(tf => (
               <button 
                 key={tf.val} onClick={() => handleTimeframeChange(tf.val as any)}
                 className={`px-4 py-2 rounded-lg text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all whitespace-nowrap flex-1 sm:flex-none text-center ${timeframe === tf.val ? 'bg-white text-emerald-900 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-emerald-700 hover:bg-slate-200/50'}`}
               >
                 {tf.label}
               </button>
             ))}
          </div>
        </div>
      </div>

      {/* --- UNIFIED SCROLLING DASHBOARD --- */}
      <div className="flex-1 overflow-y-auto p-4 lg:p-6 custom-scrollbar w-full max-w-[1200px] mx-auto relative print-hide">
        
        {isLoading && (
          <div className="absolute inset-0 bg-[#f8faf9]/80 backdrop-blur-sm z-20 flex flex-col items-center justify-center rounded-3xl">
             <div className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin"></div>
          </div>
        )}

        {/* 1. HIGHLIGHTABLE KPI CARDS (Updates automatically based on timeframe) */}
        <div className="grid grid-cols-2 gap-4 lg:gap-6 mb-6 animate-fade-in">
           <div className="bg-emerald-700 rounded-[1.5rem] p-5 sm:p-6 shadow-lg shadow-emerald-600/20 text-white flex flex-col justify-center relative overflow-hidden">
              <TrendingUp size={80} className="absolute right-0 bottom-0 text-emerald-500/30 opacity-50"/>
              <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-emerald-200 mb-1 z-10">Total Import Spend</span>
              <span className="text-2xl sm:text-4xl font-black z-10">₹{Math.floor(data.totalSpend)}</span>
           </div>
           <div className="bg-white rounded-[1.5rem] p-5 sm:p-6 shadow-sm border border-rose-100 flex flex-col justify-center relative overflow-hidden">
              <Skull size={80} className="absolute right-0 bottom-0 text-rose-50 opacity-50"/>
              <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-rose-400 mb-1 z-10">Total Stock Loss</span>
              <span className="text-2xl sm:text-4xl font-black text-rose-600 z-10">₹{Math.floor(data.totalLoss)}</span>
           </div>
        </div>

        {/* 2. BEAUTIFUL GRAPHS SECTION */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6 animate-fade-in">
            {/* DAILY CHART */}
            <div className="bg-white rounded-[1.5rem] shadow-sm border border-slate-200 p-5 sm:p-6 overflow-x-auto custom-scrollbar flex flex-col">
              <h2 className="text-xs font-black text-emerald-900 uppercase tracking-widest mb-6 flex items-center gap-2"><LineChart size={16} className="text-emerald-500"/> Daily Imports</h2>
              <div className="flex-1 flex items-end gap-2 sm:gap-3 h-48 sm:h-56 min-w-[500px]">
                {data.dailyTrends?.length === 0 ? (
                  <p className="text-xs font-bold text-slate-400 w-full text-center pb-10">No daily data found.</p>
                ) : (
                  data.dailyTrends?.map((trend, idx) => {
                     const heightPct = Math.max((trend.total / maxDailyCost) * 100, 2); 
                     // Parse proper IST date
                     const dateObj = new Date(trend.date);
                     const label = isNaN(dateObj.getTime()) ? trend.date : dateObj.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

                     return (
                       <div key={idx} className="flex-1 flex flex-col justify-end items-center group relative h-full">
                          <div className="absolute -top-8 bg-emerald-950 text-white text-[10px] font-black px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 shadow-lg">₹{Math.floor(trend.total)}</div>
                          <div className="w-full max-w-[24px] bg-emerald-200 rounded-t-md transition-all duration-500 group-hover:bg-emerald-500" style={{ height: `${heightPct}%` }}></div>
                          <span className="text-[9px] font-black text-slate-500 mt-2 block w-full text-center truncate">{label}</span>
                       </div>
                     )
                  })
                )}
              </div>
            </div>

            {/* MONTHLY CHART */}
            <div className="bg-white rounded-[1.5rem] shadow-sm border border-slate-200 p-5 sm:p-6 flex flex-col">
              <h2 className="text-xs font-black text-emerald-900 uppercase tracking-widest mb-6 flex items-center gap-2"><Calendar size={16} className="text-emerald-500"/> Monthly Trends</h2>
              <div className="flex-1 flex items-end gap-4 h-48 sm:h-56">
                {data.monthlyTrends?.length === 0 ? (
                  <p className="text-xs font-bold text-slate-400 w-full text-center pb-10">No monthly data found.</p>
                ) : (
                  data.monthlyTrends?.map((trend, idx) => {
                     const heightPct = Math.max((trend.total / maxMonthlyCost) * 100, 5); 
                     return (
                       <div key={idx} className="flex-1 flex flex-col justify-end items-center group relative h-full">
                          <div className="absolute -top-8 bg-emerald-950 text-white text-[10px] font-black px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-lg">₹{Math.floor(trend.total)}</div>
                          <div className="w-full max-w-[40px] bg-gradient-to-t from-emerald-300 to-emerald-500 rounded-t-lg transition-all duration-700 group-hover:from-emerald-400 group-hover:to-emerald-600" style={{ height: `${heightPct}%` }}></div>
                          <span className="text-[10px] font-black text-slate-500 mt-2 truncate w-full text-center">{trend.month.split(' ')[0]}</span>
                       </div>
                     )
                  })
                )}
              </div>
            </div>
        </div>

        {/* 3. VENDORS & BILLS SECTION */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in pb-10">
          
          {/* FIXED SUPPLIER LEADERBOARD */}
          <div className="bg-white rounded-[1.5rem] shadow-sm border border-slate-200 p-5 sm:p-6">
            <div className="flex justify-between items-center mb-6">
               <h2 className="text-xs font-black text-emerald-900 uppercase tracking-widest flex items-center gap-2"><Truck size={16} className="text-indigo-500"/> Top Vendors</h2>
               <span className="text-[9px] font-black bg-indigo-50 text-indigo-600 px-2 py-1 rounded uppercase tracking-widest">{data.supplierStats.length} Total</span>
            </div>
            
            {data.supplierStats.length === 0 ? (
              <p className="text-xs font-bold text-slate-400 text-center py-6">No suppliers found.</p>
            ) : (
              <div className="space-y-5">
                {visibleSuppliers.map((vendor: any, idx: number) => {
                  const percentage = (vendor.totalCost / maxSupplierCost) * 100;
                  return (
                    <div key={idx}>
                      <div className="flex justify-between items-center mb-2">
                        <div className="flex flex-col flex-1 min-w-0 pr-4">
                           <span className="text-sm font-black text-emerald-950 truncate">{vendor.supplier}</span>
                           <span className="text-[9px] font-black text-slate-400 uppercase mt-0.5">{vendor.billCount} Bills Logged</span>
                        </div>
                        <span className="text-sm font-black text-indigo-600 shrink-0">₹{Math.floor(vendor.totalCost)}</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden flex">
                        <div className="h-full bg-gradient-to-r from-indigo-400 to-indigo-500 rounded-full" style={{ width: `${percentage}%` }}></div>
                      </div>
                    </div>
                  );
                })}
                {data.supplierStats.length > 4 && (
                  <button onClick={() => setShowAllSuppliers(!showAllSuppliers)} className="w-full mt-4 py-3 text-[10px] font-black uppercase tracking-widest text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-xl flex justify-center items-center gap-1 transition-colors">
                    {showAllSuppliers ? "Collapse List" : "Show All Vendors"} <ChevronDown size={14} className={showAllSuppliers ? "rotate-180" : ""}/>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* RECENT BILLS LOG */}
          <div className="bg-white rounded-[1.5rem] shadow-sm border border-slate-200 p-5 sm:p-6">
            <h2 className="text-xs font-black text-emerald-900 uppercase tracking-widest mb-6 flex items-center gap-2"><Receipt size={16} className="text-emerald-500"/> Imported Ledger</h2>
            <div className="space-y-3">
               {data.recentBills.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 opacity-50">
                    <AlertTriangle size={32} className="text-slate-300 mb-3"/>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">No recent bills</p>
                  </div>
                ) : (
                  data.recentBills.map((bill: any) => (
                    <div key={bill.id} className="border border-slate-100 rounded-xl p-3 sm:p-4 flex flex-col gap-2 hover:border-emerald-200 hover:shadow-sm transition-all relative">
                       <div className="flex justify-between items-start border-b border-slate-50 pb-2">
                          <div className="pr-2 min-w-0">
                             <span className="text-[10px] sm:text-xs font-black text-emerald-950 block truncate">{bill.supplier}</span>
                             <span className="text-[8px] sm:text-[9px] font-black text-slate-400 uppercase">{new Date(bill.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} • {new Date(bill.date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <span className="text-xs font-black text-rose-600 bg-rose-50 px-2 py-1 rounded border border-rose-100 shrink-0">₹{Math.floor(bill.totalCost)}</span>
                       </div>
                       <div className="flex justify-between items-center mt-1">
                          <div className="flex items-center gap-2 min-w-0 pr-2">
                             <span className="text-[9px] sm:text-[10px] font-black uppercase text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded shrink-0">+{bill.quantity}{bill.unit}</span>
                             <span className="text-xs sm:text-sm font-black text-emerald-900 truncate">{bill.itemName}</span>
                          </div>
                          <button onClick={() => setPrintingBill(bill)} className="text-[9px] font-black uppercase tracking-widest text-emerald-600 bg-white hover:bg-emerald-50 px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1 border border-emerald-200 shadow-sm shrink-0">
                             <Download size={12}/> Bill
                          </button>
                       </div>
                    </div>
                  ))
                )}
            </div>
          </div>

        </div>
      </div>

      {/* --- 🚨 DOWNLOADABLE PDF RECEIPT MODAL --- */}
      {printingBill && (
        <div className="fixed inset-0 bg-emerald-950/80 backdrop-blur-sm z-50 flex justify-center items-center p-4 animate-fade-in print-modal-wrapper">
          <div className="bg-white w-full max-w-sm h-auto max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-emerald-200 print-modal-content">
            <div className="flex-1 p-6 overflow-y-auto custom-scrollbar font-mono text-slate-800" id="printable-receipt">
              <div className="text-center border-b-2 border-dashed border-slate-200 pb-4 mb-4">
                <h1 className="text-lg font-black uppercase tracking-widest">{hotelInfo?.name || "Official Receipt"}</h1>
                <p className="text-[9px] font-bold text-slate-500 mt-1">PROCUREMENT INVOICE DUPLICATE</p>
              </div>
              <div className="flex justify-between text-[10px] font-bold mb-6">
                <div><span className="text-slate-400 uppercase text-[8px]">Supplier:</span><br/>{printingBill.supplier}</div>
                <div className="text-right"><span className="text-slate-400 uppercase text-[8px]">Date:</span><br/>{new Date(printingBill.date).toLocaleDateString('en-IN')} <br/> {new Date(printingBill.date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</div>
              </div>
              <table className="w-full text-left text-[10px] mb-6">
                <thead><tr className="border-y border-slate-200"><th className="py-2 font-black uppercase">Item</th><th className="py-2 font-black uppercase text-center">Qty</th><th className="py-2 font-black uppercase text-right">Rate</th><th className="py-2 font-black uppercase text-right">Total</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-3 font-bold pr-2">{printingBill.itemName}</td>
                      <td className="py-3 font-bold text-center">{printingBill.quantity}{printingBill.unit}</td>
                      <td className="py-3 font-bold text-slate-500 text-right">₹{printingBill.unitPrice.toFixed(2)}</td>
                      <td className="py-3 font-black text-right">₹{printingBill.totalCost}</td>
                    </tr>
                </tbody>
              </table>
              <div className="border-t-2 border-dashed border-slate-300 pt-3 flex justify-between items-center text-sm font-black">
                <span className="uppercase">Total Paid</span><span>₹{printingBill.totalCost.toFixed(2)}</span>
              </div>
              <p className="text-center text-[8px] font-bold text-slate-400 mt-8 uppercase tracking-widest">*** Verified Copy ***</p>
            </div>

            <div className="p-3 bg-slate-50 border-t border-slate-200 flex gap-2 shrink-0 print-hide">
              <button onClick={() => window.print()} className="flex-1 bg-slate-800 text-white py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 hover:bg-black transition-colors">
                <Printer size={14}/> Print
              </button>
              <button onClick={() => setPrintingBill(null)} className="px-4 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-lg text-[10px] font-black uppercase hover:bg-slate-100 transition-colors">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .animate-fade-in { animation: fadeIn 0.2s ease-in-out; }
        
        @media print {
          body * { visibility: hidden; }
          .print-hide { display: none !important; }
          .print-modal-wrapper { position: absolute; inset: 0; background: white; padding: 0; align-items: flex-start; justify-content: flex-start; }
          .print-modal-content { box-shadow: none; border: none; width: 100%; max-width: 100%; border-radius: 0; }
          #printable-receipt, #printable-receipt * { visibility: visible; }
          #printable-receipt { position: absolute; left: 0; top: 0; width: 100%; padding: 20px; color: black; }
        }
      `}} />
    </div>
  );
}