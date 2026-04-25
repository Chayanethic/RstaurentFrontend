"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { Megaphone, Percent, Gift, Search, ArrowLeft, Star, Clock, Tag, Plus, Check, Image as ImageIcon, Flame, Trash2, Loader2, AlertTriangle, X } from "lucide-react";
import toast from "react-hot-toast";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function MarketingDashboard() {
  const router = useRouter();
  const [hotelId, setHotelId] = useState<string | null>(null);
  
  const [items, setItems] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loyalty, setLoyalty] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const [activeTab, setActiveTab] = useState("CAMPAIGNS");
  
  // 🚨 UI Animation States
  const [savingSection, setSavingSection] = useState<string | null>(null);
  const [deletingItemId, setDeletingItemId] = useState<string | null>(null);
  
  // 🚨 Custom Delete Modal State
  const [itemToDelete, setItemToDelete] = useState<any>(null);

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [draftItem, setDraftItem] = useState<any>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"CHANGE_BASE" | "COMBO_ADDONS" | "FLASH_ITEMS">("CHANGE_BASE");
  const [tempSelectedIds, setTempSelectedIds] = useState<string[]>([]);
  const [modalCat, setModalCat] = useState("ALL");
  const [modalSearch, setModalSearch] = useState("");

  const [hasUnsavedSettings, setHasUnsavedSettings] = useState(false);
  const [hasUnsavedLoyalty, setHasUnsavedLoyalty] = useState(false);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.push("/login");
      
      const res = await fetch(`${BACKEND_URL}/api/setup-hotel`, { 
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: session.user.email }) 
      });
      const data = await res.json();
      if (data.hotelId) {
        setHotelId(data.hotelId);
        await fetchData(data.hotelId);
      }
    };
    init();
  }, [router]);

  const fetchData = async (id: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/marketing?hotelId=${id}`);
      const catRes = await fetch(`${BACKEND_URL}/api/admin/categories?hotelId=${id}`);
      
      if (res.ok && catRes.ok) {
        const data = await res.json();
        const catData = await catRes.json();
        
        setItems(data.items || []);
        setCategories(catData || []);
        setLoyalty(data.loyalty || {});
        setSettings(data.settings || { flashDealType: "ENTIRE_MENU" });

        if (!draftItem && data.items?.length > 0) {
          setDraftItem({ ...data.items[0], comboItemIds: data.items[0].comboItemIds || "" });
        }
      }
    } catch (e) {
      toast.error("Failed to load marketing data");
    } finally {
      setIsLoading(false);
      setHasUnsavedSettings(false);
      setHasUnsavedLoyalty(false);
    }
  };

  const baseItemPrice = items.find(i => i.id === draftItem?.id)?.price || 0;
  const comboAdditionsSum = (draftItem?.comboItemIds || "").split(",").filter(Boolean).reduce((sum: number, id: string) => sum + (items.find(i => i.id === id)?.price || 0), 0);
  const calculatedComboBasePrice = baseItemPrice + comboAdditionsSum;

  const pushItemCampaign = async () => {
    // 🚨 FORM VALIDATION: Block saving if discount price is completely empty
    if (draftItem.discountPrice === null || draftItem.discountPrice === "" || draftItem.discountPrice === undefined) {
      toast.error("Please add an override discount value here!");
      return;
    }

    setSavingSection('UPDATE_ITEMS');
    
    let promoText = draftItem.promotionText;
    if (draftItem.promotionLabel === 'Combo Deal' && !promoText) {
      const comboNames = (draftItem.comboItemIds || "").split(",").filter(Boolean).map((id: string) => items.find(i=>i.id===id)?.name);
      promoText = `Includes: ${draftItem.name} + ${comboNames.join(" + ")}`;
    }

    const payloadItem = {
      ...draftItem,
      promotionText: promoText,
      comboBasePrice: draftItem.promotionLabel === 'Combo Deal' ? calculatedComboBasePrice : 0,
      discountPrice: draftItem.discountPrice ? parseFloat(draftItem.discountPrice) : null
    };

    try {
      const res = await fetch(`${BACKEND_URL}/api/marketing`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: 'UPDATE_ITEMS', hotelId, payload: [payloadItem] })
      });
      if (res.ok) {
        toast.success("Campaign Live!");
        await fetchData(hotelId!);
      } else toast.error("Failed to save campaign");
    } finally { setSavingSection(null); }
  };

  // 🚨 ADVANCED UI DELETION: Confirms the modal, then triggers loading animation
  const confirmAndStopCampaign = async () => {
    if (!itemToDelete) return;
    
    setDeletingItemId(itemToDelete.id); // Trigger loader UI
    const targetItem = itemToDelete;
    setItemToDelete(null); // Close modal instantly so user sees the loader on the card
    
    const payloadItem = {
      ...targetItem,
      promotionLabel: "",
      promotionText: "",
      comboItemIds: "",
      comboBasePrice: 0,
      isHero: false,
      discountPrice: null
    };

    try {
      const res = await fetch(`${BACKEND_URL}/api/marketing`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: 'UPDATE_ITEMS', hotelId, payload: [payloadItem] })
      });
      
      if (res.ok) {
        toast.success(`${targetItem.name} campaign removed!`);
        if (draftItem?.id === targetItem.id) {
          setDraftItem({ ...draftItem, promotionLabel: "", promotionText: "", comboItemIds: "", comboBasePrice: 0, isHero: false, discountPrice: "" });
        }
        await fetchData(hotelId!);
      } else toast.error("Failed to remove campaign");
    } catch(e) {
        toast.error("Network error occurred.");
    } finally {
        setDeletingItemId(null); // End loader UI
    }
  };

  const pushSettings = async (action: string, payload: any) => {
    // 🚨 FORM VALIDATION: Block saving if fields are empty
    if (action === 'UPDATE_SETTINGS' && payload.flashDealActive) {
      if (!payload.flashDealDiscount || payload.flashDealDiscount <= 0) {
        toast.error("Please set a flash deal discount percentage!");
        return;
      }
    }
    if (action === 'UPDATE_LOYALTY' && payload.isActive) {
      if (payload.rewardType === 'COUPON' && (!payload.couponCode || payload.couponCode.trim() === "")) {
        toast.error("Please set a coupon value here!");
        return;
      }
      if (payload.rewardType !== 'COUPON' && (!payload.rewardValue || payload.rewardValue <= 0)) {
        toast.error("Please set a reward value here!");
        return;
      }
    }

    setSavingSection(action);
    try {
      const res = await fetch(`${BACKEND_URL}/api/marketing`, { 
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, hotelId, payload }) 
      });
      if (res.ok) {
        toast.success(action === 'UPDATE_SETTINGS' ? "Global Rules Saved!" : "Loyalty Rules Saved!");
        if (action === 'UPDATE_SETTINGS') setHasUnsavedSettings(false);
        if (action === 'UPDATE_LOYALTY') setHasUnsavedLoyalty(false);
      }
    } finally { setSavingSection(null); }
  };

  const openModal = (mode: "CHANGE_BASE" | "COMBO_ADDONS" | "FLASH_ITEMS") => {
    setModalMode(mode);
    setModalCat("ALL");
    setModalSearch("");
    if (mode === "CHANGE_BASE") setTempSelectedIds([draftItem.id]);
    if (mode === "COMBO_ADDONS") setTempSelectedIds((draftItem.comboItemIds || "").split(",").filter(Boolean));
    if (mode === "FLASH_ITEMS") setTempSelectedIds((settings.flashDealItemIds || "").split(",").filter(Boolean));
    setIsModalOpen(true);
  };

  const saveModalSelection = () => {
    if (modalMode === "CHANGE_BASE") {
      const newBase = items.find(i => i.id === tempSelectedIds[0]);
      setDraftItem({ ...newBase, comboItemIds: newBase.comboItemIds || "" });
    } else if (modalMode === "COMBO_ADDONS") {
      setDraftItem({ ...draftItem, comboItemIds: tempSelectedIds.join(",") });
    } else if (modalMode === "FLASH_ITEMS") {
      setSettings({ ...settings, flashDealItemIds: tempSelectedIds.join(",") });
      setHasUnsavedSettings(true);
    }
    setIsModalOpen(false);
  };

  if (isLoading || !settings) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#f2f9f5]">
      <Loader2 className="w-12 h-12 text-emerald-600 animate-spin mb-4" />
      <p className="text-emerald-700 font-bold uppercase tracking-widest text-[10px] animate-pulse">Loading Growth Engine...</p>
    </div>
  );

  const filteredModalItems = items.filter(i => 
    (modalCat === "ALL" || i.categoryId === modalCat) && i.name.toLowerCase().includes(modalSearch.toLowerCase())
  );

  const activeCampaignItems = items.filter(i => i.isHero || i.promotionLabel);

  return (
    <div className="h-screen bg-[#f2f9f5] flex flex-col overflow-hidden font-sans relative">
      
      <header className="h-16 flex-shrink-0 bg-[#f9fdfa] border-b border-emerald-100 shadow-sm flex items-center px-4 sm:px-6 z-20">
        <button onClick={() => router.push("/dashboard")} className="w-8 h-8 sm:w-10 sm:h-10 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg flex items-center justify-center transition-colors font-black shrink-0 mr-3 sm:mr-4">
          <ArrowLeft size={16} />
        </button>
        <h1 className="font-black text-lg sm:text-xl text-emerald-950 tracking-tight truncate">Growth Engine</h1>
      </header>

      <div className="bg-white border-b border-emerald-50 px-4 sm:px-6 py-2 sm:py-3 flex gap-2 overflow-x-auto custom-scrollbar flex-shrink-0 z-10">
        {[
          { id: "CAMPAIGNS", icon: Megaphone, label: "Item Campaigns" },
          { id: "GLOBAL RULES", icon: Percent, label: "Global Rules" },
          { id: "LOYALTY", icon: Gift, label: "Loyalty Program" }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button 
              key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2 sm:py-2.5 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-widest whitespace-nowrap transition-all ${isActive ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
            >
              <Icon size={14} className={isActive ? 'text-white' : 'text-emerald-500'} /> {tab.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-3 sm:p-6 lg:p-8">
        
        {/* TAB 1: CAMPAIGNS */}
        {activeTab === "CAMPAIGNS" && draftItem && (
          <div className="max-w-4xl mx-auto space-y-6">
            
            <div className="bg-white rounded-2xl border border-emerald-100 p-4 sm:p-6 lg:p-8 shadow-sm relative overflow-hidden animate-fade-in">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 border-b border-emerald-50 pb-5 gap-4">
                <div>
                  <p className="text-[10px] font-black text-emerald-600/60 uppercase tracking-widest mb-1">Create Campaign</p>
                  <div className="flex items-center gap-3">
                    <h2 className="text-xl sm:text-2xl font-black text-emerald-950 tracking-tight">{draftItem.name}</h2>
                    <button onClick={() => openModal("CHANGE_BASE")} className="bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-100 px-3 py-1 rounded-md text-[10px] font-bold transition-colors">Change Item</button>
                  </div>
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-md uppercase tracking-widest">Base: ₹{draftItem.price}</span>
                  </div>
                </div>
                <button onClick={pushItemCampaign} disabled={savingSection === 'UPDATE_ITEMS'} className="w-full sm:w-auto flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-transform active:scale-95 shadow-md shadow-emerald-500/20 disabled:opacity-70">
                  {savingSection === 'UPDATE_ITEMS' ? <><Loader2 size={16} className="animate-spin"/> Saving...</> : "Save Campaign ✓"}
                </button>
              </div>

              <div className="mb-6">
                <label className="block text-[10px] font-black text-emerald-700/60 uppercase tracking-widest mb-2.5">Display Strategy Badge</label>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
                  {[
                    { label: "Bestseller", id: "Bestseller", color: "blue" },
                    { label: "Hero Product", isHero: true, color: "amber" },
                    { label: "Combo Deal", id: "Combo Deal", color: "purple" },
                    { label: "Chef Special", id: "Chef Special", color: "emerald" }
                  ].map(strategy => {
                    const isActive = strategy.isHero ? draftItem.isHero : draftItem.promotionLabel === strategy.label;
                    let colorClasses = "bg-[#f9fdfa] border-emerald-50 text-emerald-800/60 hover:border-emerald-200 hover:bg-emerald-50";
                    if (isActive) {
                      if (strategy.color === 'blue') colorClasses = "bg-blue-50 border-blue-400 text-blue-700 shadow-sm";
                      if (strategy.color === 'amber') colorClasses = "bg-amber-50 border-amber-400 text-amber-700 shadow-sm";
                      if (strategy.color === 'purple') colorClasses = "bg-purple-50 border-purple-400 text-purple-700 shadow-sm";
                      if (strategy.color === 'emerald') colorClasses = "bg-emerald-50 border-emerald-400 text-emerald-700 shadow-sm";
                    }
                    return (
                      <button key={strategy.label} type="button" onClick={() => {
                          if (strategy.isHero) setDraftItem({ ...draftItem, isHero: !draftItem.isHero, promotionLabel: null, promotionText: "" });
                          else setDraftItem({ ...draftItem, promotionLabel: isActive ? null : strategy.label, isHero: false, promotionText: "" });
                        }} className={`px-3 py-3 rounded-xl border-2 text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all text-center ${colorClasses}`}>
                        {strategy.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {draftItem.promotionLabel === "Combo Deal" && (
                <div className="mb-6 bg-purple-50/50 border border-purple-100 rounded-2xl p-4 sm:p-5 shadow-inner animate-fade-in">
                  <div className="flex justify-between items-center mb-3 border-b border-purple-100/50 pb-3">
                    <label className="block text-[10px] font-black text-purple-800 uppercase tracking-widest">Included Items</label>
                    <span className="text-[10px] font-black bg-purple-100 text-purple-800 px-3 py-1 rounded-md uppercase tracking-widest">Total Real Value: ₹{calculatedComboBasePrice}</span>
                  </div>
                  
                  <div className="flex flex-wrap gap-2 mb-3">
                    <div className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest bg-purple-600 text-white border border-purple-600 shadow-sm">✓ {draftItem.name} (Base)</div>
                    {(draftItem.comboItemIds || "").split(",").filter(Boolean).map((id: string) => (
                      <div key={id} className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest bg-purple-600 text-white border border-purple-600 shadow-sm">
                        ✓ {items.find(i=>i.id===id)?.name}
                      </div>
                    ))}
                  </div>
                  <button onClick={() => openModal("COMBO_ADDONS")} className="bg-white text-purple-700 border border-purple-200 hover:bg-purple-100 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors flex items-center gap-1 shadow-sm">
                     <Plus size={12}/> Edit Combo Items
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 border-t border-emerald-50 pt-6">
                <div>
                  <label className="block text-[10px] font-black text-emerald-700/60 uppercase tracking-widest mb-1.5">Custom Display Text (Optional)</label>
                  <input type="text" placeholder={draftItem.promotionLabel === 'Combo Deal' ? "Auto-generates if empty" : "e.g. Perfect for 2 people"} value={draftItem.promotionText || ""} onChange={e => setDraftItem({ ...draftItem, promotionText: e.target.value })} className="w-full bg-[#f9fdfa] border-2 border-emerald-100 rounded-xl px-4 py-2.5 text-xs font-bold text-emerald-950 focus:bg-white focus:border-emerald-500 outline-none transition-colors shadow-inner" />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-emerald-700/60 uppercase tracking-widest mb-1.5">Override Discount Price (₹)</label>
                  <input type="number" min="0" placeholder="Leave empty for original price" value={draftItem.discountPrice === null ? "" : draftItem.discountPrice} onChange={e => setDraftItem({ ...draftItem, discountPrice: e.target.value })} className="w-full bg-[#f9fdfa] border-2 border-emerald-100 rounded-xl px-4 py-2.5 text-xs font-black text-emerald-700 focus:bg-white focus:border-emerald-500 outline-none transition-colors shadow-inner" />
                </div>
              </div>
            </div>

            {/* 🚨 ACTIVE CAMPAIGNS DASHBOARD (with smart loading states) */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 lg:p-8 shadow-sm">
               <h2 className="text-lg font-black text-slate-900 mb-4 flex items-center gap-2"><Flame size={20} className="text-orange-500"/> Live Active Campaigns ({activeCampaignItems.length})</h2>
               
               {activeCampaignItems.length === 0 ? (
                 <p className="text-xs text-slate-500 font-bold p-6 bg-slate-50 border border-slate-100 rounded-xl text-center">No individual item campaigns are running right now.</p>
               ) : (
                 <div className="space-y-3">
                   {activeCampaignItems.map(item => (
                     <div key={item.id} className={`flex justify-between items-center p-3 sm:p-4 border rounded-xl transition-all duration-300 ${deletingItemId === item.id ? 'bg-rose-50 border-rose-200 opacity-70 scale-[0.98]' : 'bg-slate-50 border-slate-100 hover:border-slate-200 hover:shadow-sm'}`}>
                        <div>
                          <p className="text-sm font-black text-slate-800">{item.name}</p>
                          <div className="flex gap-2 mt-1">
                            <span className="text-[9px] font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded uppercase tracking-widest">{item.isHero ? 'Hero Product' : item.promotionLabel}</span>
                            {item.discountPrice && <span className="text-[9px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded uppercase tracking-widest">₹{item.discountPrice} Override</span>}
                          </div>
                        </div>
                        
                        <button 
                          onClick={() => setItemToDelete(item)} 
                          disabled={deletingItemId === item.id || deletingItemId !== null}
                          className="flex items-center justify-center text-rose-500 bg-white border border-rose-200 hover:bg-rose-50 hover:border-rose-300 p-2.5 rounded-lg transition-all disabled:opacity-50 w-10 h-10 shadow-sm"
                        >
                          {deletingItemId === item.id ? <Loader2 size={18} className="animate-spin text-rose-600" /> : <Trash2 size={18} />}
                        </button>
                     </div>
                   ))}
                 </div>
               )}
            </div>
          </div>
        )}

        {/* TAB 2: GLOBAL RULES */}
        {activeTab === "GLOBAL RULES" && (
          <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6 animate-fade-in pb-10">
             
             {/* Banner */}
             <div className="bg-white rounded-2xl border border-emerald-100 p-5 sm:p-6 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-500"></div>
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h2 className="text-lg font-black text-emerald-950 flex items-center gap-2"><Megaphone size={18} className="text-blue-500"/> Announcement Banner</h2>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input type="checkbox" className="sr-only peer" checked={settings.bannerActive || false} onChange={(e) => { setSettings({...settings, bannerActive: e.target.checked}); setHasUnsavedSettings(true); }} />
                    <div className="w-10 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-500"></div>
                  </label>
                </div>
                <input type="text" placeholder="e.g. Free Delivery today!" value={settings.bannerText || ""} onChange={e => { setSettings({...settings, bannerText: e.target.value}); setHasUnsavedSettings(true); }} className="w-full bg-[#f9fdfa] border-2 border-emerald-100 rounded-xl px-4 py-3 text-xs font-bold focus:border-blue-400 outline-none transition-colors shadow-inner" disabled={!settings.bannerActive} />
             </div>

             {/* Flash Deal */}
             <div className="bg-white rounded-2xl border border-emerald-100 p-5 sm:p-6 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1.5 h-full bg-orange-500"></div>
                <div className="flex justify-between items-center mb-5">
                  <div>
                    <h2 className="text-lg font-black text-emerald-950 flex items-center gap-2"><Clock size={18} className="text-orange-500"/> Time-Bound Flash Deal</h2>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input type="checkbox" className="sr-only peer" checked={settings.flashDealActive || false} onChange={(e) => { setSettings({...settings, flashDealActive: e.target.checked}); setHasUnsavedSettings(true); }} />
                    <div className="w-10 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-orange-500"></div>
                  </label>
                </div>

                <div className={`space-y-5 ${!settings.flashDealActive && 'opacity-50 pointer-events-none'}`}>
                  
                  <div className="bg-[#f9fdfa] p-3 rounded-xl border border-emerald-50 flex gap-2">
                    <button onClick={() => { setSettings({...settings, flashDealType: "ENTIRE_MENU"}); setHasUnsavedSettings(true); }} className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${settings.flashDealType === 'ENTIRE_MENU' ? 'bg-orange-500 text-white shadow-sm' : 'bg-white text-slate-500 border border-slate-200'}`}>Entire Menu (Total Order)</button>
                    <button onClick={() => { setSettings({...settings, flashDealType: "SPECIFIC_ITEMS"}); setHasUnsavedSettings(true); }} className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${settings.flashDealType === 'SPECIFIC_ITEMS' ? 'bg-orange-500 text-white shadow-sm' : 'bg-white text-slate-500 border border-slate-200'}`}>Specific Items</button>
                  </div>

                  {settings.flashDealType === 'SPECIFIC_ITEMS' && (
                    <div className="border-2 border-orange-100 border-dashed rounded-xl p-4 text-center">
                      <p className="text-[10px] font-bold text-orange-800 mb-3">{(settings.flashDealItemIds || "").split(",").filter(Boolean).length} Items Selected</p>
                      <button onClick={() => openModal("FLASH_ITEMS")} className="bg-orange-100 hover:bg-orange-200 text-orange-800 px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-colors shadow-sm">Select Items for Deal</button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[10px] font-black text-emerald-700/60 uppercase tracking-widest mb-1.5">Start Time</label>
                      <input type="time" value={settings.flashDealStartTime || ""} onChange={e => { setSettings({...settings, flashDealStartTime: e.target.value}); setHasUnsavedSettings(true); }} className="w-full bg-[#f9fdfa] border-2 border-emerald-100 rounded-xl px-4 py-2.5 text-xs font-bold outline-none focus:border-orange-400 transition-colors shadow-inner" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-emerald-700/60 uppercase tracking-widest mb-1.5">End Time</label>
                      <input type="time" value={settings.flashDealEndTime || ""} onChange={e => { setSettings({...settings, flashDealEndTime: e.target.value}); setHasUnsavedSettings(true); }} className="w-full bg-[#f9fdfa] border-2 border-emerald-100 rounded-xl px-4 py-2.5 text-xs font-bold outline-none focus:border-orange-400 transition-colors shadow-inner" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-emerald-700/60 uppercase tracking-widest mb-1.5">Discount %</label>
                      <input type="number" min="0" max="100" placeholder="e.g. 15" value={settings.flashDealDiscount || ""} onChange={e => { setSettings({...settings, flashDealDiscount: parseFloat(e.target.value)}); setHasUnsavedSettings(true); }} className="w-full bg-[#f9fdfa] border-2 border-emerald-100 rounded-xl px-4 py-2.5 text-xs font-black text-orange-600 outline-none focus:border-orange-400 transition-colors shadow-inner" />
                    </div>
                  </div>
                </div>
             </div>

             <div className="flex justify-end pt-2">
               <button onClick={() => pushSettings('UPDATE_SETTINGS', settings)} disabled={!hasUnsavedSettings || savingSection === 'UPDATE_SETTINGS'} className="w-full sm:w-auto flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-transform active:scale-95 shadow-md disabled:opacity-70">
                 {savingSection === 'UPDATE_SETTINGS' ? <><Loader2 size={16} className="animate-spin"/> Saving...</> : "Save Global Rules ✓"}
               </button>
             </div>
          </div>
        )}

        {/* TAB 3: LOYALTY PROGRAM */}
        {activeTab === "LOYALTY" && (
           <div className="max-w-4xl mx-auto bg-white rounded-2xl border border-emerald-100 p-5 sm:p-8 shadow-sm relative overflow-hidden animate-fade-in">
            <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500"></div>
            <div className="flex justify-between items-center mb-6 border-b border-emerald-50 pb-5">
              <div>
                <h2 className="text-lg font-black text-emerald-950 flex items-center gap-2"><Star size={18} className="text-emerald-500"/> Customer Loyalty Rules</h2>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input type="checkbox" className="sr-only peer" checked={loyalty.isActive || false} onChange={(e) => { setLoyalty({...loyalty, isActive: e.target.checked}); setHasUnsavedLoyalty(true); }} />
                <div className="w-10 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
              </label>
            </div>

            <div className={`space-y-6 ${!loyalty.isActive && 'opacity-50 pointer-events-none'}`}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-emerald-700/60 uppercase tracking-widest mb-1.5">Target Monthly Visits</label>
                  <input type="number" min="0" value={loyalty.targetVisits || ""} onChange={e => { setLoyalty({...loyalty, targetVisits: parseInt(e.target.value)}); setHasUnsavedLoyalty(true); }} className="w-full bg-[#f9fdfa] border-2 border-emerald-100 rounded-xl px-4 py-2.5 text-xs font-bold outline-none focus:border-emerald-500 transition-colors shadow-inner" />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-emerald-700/60 uppercase tracking-widest mb-1.5">Minimum Spend / Visit (₹)</label>
                  <input type="number" min="0" value={loyalty.minSpendPerVisit || ""} onChange={e => { setLoyalty({...loyalty, minSpendPerVisit: parseFloat(e.target.value)}); setHasUnsavedLoyalty(true); }} className="w-full bg-[#f9fdfa] border-2 border-emerald-100 rounded-xl px-4 py-2.5 text-xs font-bold outline-none focus:border-emerald-500 transition-colors shadow-inner" />
                </div>
              </div>

              <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-5">
                <label className="block text-[10px] font-black text-emerald-800 uppercase tracking-widest mb-3">Reward Configuration</label>
                <div className="flex flex-wrap gap-2 mb-4">
                  {['PERCENTAGE', 'FLAT', 'COUPON'].map(type => (
                    <button key={type} type="button" onClick={() => { setLoyalty({...loyalty, rewardType: type}); setHasUnsavedLoyalty(true); }} className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg border-2 transition-all ${loyalty.rewardType === type ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm' : 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-100'}`}>
                      {type === 'PERCENTAGE' ? '% Discount' : type === 'FLAT' ? 'Flat ₹ Off' : 'Custom Code'}
                    </button>
                  ))}
                </div>
                <input 
                  type={loyalty.rewardType === 'COUPON' ? 'text' : 'number'} 
                  placeholder={loyalty.rewardType === 'COUPON' ? 'Enter Code (e.g. VIP20)' : 'Enter Discount Value'} 
                  value={loyalty.rewardType === 'COUPON' ? loyalty.couponCode || "" : loyalty.rewardValue || ""} 
                  onChange={e => { setLoyalty(loyalty.rewardType === 'COUPON' ? {...loyalty, couponCode: e.target.value} : {...loyalty, rewardValue: parseFloat(e.target.value)}); setHasUnsavedLoyalty(true); }} 
                  className="w-full bg-white border-2 border-emerald-200 rounded-xl px-4 py-3 text-xs font-black text-emerald-800 outline-none focus:border-emerald-500 transition-colors shadow-inner" 
                />
              </div>
              
              <div className="flex justify-end pt-2">
                <button onClick={() => pushSettings('UPDATE_LOYALTY', loyalty)} disabled={!hasUnsavedLoyalty || savingSection === 'UPDATE_LOYALTY'} className="w-full sm:w-auto flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-transform active:scale-95 shadow-md disabled:opacity-70">
                  {savingSection === 'UPDATE_LOYALTY' ? <><Loader2 size={16} className="animate-spin"/> Saving...</> : "Save Loyalty Rules ✓"}
                </button>
              </div>
            </div>
           </div>
        )}
      </div>

      {/* 🚨 NEW: CUSTOM DELETE CONFIRMATION MODAL */}
      {itemToDelete && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden animate-slide-up border border-slate-100">
            <div className="bg-rose-50 p-6 flex flex-col items-center text-center border-b border-rose-100">
              <div className="w-16 h-16 bg-rose-100 text-rose-500 rounded-full flex items-center justify-center mb-4 shadow-inner">
                <AlertTriangle size={32} />
              </div>
              <h2 className="text-xl font-black text-rose-950 tracking-tight">Remove Campaign?</h2>
              <p className="text-xs font-bold text-rose-600/80 mt-2 px-4">
                You are about to stop the campaign for <span className="text-rose-700 font-black">"{itemToDelete.name}"</span>. It will revert to a normal item.
              </p>
            </div>
            <div className="p-4 flex gap-3 bg-slate-50">
              <button 
                onClick={() => setItemToDelete(null)} 
                className="flex-1 bg-white border border-slate-200 text-slate-600 font-black py-3 rounded-xl hover:bg-slate-50 active:scale-95 transition-all text-xs uppercase tracking-widest"
              >
                Cancel
              </button>
              <button 
                onClick={confirmAndStopCampaign} 
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-black py-3 rounded-xl active:scale-95 transition-all shadow-md shadow-rose-500/30 text-xs uppercase tracking-widest"
              >
                Yes, Remove It
              </button>
            </div>
          </div>
        </div>
      )}

      {/* UNIVERSAL ITEM SELECTION MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-emerald-950/80 backdrop-blur-md z-[90] flex items-center justify-center p-3 sm:p-6 animate-fade-in">
          <div className="bg-[#f8faf9] rounded-3xl shadow-2xl w-full max-w-4xl h-[90vh] md:h-[80vh] flex flex-col border border-emerald-200 overflow-hidden animate-slide-up">
            
            <div className="p-4 sm:p-5 border-b border-emerald-100 flex justify-between items-center bg-white shrink-0">
              <div>
                <h2 className="font-black text-lg sm:text-xl text-emerald-950">
                  {modalMode === 'CHANGE_BASE' ? 'Select Base Item' : modalMode === 'COMBO_ADDONS' ? 'Select Combo Add-ons' : 'Select Flash Deal Items'}
                </h2>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="w-8 h-8 bg-white border border-emerald-100 text-emerald-400 rounded-full flex items-center justify-center font-black hover:bg-emerald-50 hover:text-emerald-800 shrink-0 shadow-sm"><X size={16}/></button>
            </div>

            <div className="bg-white px-4 py-2 border-b border-emerald-50 flex gap-2 overflow-x-auto custom-scrollbar shrink-0">
              {[{id: 'ALL', name: 'All Items'}, ...categories].map(cat => (
                <button key={cat.id} onClick={() => setModalCat(cat.id)} className={`px-4 py-1.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-colors ${modalCat === cat.id ? 'bg-emerald-600 text-white shadow-sm' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}>
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="p-3 sm:p-4 shrink-0 bg-white border-b border-emerald-50">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-400" size={14} />
                <input type="text" placeholder="Search items..." value={modalSearch} onChange={e => setModalSearch(e.target.value)} className="w-full pl-9 p-2.5 rounded-xl border border-emerald-100 font-bold text-xs bg-[#f9fdfa] focus:bg-white focus:outline-none focus:border-emerald-500 shadow-inner" />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 sm:p-4 custom-scrollbar bg-[#f2f9f5]/50">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
                {filteredModalItems.map(item => {
                  const isSelected = tempSelectedIds.includes(item.id);
                  return (
                    <label key={item.id} className={`flex items-center gap-3 p-2.5 sm:p-3 bg-white border rounded-xl cursor-pointer hover:shadow-md transition-all ${isSelected ? 'border-emerald-500 bg-emerald-50/30' : 'border-emerald-100 hover:border-emerald-300'}`}>
                      {modalMode === 'CHANGE_BASE' ? (
                        <input type="radio" checked={isSelected} onChange={() => setTempSelectedIds([item.id])} className="w-4 h-4 text-emerald-600 focus:ring-emerald-500" />
                      ) : (
                        <input type="checkbox" checked={isSelected} onChange={(e) => {
                          if (e.target.checked) setTempSelectedIds([...tempSelectedIds, item.id]);
                          else setTempSelectedIds(tempSelectedIds.filter(id => id !== item.id));
                        }} className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500" />
                      )}
                      <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-lg bg-emerald-50 overflow-hidden shrink-0 border border-emerald-100">
                        {item.imageUrl ? <img src={item.imageUrl} className="w-full h-full object-cover" /> : <ImageIcon className="w-full h-full p-2 text-emerald-200" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-[11px] sm:text-xs font-black text-emerald-950 truncate">{item.name}</h4>
                        <p className="text-[10px] font-bold text-emerald-600">₹{item.price}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="p-4 border-t border-emerald-100 bg-white shrink-0 flex justify-between items-center">
              <p className="text-[10px] font-black text-emerald-800 bg-emerald-50 px-3 py-1 rounded-lg uppercase tracking-widest">{tempSelectedIds.length} Selected</p>
              <button onClick={saveModalSelection} className="bg-emerald-600 text-white px-6 py-3 rounded-xl font-black text-[10px] sm:text-xs uppercase tracking-widest hover:bg-emerald-700 shadow-md active:scale-95 transition-transform">
                Confirm Selection ✓
              </button>
            </div>
          </div>
        </div>
      )}
      
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; } 
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; } 
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #a7f3d0; border-radius: 10px; } 
        .animate-fade-in { animation: fadeIn 0.2s ease-in-out forwards; } 
        .animate-slide-up { animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) backwards; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
      `}} />
    </div>
  );
}