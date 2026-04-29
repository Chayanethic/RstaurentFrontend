"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Lock, Delete, CheckCircle2, ArrowLeft, Settings, MonitorSmartphone, ChefHat } from "lucide-react";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function KioskTerminalSettings() {
  const params = useParams();
  const router = useRouter();
  const hotelId = params?.hotelId as string;

  // Security State
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);

  // Terminal Settings State
  const [terminalSettings, setTerminalSettings] = useState({ sendToKitchen: true });

  // 1. Load Settings on Mount
  useEffect(() => {
    const saved = localStorage.getItem(`kiosk_settings_${hotelId}`);
    if (saved) {
      setTerminalSettings(JSON.parse(saved));
    }
  }, [hotelId]);

  // 2. PIN Verification Logic
  const handlePinSubmit = async () => {
    if (pinInput.length !== 4) return;
    setIsVerifying(true);

    try {
      const res = await fetch(`${BACKEND_URL}/api/hotel/verify-kiosk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hotelId, pin: pinInput }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setIsUnlocked(true);
        toast.success("Settings Unlocked!");
      } else {
        toast.error("Incorrect PIN");
        setPinInput("");
      }
    } catch (error) {
      toast.error("Server Error. Check connection.");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleNumpad = (num: string) => {
    if (pinInput.length < 4) setPinInput(prev => prev + num);
  };

  // 3. Toggle & Save Setting
  const toggleKitchenSetting = () => {
    const newSettings = { ...terminalSettings, sendToKitchen: !terminalSettings.sendToKitchen };
    setTerminalSettings(newSettings);
    localStorage.setItem(`kiosk_settings_${hotelId}`, JSON.stringify(newSettings));
    toast.success(newSettings.sendToKitchen ? "Orders will be sent to Kitchen!" : "Orders will skip Kitchen!");
  };

  // ==========================================
  // RENDER: SECURE LOCK SCREEN
  // ==========================================
  if (!isUnlocked) {
    return (
      <div className="flex flex-col items-center justify-center h-[100dvh] w-full bg-slate-950 text-white selection:bg-emerald-500/30 relative">
        <Toaster position="top-center" />
        
        {/* Back Button */}
        <button onClick={() => router.push(`/kiosk/${hotelId}`)} className="absolute top-6 left-6 flex items-center gap-2 text-slate-400 hover:text-white transition-colors bg-slate-900 px-4 py-2 rounded-xl font-bold uppercase tracking-widest text-xs border border-slate-800">
          <ArrowLeft size={16} /> Back to POS
        </button>

        <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mb-8 shadow-2xl border border-slate-700">
          <Settings size={32} className="text-slate-300" />
        </div>
        <h1 className="text-3xl font-black tracking-tight mb-2">Terminal Settings</h1>
        <p className="text-slate-400 font-bold tracking-widest uppercase text-sm mb-10">Enter 4-Digit Manager PIN</p>

        {/* PIN Dots */}
        <div className="flex gap-4 mb-12">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className={`w-6 h-6 rounded-full border-2 transition-all duration-200 ${
              pinInput.length > index ? "bg-emerald-500 border-emerald-500 scale-110 shadow-[0_0_15px_rgba(16,185,129,0.5)]" : "border-slate-700 bg-slate-900"
            }`} />
          ))}
        </div>

        {/* Numpad */}
        <div className="grid grid-cols-3 gap-4 max-w-xs">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <button key={num} onClick={() => handleNumpad(num.toString())} className="w-20 h-20 bg-slate-900 rounded-2xl text-3xl font-black hover:bg-slate-800 active:scale-95 transition-all border border-slate-800">
              {num}
            </button>
          ))}
          <button onClick={() => setPinInput(prev => prev.slice(0, -1))} className="w-20 h-20 bg-rose-950/30 text-rose-500 rounded-2xl flex items-center justify-center hover:bg-rose-900/40 active:scale-95 transition-all border border-rose-900/50">
            <Delete size={28} />
          </button>
          <button onClick={() => handleNumpad("0")} className="w-20 h-20 bg-slate-900 rounded-2xl text-3xl font-black hover:bg-slate-800 active:scale-95 transition-all border border-slate-800">
            0
          </button>
          <button onClick={handlePinSubmit} disabled={pinInput.length !== 4 || isVerifying} className="w-20 h-20 bg-emerald-600 text-white rounded-2xl flex items-center justify-center hover:bg-emerald-500 active:scale-95 transition-all shadow-lg disabled:opacity-50">
            <CheckCircle2 size={32} />
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER: TERMINAL SETTINGS PANEL
  // ==========================================
  return (
    <div className="h-[100dvh] w-full bg-[#f8faf9] flex flex-col items-center p-6 selection:bg-emerald-200">
      <Toaster position="top-center" />
      
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-[2rem] shadow-xl overflow-hidden mt-10">
        
        {/* Header */}
        <div className="bg-slate-900 p-6 sm:p-8 flex justify-between items-center text-white">
          <div>
            <h1 className="text-2xl font-black flex items-center gap-2 tracking-tight">
              <MonitorSmartphone size={24} className="text-emerald-400"/> Terminal Config
            </h1>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Local Device Settings</p>
          </div>
          <button onClick={() => router.push(`/kiosk/${hotelId}`)} className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all">
            Done
          </button>
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8 space-y-6 bg-slate-50 min-h-[300px]">
          
          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
            <div className="flex gap-4 items-center pr-6">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 border ${terminalSettings.sendToKitchen ? 'bg-emerald-50 border-emerald-200 text-emerald-600' : 'bg-slate-100 border-slate-200 text-slate-400'}`}>
                <ChefHat size={20} />
              </div>
              <div className="flex flex-col">
                <span className="font-black text-slate-800 text-base">Send Orders to Kitchen (KDS)</span>
                <span className="text-[10px] font-bold text-slate-500 leading-snug mt-1 max-w-sm">
                  Turn this OFF if this specific computer is used for instant items (like water bottles or ice cream). Orders will instantly mark as "Paid & Completed" without bothering the chefs.
                </span>
              </div>
            </div>
            
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input type="checkbox" className="sr-only peer" checked={terminalSettings.sendToKitchen} onChange={toggleKitchenSetting}/>
              <div className="w-14 h-7 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-emerald-500"></div>
            </label>
          </div>

        </div>
      </div>
    </div>
  );
}