"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

// 🚨 ADDED: Your Golang Backend URL
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function MarketingDashboard() {
  const router = useRouter();
  const [hotelId, setHotelId] = useState<string | null>(null);
  
  // Data States
  const [items, setItems] = useState<any[]>([]);
  const [loyalty, setLoyalty] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // UI States
  const [activeTab, setActiveTab] = useState("CAMPAIGNS");
  const [savingSection, setSavingSection] = useState<string | null>(null);

  // Campaign Builder States
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [draftItem, setDraftItem] = useState<any>(null);
  const [comboAdditions, setComboAdditions] = useState<string[]>([]);

  // Track Changes
  const [hasUnsavedSettings, setHasUnsavedSettings] = useState(false);
  const [hasUnsavedLoyalty, setHasUnsavedLoyalty] = useState(false);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.push("/login");
      
      // 🚨 UPDATED: Pointing to Go setup-hotel
      const res = await fetch(`${BACKEND_URL}/api/setup-hotel`, { 
        method: "POST", 
        headers: { "Content-Type": "application/json" }, 
        body: JSON.stringify({ email: session.user.email }) 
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
    // 🚨 UPDATED: Pointing to Go Marketing route
    const res = await fetch(`${BACKEND_URL}/api/marketing?hotelId=${id}`);
    if (res.ok) {
      const data = await res.json();
      setItems(data.items);
      setLoyalty(data.loyalty);
      setSettings(data.settings);
      if (data.items.length > 0) handleSelectItem(data.items[0]);
    }
    setIsLoading(false);
    setHasUnsavedSettings(false);
    setHasUnsavedLoyalty(false);
  };

  const handleSelectItem = (item: any) => {
    setSelectedItemId(item.id);
    setDraftItem({ ...item });
    setComboAdditions([]);
  };

  const toggleComboItem = (comboItemName: string) => {
    setComboAdditions(prev => {
      const newCombo = prev.includes(comboItemName) ? prev.filter(n => n !== comboItemName) : [...prev, comboItemName];
      setDraftItem({ ...draftItem, promotionText: newCombo.length > 0 ? `Includes: ${newCombo.join(" + ")}` : "" });
      return newCombo;
    });
  };

  const pushItemCampaign = async () => {
    setSavingSection('UPDATE_ITEMS');
    try {
      // 🚨 UPDATED: Pointing to Go Marketing POST route
      await fetch(`${BACKEND_URL}/api/marketing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: 'UPDATE_ITEMS', hotelId, payload: [draftItem] })
      });
      await fetchData(hotelId!);
    } finally {
      setSavingSection(null);
    }
  };

  const pushSettings = async (action: string, payload: any) => {
    setSavingSection(action);
    try {
      // 🚨 UPDATED: Pointing to Go Marketing POST route
      await fetch(`${BACKEND_URL}/api/marketing`, { 
        method: "POST", 
        headers: { "Content-Type": "application/json" }, 
        body: JSON.stringify({ action, hotelId, payload }) 
      });
      if (action === 'UPDATE_SETTINGS') setHasUnsavedSettings(false);
      if (action === 'UPDATE_LOYALTY') setHasUnsavedLoyalty(false);
    } finally {
      setSavingSection(null);
    }
  };

  if (isLoading || !settings) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-base font-medium text-slate-500">
      <div className="w-10 h-10 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
      Loading your workspace...
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-20">
      
      {/* --- PREMIUM TOP NAVIGATION --- */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-[1300px] mx-auto px-6 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => router.push("/dashboard")} className="text-slate-500 hover:text-indigo-600 text-sm font-bold transition-colors flex items-center gap-1">
              <span>&larr;</span> Dashboard
            </button>
            <div className="h-6 w-[2px] bg-slate-200"></div>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Growth & Marketing</h1>
          </div>
          
          <div className="flex bg-slate-100/80 p-1.5 rounded-xl border border-slate-200 shadow-inner">
            {["CAMPAIGNS", "GLOBAL RULES", "LOYALTY"].map(tab => (
              <button 
                key={tab} onClick={() => setActiveTab(tab)}
                className={`px-5 py-2 rounded-lg text-sm font-bold transition-all duration-200 ${activeTab === tab ? 'bg-white text-indigo-700 shadow-md transform scale-105' : 'text-slate-500 hover:text-slate-800'}`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-[1300px] mx-auto px-6 mt-8">
        
        {/* ========================================== */}
        {/* TAB 1: MENU ITEM CAMPAIGNS & COMBO BUILDER */}
        {/* ========================================== */}
        {activeTab === "CAMPAIGNS" && (
          <div className="flex flex-col md:flex-row gap-8 items-start animate-fade-in">
            
            {/* LEFT: Premium Menu Selector */}
            <div className="w-full md:w-80 bg-white rounded-2xl border border-slate-200 flex flex-col h-[75vh] shadow-lg overflow-hidden">
              <div className="p-4 border-b border-slate-100 bg-slate-50">
                <input 
                  type="text" placeholder="Search menu items..." 
                  className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-shadow"
                />
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
                {items.map(item => {
                  const isActive = selectedItemId === item.id;
                  const hasPromo = item.isHero || item.promotionLabel;
                  return (
                    <button 
                      key={item.id} onClick={() => handleSelectItem(item)}
                      className={`w-full text-left px-4 py-3 rounded-xl text-base transition-all flex justify-between items-center border ${isActive ? 'bg-indigo-50 border-indigo-300 shadow-sm transform scale-[1.02]' : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200'}`}
                    >
                      <span className={`truncate pr-2 font-semibold ${isActive ? 'text-indigo-800' : 'text-slate-700'}`}>{item.name}</span>
                      {hasPromo && <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT: High-End Campaign Editor */}
            {draftItem && (
              <div className="flex-1 w-full bg-white rounded-2xl border border-slate-200 p-8 shadow-lg relative overflow-hidden">
                {/* Decorative background element */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full blur-3xl -z-10 opacity-60 translate-x-1/2 -translate-y-1/2"></div>
                
                <div className="flex justify-between items-start mb-8 border-b border-slate-100 pb-6">
                  <div>
                    <h2 className="text-3xl font-black text-slate-800 tracking-tight">{draftItem.name}</h2>
                    <div className="flex items-center gap-4 mt-2">
                      <p className="text-sm text-slate-500 font-semibold bg-slate-100 px-3 py-1 rounded-full">Base: ₹{draftItem.price}</p>
                      <p className="text-sm text-indigo-600 font-semibold bg-indigo-50 px-3 py-1 rounded-full">Sales: {draftItem.totalSold} units</p>
                    </div>
                  </div>
                  <button 
                    onClick={pushItemCampaign} disabled={savingSection === 'UPDATE_ITEMS'}
                    className="bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white px-8 py-3 rounded-xl text-sm font-bold transition-all shadow-lg hover:shadow-indigo-500/30 active:scale-95 disabled:opacity-50"
                  >
                    {savingSection === 'UPDATE_ITEMS' ? "Saving..." : "Save Campaign"}
                  </button>
                </div>

                {/* Strategy Selector - Colored & Interactive */}
                <div className="mb-8">
                  <label className="block text-sm font-bold text-slate-700 mb-3">Display Strategy</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[
                      { label: "Bestseller", id: "Bestseller", color: "blue" },
                      { label: "Hero Product", isHero: true, color: "amber" },
                      { label: "Combo Deal", id: "Combo Deal", color: "purple" },
                      { label: "Chef Special", id: "Chef Special", color: "emerald" }
                    ].map(strategy => {
                      const isActive = strategy.isHero ? draftItem.isHero : draftItem.promotionLabel === strategy.label;
                      
                      // Dynamic colors based on selection
                      let colorClasses = "bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50";
                      if (isActive) {
                        if (strategy.color === 'blue') colorClasses = "bg-blue-50 border-blue-400 text-blue-700 shadow-md transform -translate-y-1";
                        if (strategy.color === 'amber') colorClasses = "bg-amber-50 border-amber-400 text-amber-700 shadow-md transform -translate-y-1";
                        if (strategy.color === 'purple') colorClasses = "bg-purple-50 border-purple-400 text-purple-700 shadow-md transform -translate-y-1";
                        if (strategy.color === 'emerald') colorClasses = "bg-emerald-50 border-emerald-400 text-emerald-700 shadow-md transform -translate-y-1";
                      }

                      return (
                        <button
                          key={strategy.label} type="button"
                          onClick={() => {
                            if (strategy.isHero) setDraftItem({ ...draftItem, isHero: !draftItem.isHero, promotionLabel: null });
                            else setDraftItem({ ...draftItem, promotionLabel: isActive ? null : strategy.label, isHero: false });
                          }}
                          className={`px-4 py-3 rounded-xl border-2 text-sm font-bold transition-all text-center ${colorClasses}`}
                        >
                          {strategy.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Combo Builder - Soft Indigo Styling */}
                {draftItem.promotionLabel === "Combo Deal" && (
                  <div className="mb-8 bg-indigo-50 border-2 border-indigo-100 rounded-2xl p-6 shadow-inner animate-fade-in">
                    <label className="block text-sm font-black text-indigo-800 mb-3">Select Bundle Items</label>
                    <div className="flex flex-wrap gap-3">
                      {items.filter(i => i.id !== draftItem.id).slice(0, 15).map(menuItem => {
                        const isSelected = comboAdditions.includes(menuItem.name);
                        return (
                          <button 
                            key={menuItem.id} onClick={() => toggleComboItem(menuItem.name)}
                            className={`px-4 py-2 rounded-lg text-sm font-semibold border-2 transition-colors ${isSelected ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' : 'bg-white text-slate-600 border-indigo-200 hover:bg-indigo-100'}`}
                          >
                            {isSelected ? '✓ ' : '+ '} {menuItem.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Text & Pricing Inputs */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Custom Display Text</label>
                    <input 
                      type="text" placeholder="e.g. Perfect for 2 people" value={draftItem.promotionText || ""}
                      onChange={e => setDraftItem({ ...draftItem, promotionText: e.target.value })}
                      className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl px-4 py-3 text-base text-slate-900 focus:bg-white focus:border-indigo-400 outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Override Price (₹)</label>
                    <input 
                      type="number" placeholder="Optional discount price" value={draftItem.discountPrice || ""}
                      onChange={e => setDraftItem({ ...draftItem, discountPrice: e.target.value })}
                      className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl px-4 py-3 text-base font-bold text-slate-900 focus:bg-white focus:border-indigo-400 outline-none transition-colors"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================== */}
        {/* TAB 2: GLOBAL RULES (Banner & Flash Deals) */}
        {/* ========================================== */}
        {activeTab === "GLOBAL RULES" && (
          <div className="max-w-3xl mx-auto space-y-8 animate-fade-in">
             
             {/* Announcement Banner */}
             <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-md relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-blue-500"></div>
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h2 className="text-xl font-black text-slate-800">Announcement Banner</h2>
                    <p className="text-sm font-medium text-slate-500 mt-1">Global text displayed at the top of the customer menu.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" checked={settings.bannerActive} onChange={(e) => { setSettings({...settings, bannerActive: e.target.checked}); setHasUnsavedSettings(true); }} />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-500"></div>
                  </label>
                </div>

                <input 
                  type="text" placeholder="Banner text..." value={settings.bannerText || ""}
                  onChange={e => { setSettings({...settings, bannerText: e.target.value}); setHasUnsavedSettings(true); }}
                  className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl px-4 py-3 text-base font-medium mb-2 focus:border-blue-400 outline-none transition-colors"
                  disabled={!settings.bannerActive}
                />
             </div>

             {/* Flash Deal */}
             <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-md relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-orange-500"></div>
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h2 className="text-xl font-black text-slate-800">Time-Bound Flash Deal</h2>
                    <p className="text-sm font-medium text-slate-500 mt-1">Automated percentage discount applied to all items.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" checked={settings.flashDealActive} onChange={(e) => { setSettings({...settings, flashDealActive: e.target.checked}); setHasUnsavedSettings(true); }} />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500"></div>
                  </label>
                </div>

                <div className={`grid grid-cols-1 md:grid-cols-3 gap-6 ${!settings.flashDealActive && 'opacity-50 pointer-events-none'}`}>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Start Time</label>
                    <input type="time" value={settings.flashDealStartTime || ""} onChange={e => { setSettings({...settings, flashDealStartTime: e.target.value}); setHasUnsavedSettings(true); }} className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl px-4 py-3 text-base font-bold outline-none focus:border-orange-400 transition-colors" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">End Time</label>
                    <input type="time" value={settings.flashDealEndTime || ""} onChange={e => { setSettings({...settings, flashDealEndTime: e.target.value}); setHasUnsavedSettings(true); }} className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl px-4 py-3 text-base font-bold outline-none focus:border-orange-400 transition-colors" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Discount %</label>
                    <input type="number" placeholder="e.g. 15" value={settings.flashDealDiscount || ""} onChange={e => { setSettings({...settings, flashDealDiscount: parseFloat(e.target.value)}); setHasUnsavedSettings(true); }} className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl px-4 py-3 text-base font-black text-orange-600 outline-none focus:border-orange-400 transition-colors" />
                  </div>
                </div>
             </div>

             <div className="flex justify-end pt-4">
               <button 
                 onClick={() => pushSettings('UPDATE_SETTINGS', settings)} disabled={!hasUnsavedSettings || savingSection === 'UPDATE_SETTINGS'}
                 className="bg-slate-900 hover:bg-black text-white px-8 py-3.5 rounded-xl text-base font-bold transition-transform active:scale-95 shadow-lg disabled:opacity-50"
               >
                 {savingSection === 'UPDATE_SETTINGS' ? "Saving..." : "Save Global Rules"}
               </button>
             </div>
          </div>
        )}

        {/* ========================================== */}
        {/* TAB 3: LOYALTY PROGRAM */}
        {/* ========================================== */}
        {activeTab === "LOYALTY" && (
           <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 shadow-md relative overflow-hidden animate-fade-in">
            <div className="absolute top-0 left-0 w-2 h-full bg-emerald-500"></div>
            <div className="flex justify-between items-center mb-8 border-b border-slate-100 pb-6">
              <div>
                <h2 className="text-2xl font-black text-slate-800">Customer Loyalty Rules</h2>
                <p className="text-sm font-medium text-slate-500 mt-1">Define metrics to reward your returning customers.</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" checked={loyalty.isActive} onChange={(e) => { setLoyalty({...loyalty, isActive: e.target.checked}); setHasUnsavedLoyalty(true); }} />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
              </label>
            </div>

            <div className={`space-y-8 ${!loyalty.isActive && 'opacity-50 pointer-events-none'}`}>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Target Monthly Visits</label>
                  <input type="number" value={loyalty.targetVisits} onChange={e => { setLoyalty({...loyalty, targetVisits: parseInt(e.target.value)}); setHasUnsavedLoyalty(true); }} className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl px-4 py-3 text-base font-bold outline-none focus:border-emerald-500 transition-colors" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Minimum Spend / Visit (₹)</label>
                  <input type="number" value={loyalty.minSpendPerVisit} onChange={e => { setLoyalty({...loyalty, minSpendPerVisit: parseFloat(e.target.value)}); setHasUnsavedLoyalty(true); }} className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl px-4 py-3 text-base font-bold outline-none focus:border-emerald-500 transition-colors" />
                </div>
              </div>

              <div className="bg-emerald-50/50 border border-emerald-100 rounded-2xl p-6">
                <label className="block text-sm font-black text-emerald-800 mb-3">Reward Configuration</label>
                <div className="flex flex-wrap gap-3 mb-4">
                  {['PERCENTAGE', 'FLAT', 'COUPON'].map(type => (
                    <button key={type} type="button" onClick={() => { setLoyalty({...loyalty, rewardType: type}); setHasUnsavedLoyalty(true); }} className={`px-5 py-2.5 text-sm font-bold rounded-lg border-2 transition-all ${loyalty.rewardType === type ? 'bg-emerald-600 text-white border-emerald-600 shadow-md transform -translate-y-0.5' : 'bg-white text-slate-600 border-emerald-200 hover:bg-emerald-50'}`}>
                      {type === 'PERCENTAGE' ? '% Discount' : type === 'FLAT' ? 'Flat ₹ Off' : 'Custom Code'}
                    </button>
                  ))}
                </div>
                <input 
                  type={loyalty.rewardType === 'COUPON' ? 'text' : 'number'} 
                  placeholder={loyalty.rewardType === 'COUPON' ? 'Enter Code (e.g. VIP20)' : 'Enter Value'} 
                  value={loyalty.rewardType === 'COUPON' ? loyalty.couponCode || "" : loyalty.rewardValue} 
                  onChange={e => { setLoyalty(loyalty.rewardType === 'COUPON' ? {...loyalty, couponCode: e.target.value} : {...loyalty, rewardValue: parseFloat(e.target.value)}); setHasUnsavedLoyalty(true); }} 
                  className="w-full bg-white border-2 border-emerald-200 rounded-xl px-4 py-3 text-base font-black text-emerald-700 outline-none focus:border-emerald-500 transition-colors" 
                />
              </div>
              
              <div className="flex justify-end pt-4 border-t border-slate-100">
                <button 
                  onClick={() => pushSettings('UPDATE_LOYALTY', loyalty)} disabled={!hasUnsavedLoyalty || savingSection === 'UPDATE_LOYALTY'}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3.5 rounded-xl text-base font-bold transition-transform active:scale-95 shadow-lg shadow-emerald-500/30 disabled:opacity-50"
                >
                  {savingSection === 'UPDATE_LOYALTY' ? "Saving..." : "Save Loyalty Rules"}
                </button>
              </div>
            </div>
           </div>
        )}

      </div>
      
      {/* Scrollbar styling for the menu list */}
      <style dangerouslySetInnerHTML={{__html: `.custom-scrollbar::-webkit-scrollbar { width: 4px; } .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; } .animate-fade-in { animation: fadeIn 0.3s ease-in-out; } @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }`}} />
    </div>
  );
}