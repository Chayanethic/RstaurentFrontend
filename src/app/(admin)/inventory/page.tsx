"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { Search, Plus, TrendingDown, Edit2, Trash2, X, Activity, Package, AlertTriangle, Receipt, Save, Calendar, Printer, ChevronDown, CheckCircle2, Skull, BarChart3 } from "lucide-react";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function EmeraldInventory() {
  const router = useRouter();
  const [hotelId, setHotelId] = useState<string | null>(null);
  const [hotelInfo, setHotelInfo] = useState<any>(null);
  
  // STATE
  const [summary, setSummary] = useState<any>({ todaysSpend: 0, monthlySpend: 0, monthlyLoss: 0, currentMonth: "This Month", lowStockCount: 0, categories: [] });
  const [itemsCache, setItemsCache] = useState<Record<string, any[]>>({});
  
  // PAGINATION
  const [activeCategory, setActiveCategory] = useState<string>("LOW_STOCK");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetchingItems, setIsFetchingItems] = useState(false);

  const searchTimeout = useRef<any>(null);
  const adjustTimeouts = useRef<Record<string, NodeJS.Timeout>>({});

  // FORDO (DRAFT BILL) STATE
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [invoiceSupplier, setInvoiceSupplier] = useState("");
  const [invoiceItems, setInvoiceItems] = useState<any[]>([]);
  const [isSubmittingInvoice, setIsSubmittingInvoice] = useState(false);
  const [savedInvoice, setSavedInvoice] = useState<any>(null);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  
  const [formData, setFormData] = useState({ name: "", category: "Vegetables", customCategory: "", unit: "kg", quantity: "", unitPrice: "", totalCost: "", lowStockAlert: "5" });

  // 🚨 NEW EDIT/WASTAGE MODAL STATE
  const [actionItem, setActionItem] = useState<any>(null);
  const [actionTab, setActionTab] = useState<'EDIT' | 'WASTAGE'>('WASTAGE');
  const [wastageForm, setWastageForm] = useState({ quantity: "", reason: "" });

  // 🚨 WASTAGE ROOM STATE
  const [isWastageRoomOpen, setIsWastageRoomOpen] = useState(false);
  const [wastageLogs, setWastageLogs] = useState<any[]>([]);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.push("/login");
      const res = await fetch(`${BACKEND_URL}/api/setup-hotel`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: session.user.email }) });
      const data = await res.json();
      
      if (data.hotelId) {
        setHotelId(data.hotelId);
        fetch(`${BACKEND_URL}/api/hotel?hotelId=${data.hotelId}`).then(r => r.json()).then(hData => setHotelInfo(hData)).catch(() => setHotelInfo({ name: "My Restaurant" }));
        await fetchSummary(data.hotelId);
      }
    };
    init();
  }, [router]);

  const fetchSummary = async (id: string) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/inventory/summary?hotelId=${id}`);
      if (res.ok) {
        const data = await res.json();
        setSummary(data);
        if (data.lowStockCount === 0 && activeCategory === "LOW_STOCK") setActiveCategory("ALL");
      }
    } finally { setIsLoading(false); }
  };

  const fetchCategoryItems = async (cat: string, pageNum: number, search = "") => {
    if (!hotelId) return;
    const isFirstPage = pageNum === 1;
    if (isFirstPage) setIsFetchingItems(true); else setIsFetchingMore(true);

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
    } finally { setIsFetchingItems(false); setIsFetchingMore(false); }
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

  const loadMore = () => { const nextPage = page + 1; setPage(nextPage); fetchCategoryItems(searchQuery ? "ALL" : activeCategory, nextPage, searchQuery); };

  // SMART AUTOCOMPLETE & BILL MATH
  useEffect(() => {
    if (formData.name.length > 1 && showSuggestions && hotelId) {
      const timer = setTimeout(async () => {
        const res = await fetch(`${BACKEND_URL}/api/inventory/items?hotelId=${hotelId}&search=${formData.name}`);
        if (res.ok) { const data = await res.json(); setSuggestions(data.items || data); }
      }, 200);
      return () => clearTimeout(timer);
    } else { setSuggestions([]); }
  }, [formData.name, showSuggestions, hotelId]);

  const handleSelectSuggestion = (item: any) => { setFormData({ ...formData, name: item.name, category: item.category, unit: item.unit, lowStockAlert: item.lowStockAlert.toString(), unitPrice: item.lastUnitPrice ? item.lastUnitPrice.toString() : "" }); setIsCustomCategory(false); setShowSuggestions(false); };

  const handleQtyChange = (val: string) => { const qty = parseFloat(val) || 0; const up = parseFloat(formData.unitPrice) || 0; setFormData({ ...formData, quantity: val, totalCost: qty > 0 && up > 0 ? (qty * up).toFixed(2) : formData.totalCost }); };
  const handleUnitPriceChange = (val: string) => { const up = parseFloat(val) || 0; const qty = parseFloat(formData.quantity) || 0; setFormData({ ...formData, unitPrice: val, totalCost: qty > 0 ? (up * qty).toFixed(2) : "" }); };
  const handleTotalCostChange = (val: string) => { const tc = parseFloat(val) || 0; const qty = parseFloat(formData.quantity) || 0; setFormData({ ...formData, totalCost: val, unitPrice: qty > 0 ? (tc / qty).toFixed(2) : "" }); };

  const handleAddItemToFordo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.quantity || !formData.totalCost) return;
    const qty = parseFloat(formData.quantity); const total = parseFloat(formData.totalCost); const unitPrice = total / qty; 
    const newItem = { id: Math.random().toString(), name: formData.name, category: isCustomCategory ? formData.customCategory : formData.category, unit: formData.unit, quantityAdded: qty, totalCost: total, unitPrice: unitPrice, lowStockAlert: parseFloat(formData.lowStockAlert) || 5 };
    setInvoiceItems([...invoiceItems, newItem]); setFormData({ ...formData, name: "", quantity: "", unitPrice: "", totalCost: "" });
  };

  const handleRemoveFromFordo = (idToRemove: string) => {
    setInvoiceItems(invoiceItems.filter(i => i.id !== idToRemove));
  };

  const handleConfirmFordo = async () => {
    if (!hotelId || invoiceItems.length === 0) return;
    setIsSubmittingInvoice(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/inventory/invoice`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hotelId, supplier: invoiceSupplier || "Local Market", items: invoiceItems }) });
      if (res.ok) {
        setSavedInvoice({ supplier: invoiceSupplier || "Local Market", date: new Date(), items: [...invoiceItems], totalAmount: invoiceItems.reduce((sum, item) => sum + item.totalCost, 0) });
        setIsInvoiceModalOpen(false); setInvoiceItems([]); setInvoiceSupplier(""); setItemsCache({}); setPage(1);
        await fetchSummary(hotelId); await fetchCategoryItems(activeCategory, 1);
      } else alert("Failed to save bill.");
    } finally { setIsSubmittingInvoice(false); }
  };

  const openActionModal = (item: any) => {
    setActionItem(item);
    setWastageForm({ quantity: "", reason: "" });
    setActionTab('WASTAGE');
  };

  const handleReportWastage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hotelId || !actionItem) return;
    setIsSubmittingInvoice(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/inventory/wastage`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hotelId, inventoryItemId: actionItem.id, quantity: parseFloat(wastageForm.quantity), reason: wastageForm.reason || "Expired/Bad" })
      });
      if (res.ok) {
        setActionItem(null); setItemsCache({}); setPage(1);
        await fetchSummary(hotelId); await fetchCategoryItems(activeCategory, 1);
      }
    } finally { setIsSubmittingInvoice(false); }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingInvoice(true);
    try {
      await fetch(`${BACKEND_URL}/api/inventory`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: actionItem.id, name: actionItem.name, category: actionItem.category, unit: actionItem.unit, lowStockAlert: parseFloat(actionItem.lowStockAlert) }) });
      setActionItem(null); setItemsCache({}); setPage(1);
      await fetchSummary(hotelId!); await fetchCategoryItems(activeCategory, 1);
    } finally { setIsSubmittingInvoice(false); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Permanently delete ${name}?`)) return;
    const cacheKey = searchQuery ? "ALL" : activeCategory;
    setItemsCache(prev => ({ ...prev, [cacheKey]: prev[cacheKey].filter(i => i.id !== id) }));
    await fetch(`${BACKEND_URL}/api/inventory?id=${id}`, { method: "DELETE" });
    fetchSummary(hotelId!);
  };

  const openWastageRoom = async () => {
    setIsWastageRoomOpen(true);
    const res = await fetch(`${BACKEND_URL}/api/inventory/wastage?hotelId=${hotelId}`);
    if (res.ok) setWastageLogs(await res.json());
  };

  const cleanWastageRoom = async () => {
    if (!confirm("This will permanently clear all expiration records. Continue?")) return;
    await fetch(`${BACKEND_URL}/api/inventory/wastage/clean?hotelId=${hotelId}`, { method: "DELETE" });
    setWastageLogs([]); fetchSummary(hotelId!);
  };

  const activeDisplayItems = itemsCache[searchQuery ? "ALL" : activeCategory] || [];
  const totalFordoAmount = invoiceItems.reduce((sum, item) => sum + item.totalCost, 0);

  if (isLoading) return <div className="min-h-screen flex items-center justify-center bg-[#f2f9f5]"><div className="w-8 h-8 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin"></div></div>;

  return (
    <div className="h-screen bg-[#f2f9f5] text-slate-900 font-sans flex flex-col overflow-hidden selection:bg-emerald-100">
      
      {/* HEADER METRICS */}
      <div className="bg-[#f9fdfa] border-b border-emerald-100 shrink-0 z-30 shadow-sm print-hide">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-6 py-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex items-center justify-between w-full sm:w-auto">
            <div className="flex items-center gap-3">
              <button onClick={() => router.push("/dashboard")} className="w-8 h-8 rounded-full bg-emerald-50 hover:bg-emerald-100 flex items-center justify-center text-emerald-700 font-black transition-colors">&larr;</button>
              <h1 className="text-lg sm:text-xl font-black text-emerald-950 tracking-tight">Store Room</h1>
            </div>
            
            {/* 🚨 RESPONSIVE MOBILE BUTTONS */}
            <div className="sm:hidden flex items-center gap-2">
              <button onClick={() => router.push("/inventory/reports")} className="bg-white border border-emerald-200 text-emerald-700 p-2 rounded-lg text-xs font-black shadow-sm">
                <BarChart3 size={16}/>
              </button>
              <button onClick={() => router.push("/inventory/usage")} className="bg-white border border-emerald-200 text-emerald-700 p-2 rounded-lg text-xs font-black shadow-sm">
                <TrendingDown size={16}/>
              </button>
              <button onClick={() => setIsInvoiceModalOpen(true)} className="bg-emerald-600 text-white p-2 rounded-lg text-xs font-black shadow-md">
                <Plus size={16}/>
              </button>
            </div>
          </div>
          
          <div className="flex gap-2 w-full sm:w-auto items-center overflow-x-auto custom-scrollbar pb-1 sm:pb-0">
            <div className="shrink-0 flex items-center gap-2 bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-lg">
              <span className="text-[10px] font-black text-emerald-600 uppercase truncate max-w-[60px]">{summary.currentMonth}</span>
              <span className="text-sm font-black text-emerald-800">₹{Math.floor(summary.monthlySpend)}</span>
            </div>
            {/* WASTAGE / LOSS TRACKER IN HEADER */}
            <button onClick={openWastageRoom} className="shrink-0 flex items-center gap-2 bg-rose-50 border border-rose-100 px-3 py-1.5 rounded-lg hover:bg-rose-100 transition-colors cursor-pointer group">
              <span className="text-[10px] font-black text-rose-500 uppercase flex items-center gap-1 group-hover:text-rose-700"><Skull size={12}/> Loss</span>
              <span className="text-sm font-black text-rose-700">₹{Math.floor(summary.monthlyLoss)}</span>
            </button>
            
            {/* 🚨 RESPONSIVE DESKTOP BUTTONS */}
            <button onClick={() => router.push("/inventory/reports")} className="hidden sm:flex bg-white border border-emerald-200 hover:border-emerald-300 text-emerald-800 px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all shadow-sm shrink-0 items-center gap-2 h-full">
              <BarChart3 size={16} /> Reports
            </button>
            <button onClick={() => router.push("/inventory/usage")} className="hidden sm:flex bg-white border border-emerald-200 hover:border-emerald-300 text-emerald-800 px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all shadow-sm shrink-0 items-center gap-2 h-full">
              <TrendingDown size={16} /> Log Usage
            </button>
            <button onClick={() => setIsInvoiceModalOpen(true)} className="hidden sm:flex bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all shadow-md shrink-0 flex items-center gap-2 h-full">
              <Plus size={16} /> Add Katchamal
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden max-w-[1600px] mx-auto w-full print-hide">
        <aside className="w-full lg:w-56 bg-[#f9fdfa] border-b lg:border-b-0 lg:border-r border-emerald-100 flex shrink-0 z-10">
          <div className="flex lg:flex-col overflow-x-auto lg:overflow-y-auto w-full custom-scrollbar p-2 lg:p-3 gap-2 lg:gap-1.5 items-center lg:items-stretch whitespace-nowrap lg:whitespace-normal">
             <button onClick={() => { setActiveCategory("ALL"); setSearchQuery(""); }} className={`shrink-0 lg:w-full flex items-center gap-2 px-4 py-2 lg:p-2.5 rounded-xl ${activeCategory === "ALL" && !searchQuery ? 'bg-emerald-100/50 border border-emerald-200' : 'hover:bg-emerald-50/50 border border-transparent'}`}>
                <Package size={14} className={activeCategory === "ALL" && !searchQuery ? "text-emerald-700" : "text-emerald-600/60"} /> 
                <span className={`text-[11px] lg:text-xs ${activeCategory === "ALL" && !searchQuery ? 'font-black text-emerald-950' : 'font-bold text-emerald-800/70'}`}>All Items</span>
             </button>
             <button onClick={() => { setActiveCategory("LOW_STOCK"); setSearchQuery(""); }} className={`shrink-0 lg:w-full flex items-center gap-2 px-4 py-2 lg:p-2.5 rounded-xl ${activeCategory === "LOW_STOCK" && !searchQuery ? 'bg-rose-50 border border-rose-200' : 'hover:bg-emerald-50/50 border border-transparent'}`}>
                <Activity size={14} className={activeCategory === "LOW_STOCK" && !searchQuery ? "text-rose-600" : "text-emerald-600/60"} /> 
                <span className={`text-[11px] lg:text-xs ${activeCategory === "LOW_STOCK" && !searchQuery ? 'font-black text-rose-900' : 'font-bold text-emerald-800/70'}`}>Low Stock</span>
                {summary.lowStockCount > 0 && <span className="ml-auto text-[9px] font-black text-white bg-rose-500 px-1.5 py-0.5 rounded-full">{summary.lowStockCount}</span>}
             </button>
             <div className="hidden lg:block my-2 border-t border-emerald-50 mx-2"></div>
             {summary.categories.map((cat: any) => {
               const isActive = activeCategory === cat.category && !searchQuery;
               return (
                 <button key={cat.category} onClick={() => { setActiveCategory(cat.category); setSearchQuery(""); }} className={`shrink-0 lg:w-full flex items-center justify-between px-4 py-2 lg:p-2.5 rounded-xl ${isActive ? 'bg-white border border-emerald-200 shadow-sm' : 'hover:bg-emerald-50/50 border border-transparent'}`}>
                    <span className={`text-[11px] lg:text-xs truncate lg:pr-2 ${isActive ? 'font-black text-emerald-950' : 'font-bold text-emerald-800/70'}`}>{cat.category}</span>
                 </button>
               )
             })}
          </div>
        </aside>

        <main className="flex-1 bg-[#f2f9f5]/50 flex flex-col h-full overflow-hidden w-full relative">
          <div className="bg-[#f9fdfa] border-b border-emerald-100 p-3 lg:p-4 flex gap-3 shrink-0 shadow-sm">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-600/50" size={14} />
              <input type="text" placeholder="Search items..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full pl-9 pr-4 py-2 bg-white border border-emerald-100 rounded-xl text-xs font-bold text-emerald-900 focus:border-emerald-500 focus:outline-none shadow-sm" />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 lg:p-5 custom-scrollbar pb-20">
            {isFetchingItems ? (
              <div className="h-full flex flex-col items-center justify-center text-emerald-600/60"><div className="w-6 h-6 border-2 border-emerald-200 border-t-emerald-600 rounded-full animate-spin"></div></div>
            ) : activeDisplayItems.length === 0 ? (
              <div className="mt-10 text-center p-8 bg-white border border-emerald-100 rounded-2xl max-w-sm mx-auto"><AlertTriangle size={32} className="mx-auto mb-2 text-emerald-200"/><p className="text-xs font-bold text-emerald-600/70">No items found.</p></div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 gap-2 lg:gap-3 animate-fade-in">
                  {activeDisplayItems.map((item: any) => {
                    const isLow = item.currentStock <= item.lowStockAlert;
                    const lastPrice = item.lastUnitPrice || 0;
                    return (
                      <div key={item.id} className={`bg-white rounded-xl p-3 flex flex-col justify-between shadow-sm border transition-all relative group ${isLow ? 'border-rose-200 bg-rose-50/30' : 'border-emerald-100 hover:border-emerald-300'}`}>
                        <div className="absolute top-2 right-2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => openActionModal(item)} className="bg-white border border-emerald-100 text-emerald-600 p-1.5 rounded-md hover:bg-emerald-50 shadow-sm"><Edit2 size={12}/></button>
                          <button onClick={() => handleDelete(item.id, item.name)} className="bg-white border border-rose-100 text-rose-500 p-1.5 rounded-md hover:bg-rose-50 shadow-sm"><Trash2 size={12}/></button>
                        </div>
                        
                        <div className="mb-2">
                          <span className="bg-emerald-50/80 px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest text-emerald-700/70 truncate max-w-[60px] inline-block mb-1">{item.category}</span>
                          <h3 className="font-black text-sm text-emerald-950 leading-tight line-clamp-2 pr-4">{item.name}</h3>
                          {isLow && <span className="text-[8px] font-black text-rose-500 flex items-center gap-0.5 mt-1 uppercase"><TrendingDown size={10}/> Restock Alert</span>}
                        </div>

                        <div className="mt-auto border-t border-emerald-50 pt-2 flex items-end justify-between">
                          <div>
                            <p className="text-[9px] font-black text-emerald-600/50 uppercase tracking-widest mb-0.5">Stock</p>
                            <p className={`text-base font-black leading-none ${isLow ? 'text-rose-600' : 'text-emerald-950'}`}>{item.currentStock.toFixed(1)}<span className="text-[10px] ml-0.5 font-bold text-emerald-600/70">{item.unit}</span></p>
                          </div>
                          <div className="text-right">
                             <p className="text-[9px] font-black text-emerald-600/50 uppercase tracking-widest mb-0.5">Value</p>
                             <p className="text-xs font-black text-emerald-800 leading-none">₹{Math.floor(item.currentStock * lastPrice)}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {hasMore && (
                  <div className="mt-6 flex justify-center">
                    <button onClick={loadMore} disabled={isFetchingMore} className="bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50 px-6 py-2.5 rounded-full text-xs font-black uppercase tracking-widest shadow-sm flex items-center gap-2">
                      {isFetchingMore ? <div className="w-3 h-3 border-2 border-emerald-300 border-t-emerald-600 rounded-full animate-spin"></div> : <ChevronDown size={14}/>} Loading...
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </main>
      </div>

      {/* 🚨 WASTAGE / EDIT MODAL */}
      {actionItem && (
        <div className="fixed inset-0 bg-emerald-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in print-hide">
          <div className="bg-white rounded-3xl shadow-2xl border border-emerald-200 w-full max-w-sm overflow-hidden animate-slide-up">
            <div className="p-5 border-b border-emerald-50 flex justify-between items-center bg-[#f9fdfa]">
              <h2 className="font-black text-lg text-emerald-950 truncate max-w-[200px]">{actionItem.name}</h2>
              <button onClick={() => setActionItem(null)} className="w-8 h-8 rounded-full bg-white border border-emerald-100 flex items-center justify-center text-emerald-400 hover:text-emerald-800 font-black shadow-sm"><X size={14}/></button>
            </div>
            
            <div className="flex border-b border-slate-100">
               <button onClick={() => setActionTab('WASTAGE')} className={`flex-1 py-3 text-xs font-black uppercase tracking-widest ${actionTab === 'WASTAGE' ? 'text-rose-600 border-b-2 border-rose-500' : 'text-slate-400'}`}>Report Spoilage</button>
               <button onClick={() => setActionTab('EDIT')} className={`flex-1 py-3 text-xs font-black uppercase tracking-widest ${actionTab === 'EDIT' ? 'text-emerald-600 border-b-2 border-emerald-500' : 'text-slate-400'}`}>Edit Details</button>
            </div>

            {actionTab === 'WASTAGE' ? (
              <form onSubmit={handleReportWastage} className="p-6 space-y-4 bg-rose-50/30">
                <div className="bg-rose-50 border border-rose-100 p-3 rounded-xl flex items-start gap-3 mb-4">
                  <Skull size={18} className="text-rose-500 shrink-0 mt-0.5"/>
                  <p className="text-[10px] font-bold text-rose-800 leading-relaxed">Remove stock that has expired, gone bad, or was broken. This deducts from inventory and adds to your Monthly Loss report.</p>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-rose-700/70 uppercase tracking-widest mb-1.5">Qty Lost / Broken ({actionItem.unit})</label>
                  <input type="number" step="0.01" required placeholder="e.g. 5" value={wastageForm.quantity} onChange={e => setWastageForm({...wastageForm, quantity: e.target.value})} className="w-full bg-white border border-rose-200 rounded-xl px-4 py-3 text-sm font-black text-rose-950 outline-none focus:border-rose-500 shadow-inner" />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-rose-700/70 uppercase tracking-widest mb-1.5">Reason / Note</label>
                  <input type="text" required placeholder="e.g. 3 eggs broken, expired milk" value={wastageForm.reason} onChange={e => setWastageForm({...wastageForm, reason: e.target.value})} className="w-full bg-white border border-rose-200 rounded-xl px-4 py-3 text-sm font-bold text-rose-950 outline-none focus:border-rose-500 shadow-inner" />
                </div>
                <button type="submit" disabled={isSubmittingInvoice} className="w-full mt-4 bg-rose-600 hover:bg-rose-700 text-white py-4 rounded-xl text-xs font-black uppercase tracking-widest transition-transform active:scale-95 shadow-xl shadow-rose-600/20 disabled:opacity-50">
                  Deduct & Report Loss
                </button>
              </form>
            ) : (
              <form onSubmit={handleSaveEdit} className="p-6 space-y-5">
                <div>
                  <label className="block text-[10px] font-black text-emerald-600/70 uppercase tracking-widest mb-1.5 pl-1">Item Name</label>
                  <input type="text" required value={actionItem.name} onChange={e => setActionItem({...actionItem, name: e.target.value})} className="w-full bg-white border border-emerald-200 rounded-xl px-4 py-3 text-sm font-black text-emerald-950 outline-none focus:border-emerald-500 shadow-inner" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-black text-emerald-600/70 uppercase tracking-widest mb-1.5 pl-1">Category</label>
                    <input type="text" required value={actionItem.category} onChange={e => setActionItem({...actionItem, category: e.target.value})} className="w-full bg-white border border-emerald-200 rounded-xl px-4 py-3 text-sm font-bold text-emerald-800 outline-none focus:border-emerald-500 shadow-inner" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-orange-500 uppercase tracking-widest mb-1.5 pl-1">Low Alert At</label>
                    <input type="number" step="0.01" required value={actionItem.lowStockAlert} onChange={e => setActionItem({...actionItem, lowStockAlert: e.target.value})} className="w-full bg-orange-50 border border-orange-200 rounded-xl px-4 py-3 text-base font-black text-orange-800 outline-none focus:border-orange-500 shadow-inner" />
                  </div>
                </div>
                <button type="submit" disabled={isSubmittingInvoice} className="w-full mt-4 bg-emerald-600 hover:bg-emerald-700 text-white py-4 rounded-xl text-xs font-black uppercase tracking-widest transition-transform active:scale-95 shadow-xl shadow-emerald-600/20 disabled:opacity-50">
                  Update Item
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* 🚨 WASTAGE ROOM MODAL */}
      {isWastageRoomOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in print-hide">
          <div className="bg-white rounded-3xl shadow-2xl border border-rose-200 w-full max-w-2xl h-[80vh] flex flex-col overflow-hidden animate-slide-up">
            <div className="p-5 border-b border-rose-100 flex justify-between items-center bg-rose-50">
              <h2 className="font-black text-lg text-rose-950 flex items-center gap-2"><Skull size={18} className="text-rose-600"/> Expired / Loss Room</h2>
              <button onClick={() => setIsWastageRoomOpen(false)} className="w-8 h-8 rounded-full bg-white border border-rose-200 flex items-center justify-center text-rose-400 hover:text-rose-800 font-black shadow-sm"><X size={14}/></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
              {wastageLogs.length === 0 ? (
                <div className="h-full flex flex-col justify-center items-center opacity-50">
                  <CheckCircle2 size={48} className="mb-4 text-emerald-500"/>
                  <p className="font-black uppercase tracking-widest text-slate-500">Room is Clean</p>
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead><tr className="border-b border-slate-200 text-slate-500"><th className="pb-2">Date</th><th className="pb-2">Item</th><th className="pb-2">Reason</th><th className="pb-2 text-right">Lost Value</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {wastageLogs.map(log => (
                      <tr key={log.id} className="hover:bg-slate-50">
                        <td className="py-3 font-bold text-slate-400">{new Date(log.createdAt).toLocaleDateString()}</td>
                        <td className="py-3 font-black text-slate-800">{log.itemName} <span className="text-[10px] text-rose-500 ml-1">-{log.quantity}</span></td>
                        <td className="py-3 font-bold text-slate-600">{log.reason}</td>
                        <td className="py-3 font-black text-rose-600 text-right">₹{log.costLost.toFixed(0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="p-4 bg-rose-50 border-t border-rose-100 flex justify-between items-center">
              <p className="text-xs font-black text-rose-800">Total Logs: {wastageLogs.length}</p>
              <button onClick={cleanWastageRoom} disabled={wastageLogs.length === 0} className="bg-rose-600 hover:bg-rose-700 text-white px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 disabled:opacity-50">
                <Trash2 size={16}/> Clean Room
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DRAFT FORDO MODAL */}
      {isInvoiceModalOpen && (
        <div className="fixed inset-0 bg-emerald-950/60 backdrop-blur-sm z-50 flex justify-center items-center p-2 sm:p-6 animate-fade-in print-hide">
          <div className="bg-[#f2f9f5] w-full max-w-6xl h-full sm:h-[90vh] rounded-2xl sm:rounded-3xl shadow-2xl flex flex-col lg:flex-row overflow-hidden border border-emerald-200">
            <div className="w-full lg:w-1/2 bg-white flex flex-col h-[50%] lg:h-full border-b lg:border-b-0 lg:border-r border-emerald-100">
               <div className="p-3 sm:p-5 border-b border-emerald-50 flex justify-between items-center bg-[#f9fdfa]">
                  <h2 className="text-base sm:text-xl font-black text-emerald-950 flex items-center gap-2"><Receipt size={18} className="text-emerald-600"/> Create Fordo</h2>
                  <button onClick={() => setIsInvoiceModalOpen(false)} className="w-7 h-7 rounded-full bg-emerald-50 text-emerald-600 font-black"><X size={14}/></button>
               </div>
               <div className="p-4 sm:p-6 overflow-y-auto custom-scrollbar flex-1 space-y-4">
                  <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-3 sm:p-5 space-y-3">
                    <input type="text" placeholder="Supplier / Seller Name" value={invoiceSupplier} onChange={e => setInvoiceSupplier(e.target.value)} className="w-full bg-white border border-emerald-100 rounded-lg px-3 py-2 text-sm font-black text-emerald-950 outline-none" />
                  </div>
                  <form onSubmit={handleAddItemToFordo} className="space-y-3">
                    <div className="relative">
                      <input type="text" required placeholder="Ingredient Name" value={formData.name} onChange={e => { setFormData({...formData, name: e.target.value}); setShowSuggestions(true); }} onFocus={() => setShowSuggestions(true)} onBlur={() => setTimeout(() => setShowSuggestions(false), 200)} className="w-full bg-white border border-emerald-200 rounded-lg px-3 py-2.5 text-sm font-black text-emerald-950 outline-none focus:border-emerald-500" />
                      {showSuggestions && suggestions.length > 0 && (
                        <ul className="absolute z-50 w-full bg-white border border-emerald-200 rounded-xl mt-1 shadow-xl max-h-40 overflow-y-auto custom-scrollbar">
                          {suggestions.map(s => (
                            <li key={s.id} onClick={() => handleSelectSuggestion(s)} className="p-3 hover:bg-emerald-50 cursor-pointer border-b border-emerald-50 flex justify-between items-center">
                              <span className="text-sm font-black text-emerald-950">{s.name}</span><span className="text-[10px] font-bold text-emerald-600/70 bg-emerald-100/50 px-2 py-0.5 rounded">{s.category} • {s.unit}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                       {isCustomCategory ? ( <input type="text" required placeholder="Custom Category" autoFocus value={formData.customCategory} onChange={e => setFormData({...formData, customCategory: e.target.value})} className="w-full bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2.5 text-xs font-black text-emerald-900 outline-none" />
                       ) : ( <select value={formData.category} onChange={e => { if (e.target.value === "Custom") setIsCustomCategory(true); else setFormData({...formData, category: e.target.value}); }} className="w-full bg-white border border-emerald-200 rounded-lg px-3 py-2.5 text-xs font-bold text-emerald-800 outline-none"><option value="Vegetables">Vegetables</option><option value="Meat/Poultry">Meat/Poultry</option><option value="Dairy">Dairy</option><option value="Grocery">Grocery</option><option value="Custom">+ Custom Category</option></select> )}
                       <select value={formData.unit} onChange={e => setFormData({...formData, unit: e.target.value})} className="w-full bg-white border border-emerald-200 rounded-lg px-3 py-2.5 text-xs font-bold text-emerald-800 outline-none"><option value="kg">kg</option><option value="g">g</option><option value="L">L</option><option value="pcs">pcs</option></select>
                    </div>
                    <div className="grid grid-cols-3 gap-2 bg-[#f9fdfa] p-3 rounded-xl border border-emerald-100">
                      <div>
                        <label className="block text-[8px] font-black text-emerald-600/70 uppercase pl-1 mb-1">Qty Bought</label>
                        <input type="number" step="0.01" required value={formData.quantity} onChange={e => handleQtyChange(e.target.value)} className="w-full bg-white border border-emerald-200 rounded-lg px-2 py-2 text-xs font-black text-emerald-950 outline-none focus:border-emerald-500" />
                      </div>
                      <div>
                        <label className="block text-[8px] font-black text-emerald-600/70 uppercase pl-1 mb-1">Price/Unit</label>
                        <input type="number" step="0.01" required value={formData.unitPrice} onChange={e => handleUnitPriceChange(e.target.value)} className="w-full bg-white border border-emerald-200 rounded-lg px-2 py-2 text-xs font-black text-emerald-700 outline-none focus:border-emerald-500" />
                      </div>
                      <div>
                        <label className="block text-[8px] font-black text-rose-500 uppercase pl-1 mb-1">Total (₹)</label>
                        <input type="number" step="0.01" required value={formData.totalCost} onChange={e => handleTotalCostChange(e.target.value)} className="w-full bg-rose-50 border border-rose-200 rounded-lg px-2 py-2 text-xs font-black text-rose-700 outline-none focus:border-rose-500" />
                      </div>
                    </div>
                    <button type="submit" className="w-full bg-emerald-100 text-emerald-800 py-3 rounded-lg text-xs font-black uppercase tracking-widest active:scale-95">Add Item +</button>
                  </form>
               </div>
            </div>

            <div className="w-full lg:w-1/2 bg-[#f2f9f5] flex flex-col h-[50%] lg:h-full relative">
              <div className="flex-1 p-3 sm:p-6 overflow-y-auto custom-scrollbar">
                <div className="bg-white rounded-xl shadow-sm border border-emerald-100 p-4 sm:p-6 min-h-full font-mono">
                  <h1 className="text-center text-lg font-black text-emerald-950 uppercase mb-4 border-b border-dashed border-emerald-200 pb-2">Draft Fordo</h1>
                  <table className="w-full text-left text-[10px] sm:text-xs mb-6">
                    <thead><tr className="border-b border-emerald-200 text-emerald-950"><th className="py-2">Item</th><th className="py-2 text-center">Qty</th><th className="py-2 text-right">Price/U</th><th className="py-2 text-right">Total</th><th></th></tr></thead>
                    <tbody className="divide-y divide-emerald-50">
                      {invoiceItems.map((item) => (
                        <tr key={item.id}>
                          <td className="py-2 font-bold text-emerald-900 truncate max-w-[80px] sm:max-w-[150px]">{item.name}</td>
                          <td className="py-2 font-bold text-emerald-700 text-center">{item.quantityAdded}{item.unit}</td>
                          <td className="py-2 font-bold text-emerald-600/70 text-right">₹{item.unitPrice.toFixed(2)}</td>
                          <td className="py-2 font-black text-emerald-950 text-right">₹{item.totalCost}</td>
                          <td className="py-2 text-right"><button onClick={() => handleRemoveFromFordo(item.id)} className="text-rose-400"><X size={12}/></button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="border-t-2 border-dashed border-emerald-200 pt-3 flex justify-between font-black text-emerald-950 text-base">
                    <span className="uppercase">Total</span><span>₹{totalFordoAmount.toFixed(2)}</span>
                  </div>
                </div>
              </div>
              <div className="p-3 sm:p-4 bg-white border-t border-emerald-100">
                <button onClick={handleConfirmFordo} disabled={isSubmittingInvoice || invoiceItems.length === 0} className="w-full bg-emerald-600 text-white py-3 rounded-lg text-xs font-black uppercase disabled:opacity-50">
                  {isSubmittingInvoice ? "Saving..." : "Confirm & Save Fordo"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 🚨 OFFICIAL SUCCESS RECEIPT */}
      {savedInvoice && (
        <div className="fixed inset-0 bg-emerald-950/80 backdrop-blur-sm z-50 flex justify-center items-center p-2 sm:p-6 animate-fade-in print-modal-wrapper">
          <div className="bg-white w-full max-w-md h-auto max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-emerald-200 print-modal-content">
            <div className="bg-emerald-600 text-white p-5 text-center shrink-0 print-hide">
              <CheckCircle2 size={32} className="mx-auto mb-2 text-emerald-200" />
              <h2 className="text-xl font-black uppercase tracking-widest">Saved Successfully</h2>
              <p className="text-[10px] font-bold text-emerald-200 uppercase mt-1">Stock Updated in Database</p>
            </div>
            <div className="flex-1 p-6 overflow-y-auto custom-scrollbar font-mono text-slate-800" id="printable-receipt">
              <div className="text-center border-b-2 border-dashed border-slate-200 pb-4 mb-4">
                <h1 className="text-xl font-black uppercase tracking-widest">{hotelInfo?.name || "Official Receipt"}</h1>
                <p className="text-[10px] font-bold text-slate-500 mt-1">INVENTORY PROCUREMENT BILL</p>
              </div>
              <div className="flex justify-between text-xs font-bold mb-6">
                <div><span className="text-slate-400 uppercase text-[9px]">Supplier:</span><br/>{savedInvoice.supplier}</div>
                <div className="text-right"><span className="text-slate-400 uppercase text-[9px]">Date:</span><br/>{savedInvoice.date.toLocaleDateString('en-IN')} <br/> {savedInvoice.date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</div>
              </div>
              <table className="w-full text-left text-xs mb-6">
                <thead><tr className="border-y border-slate-200"><th className="py-2 font-black uppercase">Item</th><th className="py-2 font-black uppercase text-center">Qty</th><th className="py-2 font-black uppercase text-right">Rate</th><th className="py-2 font-black uppercase text-right">Total</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {savedInvoice.items.map((item: any) => (
                    <tr key={item.id}>
                      <td className="py-3 font-bold pr-2">{item.name}</td>
                      <td className="py-3 font-bold text-center">{item.quantityAdded}{item.unit}</td>
                      <td className="py-3 font-bold text-slate-500 text-right">₹{item.unitPrice.toFixed(2)}</td>
                      <td className="py-3 font-black text-right">₹{item.totalCost}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="border-t-2 border-dashed border-slate-300 pt-3 flex justify-between items-center text-lg font-black">
                <span className="uppercase">Grand Total</span><span>₹{savedInvoice.totalAmount.toFixed(2)}</span>
              </div>
              <p className="text-center text-[9px] font-bold text-slate-400 mt-8 uppercase tracking-widest">*** End of Bill ***</p>
            </div>
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex gap-2 shrink-0 print-hide">
              <button onClick={() => window.print()} className="flex-1 bg-slate-800 text-white py-3 rounded-lg text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-black transition-colors">
                <Printer size={16}/> Print Bill
              </button>
              <button onClick={() => setSavedInvoice(null)} className="px-5 py-3 bg-white border border-slate-200 text-slate-600 rounded-lg text-xs font-black uppercase hover:bg-slate-100 transition-colors">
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
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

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