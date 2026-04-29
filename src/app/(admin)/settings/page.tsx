"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

type CustomTax = { id: string; name: string; rate: string; };

export default function HotelSettings() {
  const router = useRouter();
  const [hotelId, setHotelId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: "", address: "", upiId: "", gstNumber: "", kioskPin: "1234"
  });

  const [customTaxes, setCustomTaxes] = useState<CustomTax[]>([{ id: "default-1", name: "GST", rate: "5" }]);
  const [isFirstTimeSetup, setIsFirstTimeSetup] = useState(false);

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
          kioskPin: hotel.kioskPin || "1234"
        });

        let loadedTaxes: CustomTax[] = [];
        if (typeof hotel.customTaxes === 'string') {
          try { loadedTaxes = JSON.parse(hotel.customTaxes); } catch(e) {}
        } else if (Array.isArray(hotel.customTaxes)) {
          loadedTaxes = hotel.customTaxes;
        }

        if (loadedTaxes.length > 0) setCustomTaxes(loadedTaxes);
        else if (hotel.taxName) setCustomTaxes([{ id: "migrated-1", name: hotel.taxName, rate: hotel.taxPercentage?.toString() || "0" }]);
        else setCustomTaxes([{ id: "default-1", name: "GST", rate: "5" }]);

        if (!hotel.address) setIsFirstTimeSetup(true);
      }
    } catch (error) { toast.error("Failed to load settings"); } finally { setIsLoading(false); }
  };

  const addTax = () => setCustomTaxes([...customTaxes, { id: Date.now().toString(), name: "", rate: "" }]);
  const removeTax = (id: string) => setCustomTaxes(customTaxes.filter(tax => tax.id !== id));
  const updateTax = (id: string, field: "name" | "rate", value: string) => setCustomTaxes(customTaxes.map(tax => tax.id === id ? { ...tax, [field]: value } : tax));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const validTaxes = customTaxes.filter(t => t.name.trim() !== "" && t.rate !== "");

    try {
      const res = await fetch(`${BACKEND_URL}/api/hotel`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hotelId, ...formData, customTaxes: validTaxes })
      });

      if (res.ok) {
        toast.success("Settings saved successfully!");
        setCustomTaxes(validTaxes.length > 0 ? validTaxes : [{ id: "default-1", name: "", rate: "" }]);
        setIsFirstTimeSetup(false);
      } else toast.error("Failed to save settings.");
    } catch (error) { toast.error("Network error while saving."); } finally { setIsSaving(false); }
  };

  if (isLoading) return <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50"><div className="w-12 h-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mb-4"></div></div>;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-24 relative overflow-hidden">
      <div className="absolute top-0 right-1/4 w-[600px] h-[400px] bg-emerald-400/10 rounded-full blur-[120px] pointer-events-none -translate-y-1/2"></div>
      
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-xl border-b border-emerald-100 shadow-sm">
        <div className="max-w-[800px] mx-auto px-4 sm:px-6 h-16 flex items-center gap-4">
          <button type="button" onClick={() => router.push("/dashboard")} className="w-8 h-8 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-lg flex items-center justify-center transition-colors font-black shadow-sm">&larr;</button>
          <div className="h-6 w-[2px] bg-slate-200"></div>
          <h1 className="text-xl font-black text-slate-800 tracking-tight">System Settings</h1>
        </div>
      </header>

      <div className="max-w-[800px] mx-auto px-4 sm:px-6 mt-8 relative z-10">
        <form onSubmit={handleSave} className="space-y-6 animate-slide-up">
          
          <div className="bg-white rounded-[2rem] border border-slate-100 p-6 sm:p-8 shadow-sm">
            <div className="border-b border-slate-100 pb-4 mb-6"><h2 className="text-xl font-black text-slate-900">Restaurant Identity</h2></div>
            <div className="space-y-5">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Restaurant Name</label>
                <input type="text" required placeholder="e.g. The Grand Kitchen" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-base font-black text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none" />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Full Address</label>
                <textarea required rows={3} placeholder="Address for printed receipts" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 focus:bg-white focus:border-emerald-500 focus:outline-none resize-none" />
              </div>
            </div>
          </div>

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
                      <button type="button" onClick={() => removeTax(tax.id)} className="w-10 h-[38px] flex items-center justify-center bg-rose-50 text-rose-500 rounded-lg">&times;</button>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={addTax} className="mt-4 flex items-center gap-2 text-[10px] font-black text-blue-600 uppercase tracking-widest"><span className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center">+</span> Add Another Tax</button>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[2rem] border border-slate-100 p-6 sm:p-8 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500"></div>
            <div className="border-b border-slate-100 pb-4 mb-6 pl-2"><h2 className="text-xl font-black text-slate-900">Payment Integration</h2></div>
            <div className="space-y-5 pl-2">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Official UPI ID</label>
                <input type="text" placeholder="e.g. restaurant@okhdfcbank" value={formData.upiId} onChange={e => setFormData({...formData, upiId: e.target.value})} className="w-full px-4 py-3.5 bg-emerald-50 border-2 border-emerald-100 rounded-xl text-base font-black text-emerald-900 focus:border-emerald-500 focus:outline-none" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[2rem] border border-slate-100 p-6 sm:p-8 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1.5 h-full bg-purple-500"></div>
            <div className="border-b border-slate-100 pb-4 mb-6 pl-2"><h2 className="text-xl font-black text-slate-900">Kiosk Access</h2></div>
            <div className="pl-2">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Security PIN</label>
              <input type="text" maxLength={4} placeholder="e.g. 1234" value={formData.kioskPin} onChange={e => setFormData({...formData, kioskPin: e.target.value.replace(/\D/g, '')})} className="w-full max-w-[200px] bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-xl font-black tracking-[0.5em]" />
            </div>
          </div>

          <div className="pt-4 pb-10">
            <button type="submit" disabled={isSaving} className="w-full sm:w-auto sm:float-right bg-emerald-600 hover:bg-emerald-700 text-white px-10 py-4 rounded-2xl text-sm font-black uppercase tracking-widest disabled:opacity-50">{isSaving ? "Saving..." : "Save Settings ✓"}</button>
            <div className="clear-both"></div>
          </div>
        </form>
      </div>
    </div>
  );
}