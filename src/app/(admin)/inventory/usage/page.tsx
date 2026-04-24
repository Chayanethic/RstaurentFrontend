"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { ArrowLeft, Package, Save, CheckCircle2, Search, Refrigerator, ChevronDown, AlertTriangle, AlertCircle, X } from "lucide-react";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function DailyUsage() {
  const router = useRouter();
  const [hotelId, setHotelId] = useState<string | null>(null);
  
  const [summary, setSummary] = useState<any>({ todaysSpend: 0, monthlySpend: 0, currentMonth: "This Month", totalValuation: 0, categories: [] });
  
  // OPTIMIZED STATE
  const [itemsCache, setItemsCache] = useState<Record<string, any[]>>({});
  const [activeCategory, setActiveCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const searchTimeout = useRef<any>(null);

  // THE TWO-WAY DRAFT STATE
  const [draftUsage, setDraftUsage] = useState<Record<string, { used: string, closing: string }>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  
  // 🚨 NEW: STOCK OVERFLOW ERROR STATE
  const [stockError, setStockError] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.push("/login");
      const res = await fetch(`${BACKEND_URL}/api/setup-hotel`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: session.user.email }) });
      const data = await res.json();
      
      if (data.hotelId) {
        setHotelId(data.hotelId);
        await fetchSummary(data.hotelId);
      }
    };
    init();
  }, [router]);

  const fetchSummary = async (id: string) => {
    const res = await fetch(`${BACKEND_URL}/api/inventory/summary?hotelId=${id}`);
    if (res.ok) setSummary(await res.json());
  };

  const fetchCategoryItems = async (cat: string, pageNum: number, search = "") => {
    if (!hotelId) return;
    const isFirstPage = pageNum === 1;
    if (isFirstPage) setIsLoading(true); else setIsFetchingMore(true);

    try {
      let url = `${BACKEND_URL}/api/inventory/items?hotelId=${hotelId}&category=${encodeURIComponent(cat)}&page=${pageNum}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;
      
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const incomingItems = data.items || data;
        setHasMore(data.hasMore || false);
        
        setItemsCache(prev => {
          const existing = isFirstPage ? [] : (prev[cat] || []);
          const newItems = incomingItems.filter((newItem: any) => !existing.some(e => e.id === newItem.id));
          return { ...prev, [cat]: [...existing, ...newItems] };
        });
      }
    } finally { setIsLoading(false); setIsFetchingMore(false); }
  };

  useEffect(() => { 
    if (hotelId && !searchQuery) { 
      if (itemsCache[activeCategory] && itemsCache[activeCategory].length > 0) return;
      setPage(1); 
      fetchCategoryItems(activeCategory, 1); 
    } 
  }, [activeCategory, hotelId, searchQuery]);

  useEffect(() => {
    if (!hotelId) return;
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    if (searchQuery) searchTimeout.current = setTimeout(() => { setPage(1); fetchCategoryItems("ALL", 1, searchQuery); }, 300); 
  }, [searchQuery]);

  const loadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchCategoryItems(searchQuery ? "ALL" : activeCategory, nextPage, searchQuery);
  };

  // 2-WAY SMART CALCULATOR (Prevents negative inputs visually)
  const handleUsedChange = (item: any, usedVal: string) => {
    const used = parseFloat(usedVal);
    const closing = !isNaN(used) ? Math.max(0, item.currentStock - used) : item.currentStock;
    setDraftUsage(prev => ({
      ...prev,
      [item.id]: { used: usedVal, closing: !isNaN(used) ? closing.toFixed(2) : "" }
    }));
  };

  const handleClosingChange = (item: any, closingVal: string) => {
    const closing = parseFloat(closingVal);
    const used = !isNaN(closing) ? Math.max(0, item.currentStock - closing) : 0;
    setDraftUsage(prev => ({
      ...prev,
      [item.id]: { closing: closingVal, used: !isNaN(closing) ? used.toFixed(2) : "" }
    }));
  };

  // 🚨 CONFIRM USAGE (WITH STRICT PRE-VALIDATION)
  const handleConfirmUsage = async () => {
    if (!hotelId) return;
    setIsSubmitting(true);
    setStockError(null);

    let validationError = null;

    const usagesPayload = Object.entries(draftUsage)
      .map(([id, data]) => {
        const used = parseFloat(data.used) || 0;
        
        // Find item in cache to check real stock
        let foundItem: any = null;
        Object.values(itemsCache).forEach(arr => {
          const match = arr.find(i => i.id === id);
          if (match) foundItem = match;
        });

        // 🚨 PRE-CHECK: If used amount is greater than system stock, TRIGGER ALERT!
        if (foundItem && used > foundItem.currentStock) {
          validationError = `Invalid! You only have ${foundItem.currentStock} ${foundItem.unit} of ${foundItem.name}. Cannot use ${used}.`;
        }

        return { id, quantityUsed: used };
      })
      .filter(u => u.quantityUsed > 0);

    if (validationError) {
      setStockError(validationError);
      setIsSubmitting(false);
      setTimeout(() => setStockError(null), 5000); // Hide error after 5s
      return;
    }

    if (usagesPayload.length === 0) {
      setIsSubmitting(false);
      return alert("No usage entered!");
    }

    try {
      const res = await fetch(`${BACKEND_URL}/api/inventory/usage`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hotelId, usages: usagesPayload })
      });

      if (res.ok) {
        setDraftUsage({});
        setShowSuccess(true);
        setItemsCache({}); // Wipe cache to refresh stock numbers
        setPage(1);
        await fetchSummary(hotelId); // 🚨 Updates Est Stock Value
        await fetchCategoryItems(activeCategory, 1);
        setTimeout(() => setShowSuccess(false), 3000);
      } else {
        const errorData = await res.json();
        setStockError(errorData.error + (errorData.itemName ? `: ${errorData.itemName}` : ""));
        setTimeout(() => setStockError(null), 5000);
      }
    } finally { setIsSubmitting(false); }
  };

  const activeDisplayItems = itemsCache[searchQuery ? "ALL" : activeCategory] || [];
  const modifiedCount = Object.keys(draftUsage).filter(id => parseFloat(draftUsage[id].used) > 0).length;

  const safeValuation = Number(summary.totalValuation) || 0;
  const safeMonthlySpend = Number(summary.monthlySpend) || 0;

  return (
    <div className="h-screen bg-[#f2f9f5] text-slate-900 font-sans flex flex-col overflow-hidden selection:bg-emerald-100 relative">
      
      {/* 🚨 BEAUTIFUL ERROR ALERT */}
      {stockError && (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50 animate-slide-up w-[90%] max-w-lg">
           <div className="bg-rose-500 text-white px-5 py-4 rounded-2xl shadow-2xl flex items-start gap-3 font-black text-sm border border-rose-400">
              <AlertCircle size={20} className="shrink-0 mt-0.5 text-rose-200"/>
              <div>
                <span className="uppercase tracking-widest text-[10px] text-rose-200 block mb-1">Stock Overflow Error</span>
                <span className="leading-tight">{stockError}</span>
              </div>
              <button onClick={() => setStockError(null)} className="ml-auto text-rose-200 hover:text-white"><X size={16}/></button>
           </div>
        </div>
      )}

      {/* HEADER METRICS */}
      <div className="bg-[#f9fdfa] border-b border-emerald-100 shrink-0 z-30 shadow-sm">
        <div className="max-w-[1400px] mx-auto px-3 sm:px-6 py-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push("/inventory")} className="w-8 h-8 rounded-full bg-emerald-50 hover:bg-emerald-100 flex items-center justify-center text-emerald-700 font-black transition-colors">&larr;</button>
            <div>
               <h1 className="text-lg sm:text-xl font-black text-emerald-950 tracking-tight flex items-center gap-2"><Refrigerator size={18}/> Closing Stock</h1>
               <p className="text-[9px] sm:text-[10px] font-bold text-emerald-600/70 uppercase tracking-widest mt-0.5">Log kitchen usage fast</p>
            </div>
          </div>
          
          <div className="flex gap-2 w-full sm:w-auto items-center overflow-x-auto custom-scrollbar pb-1 sm:pb-0">
            <div className="shrink-0 flex items-center gap-2 bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-lg shadow-sm">
              <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">Est. Stock Value</span>
              <span className="text-sm font-black text-emerald-800">₹{Math.floor(safeValuation)}</span>
            </div>
            <div className="shrink-0 flex items-center gap-2 bg-white border border-emerald-100 px-3 py-1.5 rounded-lg shadow-sm">
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest max-w-[80px] truncate">{summary.currentMonth} Import</span>
              <span className="text-sm font-black text-slate-800">₹{Math.floor(safeMonthlySpend)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden max-w-[1400px] mx-auto w-full relative">
        
        {/* CATEGORY TABS */}
        <aside className="w-full lg:w-56 bg-[#f9fdfa] border-b lg:border-b-0 lg:border-r border-emerald-100 flex shrink-0 z-10">
          <div className="flex lg:flex-col overflow-x-auto lg:overflow-y-auto w-full custom-scrollbar p-2 lg:p-3 gap-2 lg:gap-1.5 whitespace-nowrap lg:whitespace-normal">
             <button onClick={() => { setActiveCategory("ALL"); setSearchQuery(""); }} className={`shrink-0 lg:w-full flex items-center gap-2 px-3 py-1.5 lg:p-2.5 rounded-lg transition-all ${activeCategory === "ALL" && !searchQuery ? 'bg-emerald-100/50 border border-emerald-200' : 'hover:bg-emerald-50/50 border border-transparent'}`}>
                <Package size={14} className={activeCategory === "ALL" && !searchQuery ? "text-emerald-700" : "text-emerald-600/60"} /> 
                <span className={`text-[10px] lg:text-xs ${activeCategory === "ALL" && !searchQuery ? 'font-black text-emerald-950' : 'font-bold text-emerald-800/70'}`}>All Items</span>
             </button>
             <div className="hidden lg:block my-1 border-t border-emerald-50 mx-2"></div>
             {summary.categories.map((cat: any) => {
               const isActive = activeCategory === cat.category && !searchQuery;
               return (
                 <button key={cat.category} onClick={() => { setActiveCategory(cat.category); setSearchQuery(""); }} className={`shrink-0 lg:w-full flex items-center justify-between px-3 py-1.5 lg:p-2.5 rounded-lg transition-all ${isActive ? 'bg-white border border-emerald-200 shadow-sm' : 'hover:bg-emerald-50/50 border border-transparent'}`}>
                    <span className={`text-[10px] lg:text-xs truncate lg:pr-2 ${isActive ? 'font-black text-emerald-950' : 'font-bold text-emerald-800/70'}`}>{cat.category}</span>
                 </button>
               )
             })}
          </div>
        </aside>

        {/* MAIN SPREADSHEET */}
        <main className="flex-1 bg-[#f2f9f5]/50 flex flex-col h-full overflow-hidden w-full relative">
          <div className="p-3 lg:p-4 flex gap-3 shrink-0 border-b border-emerald-50">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-600/50" size={14} />
              <input type="text" placeholder="Search ingredient..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full pl-9 pr-4 py-2 bg-white border border-emerald-100 rounded-xl text-xs font-bold text-emerald-900 focus:border-emerald-500 focus:outline-none shadow-sm" />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 lg:p-4 custom-scrollbar pb-32">
            {isLoading ? (
               <div className="flex justify-center mt-20"><div className="w-6 h-6 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin"></div></div>
            ) : activeDisplayItems.length === 0 ? (
               <div className="mt-10 text-center p-8 bg-white border border-emerald-100 rounded-2xl max-w-sm mx-auto"><AlertTriangle size={24} className="mx-auto mb-2 text-emerald-200"/><p className="text-xs font-bold text-emerald-600/70">No items found.</p></div>
            ) : (
               <div className="bg-white rounded-xl shadow-sm border border-emerald-100 overflow-hidden">
                 
                 {/* COMPACT EXCEL-LIKE HEADER */}
                 <div className="grid grid-cols-12 gap-2 p-2 px-3 border-b border-emerald-200 bg-[#f9fdfa] text-[9px] font-black text-emerald-600/70 uppercase tracking-widest hidden md:grid">
                    <div className="col-span-5">Ingredient Name</div>
                    <div className="col-span-2 text-center">System Stock</div>
                    <div className="col-span-5 grid grid-cols-2 gap-3 text-center">
                       <div className="text-rose-500">Amount Used</div>
                       <div className="text-emerald-600">Left (Closing)</div>
                    </div>
                 </div>

                 {/* ULTRA COMPACT ROWS */}
                 <div className="divide-y divide-emerald-50 animate-fade-in">
                    {activeDisplayItems.map(item => {
                       const draft = draftUsage[item.id] || { used: "", closing: "" };
                       // 🚨 Visual flag if user types too much (Turns box red instantly!)
                       const isError = parseFloat(draft.used) > item.currentStock;

                       return (
                         <div key={item.id} className={`grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-2 px-3 py-2 items-center transition-colors ${isError ? 'bg-rose-50/50' : 'hover:bg-emerald-50/50'}`}>
                            
                            <div className="col-span-1 md:col-span-5 flex flex-col justify-center">
                               <span className="text-[8px] font-black text-emerald-600/50 uppercase tracking-widest leading-none mb-0.5">{item.category}</span>
                               <span className={`text-xs font-black leading-tight truncate ${isError ? 'text-rose-900' : 'text-emerald-950'}`}>{item.name}</span>
                            </div>
                            
                            {/* STATIC SYSTEM STOCK (Never changes until Save is pressed) */}
                            <div className="col-span-1 md:col-span-2 flex items-center md:justify-center gap-2 mb-1 md:mb-0">
                               <span className="md:hidden text-[9px] font-black text-emerald-600/60 uppercase tracking-widest">System Stock:</span>
                               <span className={`text-xs font-black bg-emerald-50 px-2 py-0.5 rounded border shadow-sm ${isError ? 'text-rose-600 border-rose-200' : 'text-emerald-800 border-emerald-100'}`}>{item.currentStock.toFixed(1)} <span className="text-[9px]">{item.unit}</span></span>
                            </div>

                            <div className="col-span-1 md:col-span-5 grid grid-cols-2 gap-2 sm:gap-3">
                               <div className="relative flex items-center">
                                  <span className="md:hidden block text-[9px] font-black text-rose-500 uppercase tracking-widest w-16">Used:</span>
                                  <input 
                                    type="number" step="0.01" placeholder={`0 ${item.unit}`}
                                    value={draft.used} onChange={e => handleUsedChange(item, e.target.value)}
                                    className={`w-full rounded-lg px-2 py-1.5 text-xs font-black outline-none focus:bg-white shadow-inner text-center transition-all h-8 ${isError ? 'bg-rose-100 border-2 border-rose-500 text-rose-900' : 'bg-rose-50/50 border border-rose-200 text-rose-700 focus:border-rose-500'}`} 
                                  />
                               </div>
                               <div className="relative flex items-center">
                                  <span className="md:hidden block text-[9px] font-black text-emerald-600 uppercase tracking-widest w-16">Closing:</span>
                                  <input 
                                    type="number" step="0.01" placeholder={`0 ${item.unit}`}
                                    value={draft.closing} onChange={e => handleClosingChange(item, e.target.value)}
                                    className="w-full bg-emerald-50/50 border border-emerald-200 rounded-lg px-2 py-1.5 text-xs font-black text-emerald-800 outline-none focus:bg-white focus:border-emerald-500 shadow-inner text-center transition-all h-8" 
                                  />
                               </div>
                            </div>

                         </div>
                       )
                    })}
                 </div>
               </div>
            )}

            {/* LOAD MORE BUTTON */}
            {!isLoading && hasMore && (
              <div className="mt-4 flex justify-center">
                <button onClick={loadMore} disabled={isFetchingMore} className="bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50 px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm flex items-center gap-2">
                  {isFetchingMore ? <div className="w-3 h-3 border-2 border-emerald-300 border-t-emerald-600 rounded-full animate-spin"></div> : <ChevronDown size={14}/>} Load More
                </button>
              </div>
            )}
          </div>
          
          {/* --- FLOATING SAVE BUTTON --- */}
          {modifiedCount > 0 && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40 w-[90%] max-w-sm animate-slide-up">
              <div className="bg-emerald-900 text-white p-2.5 px-4 rounded-xl shadow-2xl flex items-center justify-between border border-emerald-700">
                <div className="flex flex-col">
                  <span className="font-black text-sm">{modifiedCount} Items Ready</span>
                  <span className="text-[9px] font-bold text-emerald-300 uppercase tracking-widest">Unsaved usage</span>
                </div>
                <button onClick={handleConfirmUsage} disabled={isSubmitting || stockError !== null} className="px-4 py-2 rounded-lg text-xs font-black text-emerald-900 bg-emerald-400 hover:bg-emerald-300 active:scale-95 transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-50 disabled:bg-slate-300 disabled:text-slate-500">
                  {isSubmitting ? "Saving..." : <><Save size={14}/> Save Database</>}
                </button>
              </div>
            </div>
          )}

          {/* SUCCESS NOTIFICATION */}
          {showSuccess && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 animate-fade-in">
               <div className="bg-emerald-500 text-white px-5 py-2.5 rounded-full shadow-lg flex items-center gap-2 font-black text-xs uppercase tracking-widest border border-emerald-400">
                  <CheckCircle2 size={16}/> Stock Updated
               </div>
            </div>
          )}

        </main>
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .animate-fade-in { animation: fadeIn 0.2s ease-in-out; } 
        .animate-slide-up { animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
      `}} />
    </div>
  );
}