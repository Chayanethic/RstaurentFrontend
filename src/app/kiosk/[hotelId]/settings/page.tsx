"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Lock, Delete, CheckCircle2, ArrowLeft, Settings, MonitorSmartphone, ChefHat, Receipt, Save, Loader2, Plus, X, FastForward, AlertTriangle } from "lucide-react";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

type CustomTax = { name: string; rate: number };

export default function KioskTerminalSettings() {
  const params = useParams();
  const router = useRouter();
  const hotelId = params?.hotelId as string;

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);

  // Global Bypass State
  const [isSmartBypassEnabled, setIsSmartBypassEnabled] = useState(false);
  const [excludedItems, setExcludedItems] = useState<string[]>([]);
  const [isSavingBypass, setIsSavingBypass] = useState(false);

  // Global Tax State
  const [globalGst, setGlobalGst] = useState<number>(5);
  const [customTaxes, setCustomTaxes] = useState<CustomTax[]>([]);
  const [newTaxName, setNewTaxName] = useState("");
  const [newTaxRate, setNewTaxRate] = useState("");
  const [isSavingTax, setIsSavingTax] = useState(false);

  // Menu Cache for Bypass
  const [categories, setCategories] = useState<any[]>([]);
  const [itemsCache, setItemsCache] = useState<any>({});
  const [activeCategoryId, setActiveCategoryId] = useState("");

  // Fetches menu items efficiently only when a category is clicked!
  useEffect(() => {
    if (!activeCategoryId || itemsCache[activeCategoryId]) return;
    const fetchItems = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/admin/categories/${activeCategoryId}/items`);
        if (res.ok) {
           const data = await res.json();
           setItemsCache((prev: any) => ({ ...prev, [activeCategoryId]: data }));
        }
      } catch (e) {}
    };
    fetchItems();
  }, [activeCategoryId]);

  const fetchKioskSettingsAndMenu = async () => {
    try {
      const [settingsRes, catRes] = await Promise.all([
        fetch(`${BACKEND_URL}/api/kiosk/settings?hotelId=${hotelId}`),
        fetch(`${BACKEND_URL}/api/admin/categories?hotelId=${hotelId}`)
      ]);
      
      if (settingsRes.ok) {
        const data = await settingsRes.json();
        setGlobalGst(data.gstPercentage ?? 5);
        setCustomTaxes(JSON.parse(data.customTaxes || "[]"));
        setIsSmartBypassEnabled(data.isSmartBypassEnabled ?? false);
        setExcludedItems(JSON.parse(data.excludedItems || "[]"));
      }
      
      if (catRes.ok) {
        const catData = await catRes.json();
        setCategories(catData);
        if (catData.length > 0) setActiveCategoryId(catData[0].id);
      }
    } catch (e) { toast.error("Could not fetch settings."); }
  };

  const handlePinSubmit = async () => {
    if (pinInput.length !== 4) return;
    setIsVerifying(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/hotel/verify-kiosk`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hotelId, pin: pinInput }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIsUnlocked(true);
        toast.success("Settings Unlocked!");
        await fetchKioskSettingsAndMenu();
      } else {
        toast.error("Incorrect PIN");
        setPinInput("");
      }
    } catch (error) { toast.error("Server Error."); } 
    finally { setIsVerifying(false); }
  };

  const handleNumpad = (num: string) => { if (pinInput.length < 4) setPinInput(prev => prev + num); };

  // --- TAX ACTIONS ---
  const addCustomTax = () => {
    if (!newTaxName.trim() || !newTaxRate) return toast.error("Enter name and rate.");
    const rate = Number(newTaxRate);
    if (rate <= 0) return toast.error("Rate must be > 0");
    setCustomTaxes([...customTaxes, { name: newTaxName.trim(), rate }]);
    setNewTaxName(""); setNewTaxRate("");
  };

  const removeCustomTax = (idx: number) => { setCustomTaxes(customTaxes.filter((_, i) => i !== idx)); };

  const saveTaxConfiguration = async () => {
    setIsSavingTax(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/kiosk/settings`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hotelId, gstPercentage: globalGst, customTaxes: JSON.stringify(customTaxes) })
      });
      if (res.ok) toast.success("Tax Settings Saved!");
      else toast.error("Failed to save taxes.");
    } catch (error) { toast.error("Connection error."); } 
    finally { setIsSavingTax(false); }
  };

  // --- BYPASS ACTIONS ---
  const toggleExcludeItem = (id: string) => {
    setExcludedItems(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const saveBypassConfiguration = async () => {
    setIsSavingBypass(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/kiosk/settings`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hotelId, isSmartBypassEnabled, excludedItems: JSON.stringify(excludedItems) })
      });
      if (res.ok) toast.success("Smart Bypass Saved!");
      else toast.error("Failed to save bypass.");
    } catch (error) { toast.error("Connection error."); } 
    finally { setIsSavingBypass(false); }
  };

  if (!isUnlocked) {
    return (
      <div className="flex flex-col items-center justify-center h-[100dvh] w-full bg-slate-950 text-white selection:bg-emerald-500/30 relative">
        <Toaster position="top-center" />
        <button onClick={() => router.push(`/kiosk/${hotelId}`)} className="absolute top-6 left-6 flex items-center gap-2 text-slate-400 hover:text-white transition-colors bg-slate-900 px-4 py-2 rounded-xl font-bold uppercase tracking-widest text-xs border border-slate-800">
          <ArrowLeft size={16} /> Back to POS
        </button>
        <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mb-8 shadow-2xl border border-slate-700">
          <Settings size={32} className="text-slate-300" />
        </div>
        <h1 className="text-3xl font-black tracking-tight mb-2">Terminal Settings</h1>
        <p className="text-slate-400 font-bold tracking-widest uppercase text-sm mb-10">Enter 4-Digit Manager PIN</p>
        <div className="flex gap-4 mb-12">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className={`w-6 h-6 rounded-full border-2 transition-all duration-200 ${ pinInput.length > index ? "bg-emerald-500 border-emerald-500 scale-110 shadow-[0_0_15px_rgba(16,185,129,0.5)]" : "border-slate-700 bg-slate-900" }`} />
          ))}
        </div>
        <div className="grid grid-cols-3 gap-4 max-w-xs">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <button key={num} onClick={() => handleNumpad(num.toString())} className="w-20 h-20 bg-slate-900 rounded-2xl text-3xl font-black hover:bg-slate-800 active:scale-95 transition-all border border-slate-800">{num}</button>
          ))}
          <button onClick={() => setPinInput(prev => prev.slice(0, -1))} className="w-20 h-20 bg-rose-950/30 text-rose-500 rounded-2xl flex items-center justify-center hover:bg-rose-900/40 active:scale-95 transition-all border border-rose-900/50"><Delete size={28} /></button>
          <button onClick={() => handleNumpad("0")} className="w-20 h-20 bg-slate-900 rounded-2xl text-3xl font-black hover:bg-slate-800 active:scale-95 transition-all border border-slate-800">0</button>
          <button onClick={handlePinSubmit} disabled={pinInput.length !== 4 || isVerifying} className="w-20 h-20 bg-emerald-600 text-white rounded-2xl flex items-center justify-center hover:bg-emerald-500 active:scale-95 transition-all shadow-lg disabled:opacity-50"><CheckCircle2 size={32} /></button>
        </div>
      </div>
    );
  }

  const activeItemsList = itemsCache[activeCategoryId] || [];

  return (
    <div className="h-[100dvh] w-full bg-[#f8faf9] flex flex-col items-center p-6 selection:bg-emerald-200 overflow-y-auto">
      <Toaster position="top-center" />
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-[2rem] shadow-xl overflow-hidden mt-6 mb-10 shrink-0">
        
        <div className="bg-slate-900 p-6 sm:p-8 flex justify-between items-center text-white sticky top-0 z-10">
          <div>
            <h1 className="text-2xl font-black flex items-center gap-2 tracking-tight">
              <MonitorSmartphone size={24} className="text-emerald-400"/> Kiosk Config
            </h1>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Smart Routing & Taxation</p>
          </div>
          <button onClick={() => router.push(`/kiosk/${hotelId}`)} className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all">
            Done
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-6 bg-slate-50 min-h-[300px]">
          
          {/* ==================================================== */}
          {/* SMART KITCHEN BYPASS CARD */}
          {/* ==================================================== */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm relative overflow-hidden">
             <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-amber-500"></div>
             
             <div className="flex justify-between items-start mb-4 pl-2">
               <div className="flex gap-4 items-center pr-6">
                 <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 border transition-colors ${isSmartBypassEnabled ? 'bg-amber-50 border-amber-200 text-amber-600' : 'bg-slate-100 border-slate-200 text-slate-400'}`}>
                   <FastForward size={20} />
                 </div>
                 <div className="flex flex-col">
                   <span className="font-black text-slate-800 text-base flex items-center gap-2">Smart Kitchen Bypass <span className="text-[8px] bg-amber-100 text-amber-600 px-2 py-0.5 rounded-full uppercase tracking-widest">Global Sync</span></span>
                   <span className="text-[10px] font-bold text-slate-500 leading-snug mt-1 max-w-sm">
                     If ON: Orders containing ONLY the selected beverages/instant items will instantly complete and skip the kitchen KDS.
                   </span>
                 </div>
               </div>
               
               <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-2">
                 <input type="checkbox" className="sr-only peer" checked={isSmartBypassEnabled} onChange={() => setIsSmartBypassEnabled(!isSmartBypassEnabled)}/>
                 <div className="w-14 h-7 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-amber-500"></div>
               </label>
             </div>

             {/* 🚨 Intelligent Warning Message */}
             {isSmartBypassEnabled && excludedItems.length === 0 && (
               <div className="ml-2 mb-4 bg-amber-50 border border-amber-200 text-amber-700 p-3 rounded-xl text-[10px] font-bold flex items-start gap-2">
                 <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                 <p>Smart Bypass is ON, but no items are selected. You must select beverage/instant items below, otherwise ALL orders will still be sent to the kitchen.</p>
               </div>
             )}

             {isSmartBypassEnabled && (
               <div className="pl-2 lg:pl-16 border-t border-slate-100 pt-4 animate-fade-in">
                 <div className="flex gap-2 overflow-x-auto pb-3 custom-scrollbar">
                    {categories.map((c: any) => (
                      <button key={c.id} onClick={() => setActiveCategoryId(c.id)} className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all ${activeCategoryId === c.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                        {c.name}
                      </button>
                    ))}
                 </div>
                 
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 max-h-[200px] overflow-y-auto custom-scrollbar pr-2">
                    {activeItemsList.length === 0 ? (
                       <div className="col-span-1 sm:col-span-2 text-center text-xs font-bold text-slate-400 py-4">Loading items...</div>
                    ) : (
                      activeItemsList.map((item: any) => {
                        const isExcluded = excludedItems.includes(item.id);
                        return (
                          <button key={item.id} onClick={() => toggleExcludeItem(item.id)} className={`px-3 py-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${isExcluded ? 'bg-amber-50 border-amber-400 shadow-sm' : 'bg-white border-slate-200 hover:border-slate-300'}`}>
                             <span className={`text-[11px] font-black truncate pr-2 ${isExcluded ? 'text-amber-900' : 'text-slate-700'}`}>{item.name}</span>
                             <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${isExcluded ? 'bg-amber-500 border-amber-500 text-white' : 'border-slate-300'}`}>
                               {isExcluded && <CheckCircle2 size={10} strokeWidth={4} />}
                             </div>
                          </button>
                        );
                      })
                    )}
                 </div>
               </div>
             )}

             <div className="mt-4 pt-4 border-t border-slate-100">
               <button onClick={saveBypassConfiguration} disabled={isSavingBypass} className="w-full sm:w-auto px-6 bg-slate-900 text-white py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-800 active:scale-95 transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 ml-auto">
                 {isSavingBypass ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Save Bypass Rules
               </button>
             </div>
          </div>

          {/* ==================================================== */}
          {/* KIOSK TAXATION CARD */}
          {/* ==================================================== */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm relative overflow-hidden">
            <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-indigo-500"></div>
            
            <div className="flex justify-between items-start mb-6 pl-2">
              <div className="flex gap-4 items-center pr-6">
                <div className="w-12 h-12 rounded-full flex items-center justify-center shrink-0 border bg-indigo-50 border-indigo-200 text-indigo-600">
                  <Receipt size={20} />
                </div>
                <div className="flex flex-col">
                  <span className="font-black text-slate-800 text-base flex items-center gap-2">Kiosk Taxation <span className="text-[8px] bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-full uppercase tracking-widest">Global Sync</span></span>
                  <span className="text-[10px] font-bold text-slate-500 leading-snug mt-1 max-w-sm">
                    Configure base GST and add custom walk-in fees.
                  </span>
                </div>
              </div>
            </div>

            <div className="pl-2 lg:pl-16 space-y-5">
               <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <span className="font-black text-sm text-slate-700">Primary GST Rate</span>
                  <div className="flex items-center gap-2">
                    <input type="number" min="0" value={globalGst} onChange={(e) => setGlobalGst(Number(e.target.value) || 0)} className="w-16 h-10 bg-slate-100 border border-slate-200 rounded-lg text-center font-black text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500/30" />
                    <span className="font-black text-slate-400">%</span>
                  </div>
               </div>

               <div className="space-y-3">
                  <span className="font-black text-[10px] uppercase tracking-widest text-slate-400">Custom Terminal Taxes</span>
                  {customTaxes.map((tax, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-200">
                       <span className="font-bold text-sm text-slate-700">{tax.name}</span>
                       <div className="flex items-center gap-3">
                          <span className="font-black text-indigo-600 bg-indigo-100 px-2 py-0.5 rounded-md text-xs">{tax.rate}%</span>
                          <button onClick={() => removeCustomTax(idx)} className="text-rose-400 hover:text-rose-600 transition-colors"><X size={16}/></button>
                       </div>
                    </div>
                  ))}

                  <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <input type="text" placeholder="Tax Name (e.g. Service Charge)" value={newTaxName} onChange={e => setNewTaxName(e.target.value)} className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm font-bold outline-none focus:border-indigo-400" />
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-1 items-center gap-1 bg-white border border-slate-200 rounded-lg pr-2 focus-within:border-indigo-400">
                        <input type="number" placeholder="Rate" value={newTaxRate} onChange={e => setNewTaxRate(e.target.value)} className="w-16 bg-transparent px-3 py-2 text-sm font-black text-center outline-none" />
                        <span className="text-slate-400 font-bold text-xs">%</span>
                      </div>
                      <button onClick={addCustomTax} className="bg-slate-900 text-white px-3 py-2 rounded-lg hover:bg-slate-800 active:scale-95 transition-transform"><Plus size={18}/></button>
                    </div>
                  </div>
               </div>

               <div className="pt-6 border-t border-slate-100">
                 <button onClick={saveTaxConfiguration} disabled={isSavingTax} className="w-full sm:w-auto px-6 bg-indigo-600 text-white py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 active:scale-95 transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 ml-auto">
                   {isSavingTax ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Save Tax Config
                 </button>
               </div>
            </div>
          </div>

        </div>
      </div>
      <style dangerouslySetInnerHTML={{__html: `.custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; } .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; } .custom-scrollbar::-webkit-scrollbar-track { background: transparent; } .animate-fade-in { animation: fadeIn 0.3s ease-out forwards; } @keyframes fadeIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }`}}/>
    </div>
  );
}