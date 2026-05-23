"use client";
import React from "react";
import { Zap } from "lucide-react";

export default function FooterBanner() {
  return (
    <div className="w-full py-10 flex flex-col items-center justify-center gap-4 opacity-80 mt-4 mb-8">
      {/* Anime / Cute Chef Character */}
      <div className="relative w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center border-2 border-emerald-100 shadow-inner">
        <div className="text-4xl animate-[bounce_2s_infinite]">🧑🏻‍🍳</div>
        <div className="absolute -top-1 -right-1 text-xl animate-pulse">✨</div>
        <div className="absolute -bottom-1 -left-1 text-xl animate-[ping_2s_infinite]">💖</div>
      </div>
      
      <div className="text-center">
        <h3 className="text-sm font-black text-slate-700 tracking-tight mb-1">Enjoy your food!</h3>
        <p className="text-[10px] font-bold text-slate-400">Prepared with love & hygiene.</p>
      </div>

      <div className="flex items-center gap-1.5 mt-2 bg-slate-200/50 px-3 py-1.5 rounded-full">
        <span className="w-4 h-4 bg-gradient-to-br from-emerald-400 to-teal-600 rounded-full flex items-center justify-center shadow-sm">
          <Zap size={10} className="text-white" fill="currentColor"/>
        </span>
        <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
          Powered By FastNOrder
        </span>
      </div>
    </div>
  );
}