"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { Delete, CheckCircle2, ShieldCheck, AlertCircle } from "lucide-react";
import KioskMenu from "./KioskMenu"; 

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function KioskApp() {
  const params = useParams();
  const hotelId = params?.hotelId as string;

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [pinError, setPinError] = useState(false); // 🚨 New inline error state
  
  const [hotelInfo, setHotelInfo] = useState<any>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [itemsCache, setItemsCache] = useState<Record<string, any[]>>({});
  const [isLoading, setIsLoading] = useState(true);

  const handlePinSubmit = async () => {
    if (pinInput.length !== 4) return;
    setIsVerifying(true);
    setPinError(false);
    try {
      const res = await fetch(`${BACKEND_URL}/api/hotel/verify-kiosk`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hotelId, pin: pinInput }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIsUnlocked(true);
        fetchInitialData(); 
      } else {
        setPinError(true); // 🚨 Smooth inline error instead of annoying toast!
        setPinInput("");
      }
    } catch (error) { 
      setPinError(true);
      setPinInput("");
    } finally { 
      setIsVerifying(false); 
    }
  };

  const handleNumpad = (num: string) => { 
    if (pinError) setPinError(false);
    if (pinInput.length < 4) setPinInput(prev => prev + num); 
  };

  const fetchInitialData = async () => {
    try {
      const [hotelRes, catRes] = await Promise.all([
        fetch(`${BACKEND_URL}/api/hotel?hotelId=${hotelId}`),
        fetch(`${BACKEND_URL}/api/admin/categories?hotelId=${hotelId}`)
      ]);
      if (hotelRes.ok) setHotelInfo(await hotelRes.json());
      if (catRes.ok) setCategories(await catRes.json());
    } catch (e) {} finally { setIsLoading(false); }
  };

  if (!isUnlocked) {
    return (
      <div className="flex flex-col items-center justify-center h-[100dvh] w-full bg-slate-950 text-white relative overflow-hidden selection:bg-emerald-500/30">
        
        {/* Ambient Glowing Background */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-emerald-500/10 rounded-full blur-[120px] pointer-events-none"></div>

        <div className="z-10 flex flex-col items-center animate-fade-in-up">
          <div className="w-24 h-24 bg-gradient-to-br from-slate-800 to-slate-900 rounded-[2rem] flex items-center justify-center mb-6 shadow-2xl border border-slate-700/50 relative">
            {isVerifying ? (
              <div className="w-8 h-8 border-4 border-slate-600 border-t-emerald-500 rounded-full animate-spin"></div>
            ) : (
              <ShieldCheck size={40} className="text-emerald-400 drop-shadow-[0_0_15px_rgba(52,211,153,0.5)]" />
            )}
          </div>
          
          <h1 className="text-4xl font-black tracking-tight mb-2 text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400">POS Terminal</h1>
          
          {/* 🚨 Sleek Inline Status Text */}
          {pinError ? (
            <p className="text-rose-500 font-black tracking-widest uppercase text-xs mb-10 flex items-center gap-1 animate-shake">
              <AlertCircle size={14}/> Incorrect PIN
            </p>
          ) : (
            <p className="text-emerald-500/80 font-bold tracking-widest uppercase text-xs mb-10 transition-colors">
              Manager Access Required
            </p>
          )}

          {/* Animated PIN Dots */}
          <div className="flex gap-5 mb-12">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className={`w-5 h-5 rounded-full transition-all duration-300 ${
                pinInput.length > index ? "bg-emerald-400 scale-125 shadow-[0_0_20px_rgba(52,211,153,0.6)]" : "bg-slate-800"
              }`} />
            ))}
          </div>

          {/* Premium Glassmorphism Numpad */}
          <div className="grid grid-cols-3 gap-4 max-w-xs">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
              <button key={num} onClick={() => handleNumpad(num.toString())} className="w-20 h-20 bg-slate-900/50 backdrop-blur-md rounded-2xl text-2xl font-black hover:bg-slate-800 active:scale-90 transition-all border border-slate-800/50 text-slate-200">
                {num}
              </button>
            ))}
            <button onClick={() => setPinInput(prev => prev.slice(0, -1))} className="w-20 h-20 bg-rose-950/20 backdrop-blur-md text-rose-500 rounded-2xl flex items-center justify-center hover:bg-rose-900/40 active:scale-90 transition-all border border-rose-900/30">
              <Delete size={24} />
            </button>
            <button onClick={() => handleNumpad("0")} className="w-20 h-20 bg-slate-900/50 backdrop-blur-md rounded-2xl text-2xl font-black hover:bg-slate-800 active:scale-90 transition-all border border-slate-800/50 text-slate-200">
              0
            </button>
            <button onClick={handlePinSubmit} disabled={pinInput.length !== 4 || isVerifying} className="w-20 h-20 bg-emerald-600/90 backdrop-blur-md text-white rounded-2xl flex items-center justify-center hover:bg-emerald-500 active:scale-90 transition-all shadow-lg disabled:opacity-30 disabled:active:scale-100 border border-emerald-500/50">
              <CheckCircle2 size={28} />
            </button>
          </div>
        </div>

        <style dangerouslySetInnerHTML={{__html: `
          .animate-fade-in-up { animation: fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
          .animate-shake { animation: shake 0.4s cubic-bezier(.36,.07,.19,.97) both; }
          @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
          @keyframes shake { 10%, 90% { transform: translate3d(-1px, 0, 0); } 20%, 80% { transform: translate3d(2px, 0, 0); } 30%, 50%, 70% { transform: translate3d(-4px, 0, 0); } 40%, 60% { transform: translate3d(4px, 0, 0); } }
        `}} />
      </div>
    );
  }

  if (isLoading) return (
    <div className="h-[100dvh] flex flex-col items-center justify-center bg-[#f8faf9]">
      <div className="w-16 h-16 border-4 border-slate-200 border-t-emerald-500 rounded-full animate-spin mb-6 shadow-sm"></div>
      <p className="text-xs font-black text-slate-400 uppercase tracking-widest animate-pulse">Initializing System...</p>
    </div>
  );

  return (
    <KioskMenu hotelId={hotelId} hotelInfo={hotelInfo} categories={categories} itemsCache={itemsCache} setItemsCache={setItemsCache} BACKEND_URL={BACKEND_URL} />
  );
}