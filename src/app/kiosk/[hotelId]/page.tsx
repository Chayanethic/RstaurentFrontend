"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Lock, Delete, CheckCircle2 } from "lucide-react";
import KioskMenu from "./KioskMenu"; // We will create this next

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function KioskApp() {
  const params = useParams();
  const hotelId = params?.hotelId as string;

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  
  const [hotelInfo, setHotelInfo] = useState<any>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [itemsCache, setItemsCache] = useState<Record<string, any[]>>({});
  const [isLoading, setIsLoading] = useState(true);

  // 1. PIN VERIFICATION
  const handlePinSubmit = async () => {
    if (pinInput.length !== 4) return;
    setIsVerifying(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/hotel/verify-kiosk`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hotelId, pin: pinInput }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIsUnlocked(true);
        toast.success("Terminal Unlocked!");
        fetchInitialData(); // Only fetch heavy data after unlock!
      } else {
        toast.error("Incorrect PIN");
        setPinInput("");
      }
    } catch (error) { toast.error("Server Error"); } 
    finally { setIsVerifying(false); }
  };

  const handleNumpad = (num: string) => { if (pinInput.length < 4) setPinInput(prev => prev + num); };

  // 2. OPTIMIZED DATA FETCHING (Same as Customer App)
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

  // Lock Screen Render
  if (!isUnlocked) {
    return (
      <div className="flex flex-col items-center justify-center h-[100dvh] w-full bg-slate-950 text-white">
        <Toaster position="top-center" />
        <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mb-8 shadow-2xl border border-slate-700">
          <Lock size={32} className="text-slate-300" />
        </div>
        <h1 className="text-3xl font-black tracking-tight mb-2">POS Terminal</h1>
        <p className="text-slate-400 font-bold tracking-widest uppercase text-sm mb-10">Enter 4-Digit Manager PIN</p>

        <div className="flex gap-4 mb-12">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className={`w-6 h-6 rounded-full border-2 transition-all duration-200 ${
              pinInput.length > index ? "bg-emerald-500 border-emerald-500 scale-110 shadow-[0_0_15px_rgba(16,185,129,0.5)]" : "border-slate-700 bg-slate-900"
            }`} />
          ))}
        </div>

        <div className="grid grid-cols-3 gap-4 max-w-xs">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <button key={num} onClick={() => handleNumpad(num.toString())} className="w-20 h-20 bg-slate-900 rounded-2xl text-3xl font-black active:scale-95 border border-slate-800">{num}</button>
          ))}
          <button onClick={() => setPinInput(prev => prev.slice(0, -1))} className="w-20 h-20 bg-rose-950/30 text-rose-500 rounded-2xl flex items-center justify-center active:scale-95 border border-rose-900/50"><Delete size={28} /></button>
          <button onClick={() => handleNumpad("0")} className="w-20 h-20 bg-slate-900 rounded-2xl text-3xl font-black active:scale-95 border border-slate-800">0</button>
          <button onClick={handlePinSubmit} disabled={pinInput.length !== 4 || isVerifying} className="w-20 h-20 bg-emerald-600 text-white rounded-2xl flex items-center justify-center active:scale-95 shadow-lg disabled:opacity-50"><CheckCircle2 size={32} /></button>
        </div>
      </div>
    );
  }

  if (isLoading) return <div className="h-[100dvh] flex items-center justify-center bg-[#fafafa]"><div className="w-12 h-12 border-4 border-slate-200 border-t-emerald-500 rounded-full animate-spin"></div></div>;

  return (
    <KioskMenu 
      hotelId={hotelId} 
      hotelInfo={hotelInfo} 
      categories={categories} 
      itemsCache={itemsCache} 
      setItemsCache={setItemsCache} 
      BACKEND_URL={BACKEND_URL} 
    />
  );
}