"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { ArrowLeft, TrendingUp, Receipt, CalendarDays, Box, Truck, BarChart3, AlertTriangle, Users } from "lucide-react";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function InventoryAnalytics() {
  const router = useRouter();
  const [hotelId, setHotelId] = useState<string | null>(null);
  
  // Get current month formatted as YYYY-MM
  const getCurrentMonth = () => new Date().toISOString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonth());
  
  const [analytics, setAnalytics] = useState<{ monthlySpend: number, topCostItems: any[], supplierStats: any[], recentBills: any[] }>({
    monthlySpend: 0,
    topCostItems: [],
    supplierStats: [],
    recentBills: []
  });
  
  const [isLoading, setIsLoading] = useState(true);
  const [isFetchingNewDate, setIsFetchingNewDate] = useState(false);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.push("/login");
      
      const res = await fetch(`${BACKEND_URL}/api/setup-hotel`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: session.user.email }) });
      const data = await res.json();
      if (data.hotelId) {
        setHotelId(data.hotelId);
        fetchAnalytics(data.hotelId, getCurrentMonth());
      }
    };
    init();
  }, [router]);

  const fetchAnalytics = async (id: string, month: string) => {
    setIsFetchingNewDate(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/inventory/analytics?hotelId=${id}&month=${month}`);
      if (res.ok) {
        const data = await res.json();
        setAnalytics(data);
      }
    } finally {
      setIsLoading(false);
      setIsFetchingNewDate(false);
    }
  };

  useEffect(() => {
    if (hotelId && selectedMonth) fetchAnalytics(hotelId, selectedMonth);
  }, [selectedMonth, hotelId]);

  const maxItemCost = analytics.topCostItems.length > 0 ? Math.max(...analytics.topCostItems.map((i: any) => i.totalCost)) : 1;
  const maxSupplierCost = analytics.supplierStats.length > 0 ? Math.max(...analytics.supplierStats.map((i: any) => i.totalCost)) : 1;

  // Format month for display (e.g., "April 2026")
  const displayMonthName = new Date(selectedMonth + "-01").toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  if (isLoading) return (
    <div className="h-screen flex flex-col items-center justify-center bg-[#f4f7fb] text-sm font-bold text-slate-500">
      <div className="w-10 h-10 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
      Loading Monthly Ledger...
    </div>
  );

  return (
    <div className="h-screen bg-[#f4f7fb] text-slate-900 font-sans flex flex-col overflow-hidden selection:bg-indigo-100">
      
      {/* --- TOP NAVIGATION & MONTH PICKER --- */}
      <div className="bg-[#ffffff] border-b border-slate-200 shrink-0 z-30 shadow-sm relative">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-4">
            <button onClick={() => router.push("/inventory")} className="w-10 h-10 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 font-black transition-all active:scale-95 shadow-sm">
              <ArrowLeft size={18} />
            </button>
            <div className="flex flex-col">
              <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                 <BarChart3 size={20} className="text-indigo-600"/> Monthly Reports
              </h1>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Katchamal & Vendors</p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            {/* 🚨 THE MONTH FILTER */}
            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 shadow-inner flex-1 sm:flex-none hover:border-indigo-300 transition-colors">
               <CalendarDays size={16} className="text-indigo-500 mr-2" />
               <input 
                 type="month" 
                 value={selectedMonth} 
                 onChange={(e) => setSelectedMonth(e.target.value)}
                 className="bg-transparent text-sm font-black text-slate-700 outline-none w-full sm:w-auto cursor-pointer uppercase tracking-wider"
               />
            </div>
            <div className="bg-rose-50 border border-rose-200 px-5 py-2 rounded-xl flex flex-col items-end shadow-sm shrink-0">
              <span className="text-[9px] font-black text-rose-500 uppercase tracking-widest">Monthly Expense</span>
              <span className="text-base font-black text-rose-700 leading-none transition-all">₹{Math.floor(analytics.monthlySpend)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* --- MAIN DASHBOARD WORKSPACE --- */}
      <div className="flex-1 overflow-y-auto p-4 lg:p-6 custom-scrollbar w-full max-w-[1600px] mx-auto relative">
        
        {isFetchingNewDate && (
          <div className="absolute inset-0 bg-[#f4f7fb]/60 backdrop-blur-sm z-20 flex flex-col items-center justify-center">
             <div className="w-8 h-8 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin"></div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in pb-[100px]">
          
          {/* COLUMN 1: Top Raw Materials (Katchamal) */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-[1.5rem] shadow-sm border border-slate-200 p-6 h-full">
              <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                <TrendingUp size={16} className="text-rose-500"/> Most Expensive Items
              </h2>
              
              {analytics.topCostItems.length === 0 ? (
                <div className="text-center py-10">
                   <Box size={32} className="mx-auto text-slate-200 mb-3"/>
                   <p className="text-xs font-bold text-slate-400">No purchases in {displayMonthName}.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {analytics.topCostItems.map((item: any, idx: number) => {
                    const percentage = (item.totalCost / maxItemCost) * 100;
                    return (
                      <div key={idx} className="group">
                        <div className="flex justify-between items-end mb-1.5">
                          <span className="text-sm font-black text-slate-800 truncate pr-2">{item.name}</span>
                          <span className="text-xs font-black text-rose-600 shrink-0">₹{Math.floor(item.totalCost)}</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden flex">
                          <div className="h-full bg-gradient-to-r from-rose-400 to-rose-600 rounded-full transition-all duration-1000 ease-out" style={{ width: `${percentage}%` }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* COLUMN 2: Vendor / Supplier Leaderboard */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-[1.5rem] shadow-sm border border-slate-200 p-6 h-full">
              <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                <Users size={16} className="text-indigo-500"/> Top Suppliers / Vendors
              </h2>
              
              {analytics.supplierStats.length === 0 ? (
                <div className="text-center py-10">
                   <Truck size={32} className="mx-auto text-slate-200 mb-3"/>
                   <p className="text-xs font-bold text-slate-400">No vendors paid in {displayMonthName}.</p>
                </div>
              ) : (
                <div className="space-y-5">
                  {analytics.supplierStats.map((vendor: any, idx: number) => {
                    const percentage = (vendor.totalCost / maxSupplierCost) * 100;
                    return (
                      <div key={idx} className="group">
                        <div className="flex justify-between items-end mb-1.5">
                          <div className="flex flex-col truncate pr-2">
                             <span className="text-sm font-black text-slate-800 truncate">{vendor.supplier}</span>
                             <span className="text-[9px] font-bold text-slate-400 uppercase">{vendor.billCount} Bills Logged</span>
                          </div>
                          <span className="text-sm font-black text-indigo-600 shrink-0">₹{Math.floor(vendor.totalCost)}</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden flex">
                          <div className="h-full bg-gradient-to-r from-indigo-400 to-indigo-600 rounded-full transition-all duration-1000 ease-out" style={{ width: `${percentage}%` }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* COLUMN 3: Monthly Ledger / All Bills */}
          <div className="lg:col-span-4 bg-white rounded-[1.5rem] shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[calc(100vh-160px)]">
            <div className="p-5 border-b border-slate-100 bg-slate-50/50 shrink-0 flex justify-between items-center">
              <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Receipt size={16} className="text-emerald-500"/> Full Bill Ledger
              </h2>
              <span className="text-[10px] font-bold bg-white border border-slate-200 px-2 py-0.5 rounded shadow-sm text-slate-500">{analytics.recentBills.length} Entries</span>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar p-2 sm:p-4">
              <div className="space-y-3">
                 {analytics.recentBills.length === 0 ? (
                    <div className="p-10 text-center">
                      <AlertTriangle size={32} className="mx-auto text-slate-200 mb-3"/>
                      <p className="text-xs font-bold text-slate-400">No data found.</p>
                    </div>
                  ) : (
                    analytics.recentBills.map((bill: any, idx: number) => (
                      <div key={idx} className="bg-slate-50 border border-slate-100 rounded-xl p-3 flex justify-between items-center hover:border-slate-200 transition-colors">
                         <div className="flex flex-col">
                            <span className="text-[10px] font-bold text-slate-400 mb-1">{new Date(bill.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} • {new Date(bill.date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                            <span className="text-sm font-black text-slate-900 leading-none">{bill.itemName}</span>
                            <div className="flex items-center gap-2 mt-1.5">
                               <span className="text-[9px] font-black uppercase text-emerald-600 bg-emerald-50 border border-emerald-100 px-1.5 rounded">+{bill.quantity} {bill.unit}</span>
                               <span className="text-[9px] font-bold text-slate-500 truncate max-w-[100px]">{bill.supplier}</span>
                            </div>
                         </div>
                         <div className="text-right">
                            <span className="text-sm font-black text-rose-600 block">₹{Math.floor(bill.totalCost)}</span>
                         </div>
                      </div>
                    ))
                  )}
              </div>
            </div>
          </div>

        </div>
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .animate-fade-in { animation: fadeIn 0.2s ease-in-out; }
      `}} />
    </div>
  );
}