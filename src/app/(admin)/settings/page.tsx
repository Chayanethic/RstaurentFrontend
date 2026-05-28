"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Loader2, Save } from "lucide-react"; // 🚨 Added Loader icon

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

type CustomTax = { id: string; name: string; rate: string; };

export default function HotelSettings() {
  const router = useRouter();
  const [hotelId, setHotelId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // 🚨 PREMUIM UI: Independent loading states for each section!
  const [savingStates, setSavingStates] = useState({
    identity: false,
    routing: false,
    taxes: false,
    payment: false,
    kiosk: false
  });

  const [formData, setFormData] = useState({
    name: "", address: "", upiId: "", gstNumber: "", kioskPin: "1234", dineInApprovalRule: "AUTO_ONLINE_ONLY"
  });

  const [customTaxes, setCustomTaxes] = useState<CustomTax[]>([{ id: "default-1", name: "GST", rate: "5" }]);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.push("/login");

      const res = await fetch(`${BACKEND_URL}/api/setup-hotel`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: session.user.email }),
      });
      const data = await res.json();
      
      if (data.hotelId) {
        setHotelId(data.hotelId);
        await fetchHotelDetails(data.hotelId);
      }
    };
    init();
  }, [router]);

  const fetchHotelDetails = async (id: string) => {
    try {
     const res = await fetch(`${BACKEND_URL}/api/hotel?hotelId=${id}&_t=${Date.now()}`, { cache: 'no-store' });
      
      if (res.ok) {
        const hotel = await res.json();
        setFormData({
          name: hotel.name || "", address: hotel.address || "",
          upiId: hotel.upiId || "", gstNumber: hotel.gstNumber || "",
          kioskPin: hotel.kioskPin || "1234",
          dineInApprovalRule: hotel.dineInApprovalRule || "AUTO_ONLINE_ONLY" 
        });

        let loadedTaxes: CustomTax[] = [];
        if (typeof hotel.customTaxes === 'string') {
          try { loadedTaxes = JSON.parse(hotel.customTaxes); } catch(e) {}
        } else if (Array.isArray(hotel.customTaxes)) {
          loadedTaxes = hotel.customTaxes;
        }

        if (loadedTaxes.length > 0) setCustomTaxes(loadedTaxes);
        else setCustomTaxes([{ id: "default-1", name: "GST", rate: "5" }]);
      }
    } catch (error) { toast.error("Failed to load settings"); } finally { setIsLoading(false); }
  };

  const addTax = () => setCustomTaxes([...customTaxes, { id: Date.now().toString(), name: "", rate: "" }]);
  const removeTax = (id: string) => setCustomTaxes(customTaxes.filter(tax => tax.id !== id));
  const updateTax = (id: string, field: "name" | "rate", value: string) => setCustomTaxes(customTaxes.map(tax => tax.id === id ? { ...tax, [field]: value } : tax));

  // 🚨 OPTIMIZED PARTIAL SAVE: Only sends the exact fields we want to update!
  const saveSection = async (section: keyof typeof savingStates, payload: any) => {
    setSavingStates(prev => ({ ...prev, [section]: true }));
    try {
      const res = await fetch(`${BACKEND_URL}/api/hotel`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hotelId, ...payload })
      });

      if (res.ok) {
        toast.success("Settings updated successfully!");
      } else toast.error("Failed to save settings.");
    } catch (error) { 
      toast.error("Network error while saving."); 
    } finally { 
      setSavingStates(prev => ({ ...prev, [section]: false })); 
    }
  };

  if (isLoading) return <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50"><div className="w-12 h-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mb-4"></div></div>;

  return (
   <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-24 relative overflow-x-hidden">
      <div className="absolute top-0 right-1/4 w-[600px] h-[400px] bg-emerald-400/10 rounded-full blur-[120px] pointer-events-none -translate-y-1/2"></div>
      
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-xl border-b border-emerald-100 shadow-sm">
        <div className="max-w-[800px] mx-auto px-4 sm:px-6 h-16 flex items-center gap-4">
          <button type="button" onClick={() => router.push("/dashboard")} className="w-8 h-8 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-lg flex items-center justify-center transition-colors font-black shadow-sm">&larr;</button>
          <div className="h-6 w-[2px] bg-slate-200"></div>
          <h1 className="text-xl font-black text-slate-800 tracking-tight">System Settings</h1>
        </div>
      </header>

      <div className="max-w-[800px] mx-auto px-4 sm:px-6 mt-8 relative z-10 space-y-6 animate-slide-up">
        
        {/* SECTION 1: IDENTITY */}
        <div className="bg-white rounded-[2rem] border border-slate-100 p-6 sm:p-8 shadow-sm">
          <div className="border-b border-slate-100 pb-4 mb-6 flex justify-between items-center">
            <h2 className="text-xl font-black text-slate-900">Restaurant Identity</h2>
          </div>
          <div className="space-y-5">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Restaurant Name</label>
              <input type="text" placeholder="e.g. The Grand Kitchen" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-base font-black text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Full Address</label>
              <textarea rows={3} placeholder="Address for printed receipts" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 focus:bg-white focus:border-emerald-500 focus:outline-none resize-none" />
            </div>
            <div className="pt-2 border-t border-slate-100">
               <button onClick={() => saveSection("identity", { name: formData.name, address: formData.address })} disabled={savingStates.identity} className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest disabled:opacity-50 transition-all ml-auto block flex items-center gap-2">
                 {savingStates.identity ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Save Identity
               </button>
            </div>
          </div>
        </div>

        {/* SECTION 2: TABLE ROUTING */}
        <div className="bg-white rounded-[2rem] border border-slate-100 p-6 sm:p-8 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-500"></div>
          <div className="border-b border-slate-100 pb-4 mb-6 pl-2">
             <h2 className="text-xl font-black text-slate-900">Table Order Routing</h2>
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Control how customer QR orders reach the kitchen</p>
          </div>
          
          <div className="space-y-3 pl-2">
            <label className={`block p-4 rounded-xl border-2 cursor-pointer transition-all ${formData.dineInApprovalRule === "AUTO_ONLINE_ONLY" ? "border-amber-500 bg-amber-50" : "border-slate-100 hover:border-slate-300"}`}>
              <div className="flex items-center gap-3">
                <input type="radio" name="routingRule" value="AUTO_ONLINE_ONLY" checked={formData.dineInApprovalRule === "AUTO_ONLINE_ONLY"} onChange={e => setFormData({...formData, dineInApprovalRule: e.target.value})} className="w-5 h-5 accent-amber-600" />
                <div>
                  <p className="font-black text-slate-900 text-sm">Smart Hybrid (Recommended)</p>
                  <p className="text-xs font-bold text-slate-500 leading-snug mt-1">Online paid orders auto-route to the kitchen. Cash orders must be manually approved by a waiter on the Floor Plan.</p>
                </div>
              </div>
            </label>

            <label className={`block p-4 rounded-xl border-2 cursor-pointer transition-all ${formData.dineInApprovalRule === "MANUAL_ALL" ? "border-amber-500 bg-amber-50" : "border-slate-100 hover:border-slate-300"}`}>
              <div className="flex items-center gap-3">
                <input type="radio" name="routingRule" value="MANUAL_ALL" checked={formData.dineInApprovalRule === "MANUAL_ALL"} onChange={e => setFormData({...formData, dineInApprovalRule: e.target.value})} className="w-5 h-5 accent-amber-600" />
                <div>
                  <p className="font-black text-slate-900 text-sm">Strict Manual Approval</p>
                  <p className="text-xs font-bold text-slate-500 leading-snug mt-1">Every table QR order is held. A waiter must manually approve every single order before the chef sees it.</p>
                </div>
              </div>
            </label>

            <label className={`block p-4 rounded-xl border-2 cursor-pointer transition-all ${formData.dineInApprovalRule === "AUTO_ALL" ? "border-amber-500 bg-amber-50" : "border-slate-100 hover:border-slate-300"}`}>
              <div className="flex items-center gap-3">
                <input type="radio" name="routingRule" value="AUTO_ALL" checked={formData.dineInApprovalRule === "AUTO_ALL"} onChange={e => setFormData({...formData, dineInApprovalRule: e.target.value})} className="w-5 h-5 accent-amber-600" />
                <div>
                  <p className="font-black text-slate-900 text-sm">Instant Auto-Route</p>
                  <p className="text-xs font-bold text-slate-500 leading-snug mt-1">All table orders (Cash & Online) go directly to the kitchen display instantly. <span className="text-rose-500">Warning: Risk of prank cash orders.</span></p>
                </div>
              </div>
            </label>
            
            <div className="pt-4 border-t border-slate-100">
               <button onClick={() => saveSection("routing", { dineInApprovalRule: formData.dineInApprovalRule })} disabled={savingStates.routing} className="bg-amber-600 hover:bg-amber-700 text-white px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest disabled:opacity-50 transition-all ml-auto block flex items-center gap-2">
                 {savingStates.routing ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Save Routing
               </button>
            </div>
          </div>
        </div>

        {/* SECTION 3: TAXES */}
        <div className="bg-white rounded-[2rem] border border-slate-100 p-6 sm:p-8 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-500"></div>
          <div className="border-b border-slate-100 pb-4 mb-6 pl-2"><h2 className="text-xl font-black text-slate-900">Billing & Taxation</h2></div>
          <div className="space-y-6 pl-2">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">GSTIN (Optional)</label>
              <input type="text" placeholder="e.g. 22AAAAA0000A1Z5" value={formData.gstNumber} onChange={e => setFormData({...formData, gstNumber: e.target.value})} className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none uppercase" />
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5">
              <label className="block text-[10px] font-black text-slate-800 uppercase tracking-widest mb-4">Tax Breakdown</label>
              <div className="space-y-3">
                {customTaxes.map((tax) => (
                  <div key={tax.id} className="flex gap-3 items-end bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                    <div className="flex-1"><label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Tax Name</label><input type="text" required placeholder="CGST" value={tax.name} onChange={e => updateTax(tax.id, "name", e.target.value)} className="w-full bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 text-sm font-bold focus:border-blue-500 focus:outline-none" /></div>
                    <div className="w-24"><label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Rate (%)</label><input type="number" min="0" step="0.1" required placeholder="2.5" value={tax.rate} onChange={e => updateTax(tax.id, "rate", e.target.value)} className="w-full bg-blue-50 border border-blue-100 rounded-lg px-3 py-2 text-sm font-black text-blue-700 focus:border-blue-500 focus:outline-none" /></div>
                    <button type="button" onClick={() => removeTax(tax.id)} className="w-10 h-[38px] flex items-center justify-center bg-rose-50 text-rose-500 rounded-lg hover:bg-rose-100">&times;</button>
                  </div>
                ))}
              </div>
              <button type="button" onClick={addTax} className="mt-4 flex items-center gap-2 text-[10px] font-black text-blue-600 uppercase tracking-widest hover:text-blue-700"><span className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center">+</span> Add Another Tax</button>
            </div>
            
            <div className="pt-2 border-t border-slate-100">
               <button onClick={() => saveSection("taxes", { gstNumber: formData.gstNumber, customTaxes: customTaxes.filter(t => t.name.trim() !== "" && t.rate !== "") })} disabled={savingStates.taxes} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest disabled:opacity-50 transition-all ml-auto block flex items-center gap-2">
                 {savingStates.taxes ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Save Taxes
               </button>
            </div>
          </div>
        </div>

        {/* SECTION 4: PAYMENT */}
        <div className="bg-white rounded-[2rem] border border-slate-100 p-6 sm:p-8 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500"></div>
          <div className="border-b border-slate-100 pb-4 mb-6 pl-2"><h2 className="text-xl font-black text-slate-900">Payment Integration</h2></div>
          <div className="space-y-5 pl-2">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Official UPI ID</label>
              <input type="text" placeholder="e.g. restaurant@okhdfcbank" value={formData.upiId} onChange={e => setFormData({...formData, upiId: e.target.value})} className="w-full px-4 py-3.5 bg-emerald-50 border-2 border-emerald-100 rounded-xl text-base font-black text-emerald-900 focus:border-emerald-500 focus:outline-none" />
            </div>
            <div className="pt-2 border-t border-slate-100">
               <button onClick={() => saveSection("payment", { upiId: formData.upiId })} disabled={savingStates.payment} className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest disabled:opacity-50 transition-all ml-auto block flex items-center gap-2">
                 {savingStates.payment ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Save UPI
               </button>
            </div>
          </div>
        </div>

        {/* SECTION 5: KIOSK PIN */}
        <div className="bg-white rounded-[2rem] border border-slate-100 p-6 sm:p-8 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-purple-500"></div>
          <div className="border-b border-slate-100 pb-4 mb-6 pl-2"><h2 className="text-xl font-black text-slate-900">Kiosk Access</h2></div>
          <div className="pl-2">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Security PIN</label>
            <input type="text" maxLength={4} placeholder="e.g. 1234" value={formData.kioskPin} onChange={e => setFormData({...formData, kioskPin: e.target.value.replace(/\D/g, '')})} className="w-full max-w-[200px] bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-xl font-black tracking-[0.5em] mb-4" />
            
            <div className="pt-2 border-t border-slate-100">
               <button onClick={() => saveSection("kiosk", { kioskPin: formData.kioskPin })} disabled={savingStates.kiosk} className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest disabled:opacity-50 transition-all ml-auto block flex items-center gap-2">
                 {savingStates.kiosk ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Save Security PIN
               </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
