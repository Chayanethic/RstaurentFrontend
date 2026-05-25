"use client";

import React from "react";
import {
  Search,
  User,
  Megaphone,
  Sparkles,
} from "lucide-react";

import { VegMark, NonVegMark } from "./ItemCards";

export default function MenuHeader({
  hotelInfo,
  tableNumber,
  marketing,
  customerStats, // 🚨 ADDED: Needed to calculate VIP status

  isSearchOpen,
  setIsSearchOpen,
  searchQuery,
  setSearchQuery,
  isSearching,

  activeTab,
  setActiveTab,

  dietaryMode,
  setDietaryMode,

  setIsVipModalOpen,
}: any) {

  const openVipModal = () => {
    console.log("VIP CLICK");

    if (typeof setIsVipModalOpen === "function") {
      setIsVipModalOpen(true);
    }
  };

  /* ─────────────────────────────────────────────────────────────
     🚨 VIP REWARD CALCULATION LOGIC
     Updated to perfectly match your backend's LoyaltyProgram model
     (Strictly Visit-Based, using streakVisits and targetVisits)
  ───────────────────────────────────────────────────────────── */
  const safeGoal = marketing?.loyalty?.targetVisits || 5;
  const currentValue = customerStats?.streakVisits || 0;

  const isGoalMet = currentValue >= safeGoal && currentValue > 0;

  return (
    <div className="relative z-30">

      {/* MAIN HEADER */}
      <div className="bg-white/95 px-3 md:px-6 py-2.5 flex justify-between items-center shadow-sm w-full backdrop-blur-md">

        {/* LEFT */}
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-[15px] md:text-lg font-black tracking-tight text-slate-900 truncate max-w-[180px] md:max-w-md">
              {hotelInfo?.name || "Menu"}
            </h1>

            <div className="bg-emerald-100 text-emerald-700 px-1.5 py-[2px] rounded text-[7px] font-black uppercase tracking-widest flex items-center gap-1 shadow-inner shrink-0">
              <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse"></span>
              LIVE
            </div>
          </div>

          <p className="text-[9px] md:text-[10px] font-bold text-slate-500 mt-1 uppercase tracking-widest">
            Table {tableNumber || "Scan QR"} • Dining In
          </p>
        </div>

        {/* RIGHT */}
        <div className="flex gap-2 items-center shrink-0">

          {/* SEARCH */}
          <button
            type="button"
            onClick={() => setIsSearchOpen?.(!isSearchOpen)}
            className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-slate-50 border border-slate-100 shadow-sm flex items-center justify-center text-emerald-600 active:scale-95 transition-all"
          >
            <Search size={14} />
          </button>

          {/* PROFILE */}
          <button
            type="button"
            onClick={() =>
              setActiveTab?.(
                activeTab === "PAST_ORDERS"
                  ? "MENU"
                  : "PAST_ORDERS"
              )
            }
            className="w-7 h-7 rounded-full bg-slate-50 border border-slate-100 shadow-sm flex items-center justify-center text-emerald-600 active:scale-95 transition-all lg:hidden"
          >
            <User size={14} />
          </button>
        </div>
      </div>

      {/* SEARCH BAR */}
      {isSearchOpen && (
        <div className="px-3 md:px-4 py-2.5 bg-white/95 backdrop-blur-md w-full flex justify-center shadow-sm border-b border-slate-100">
          <div className="relative w-full max-w-[1600px]">

            <Search
              size={14}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              placeholder={`Search in ${
                hotelInfo?.name || "menu"
              }...`}
              autoFocus
              value={searchQuery || ""}
              onChange={(e) =>
                setSearchQuery?.(e.target.value)
              }
              className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2.5 pl-9 pr-10 text-[11px] md:text-xs font-black text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all shadow-inner"
            />

            {isSearching && (
              <div className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            )}
          </div>
        </div>
      )}

      {/* FILTER BAR */}
      <div className="w-full overflow-x-auto custom-scrollbar bg-white border-b border-slate-100 shadow-sm">

        <div className="flex items-center gap-2 px-2 md:px-5 py-2 min-w-max">

          {/* ALL */}
          <button
            type="button"
            onClick={() => setDietaryMode?.("ALL")}
            className={`shrink-0 px-3 py-1.5 rounded-lg text-[9px] md:text-[10px] font-black transition-all border shadow-sm ${
              dietaryMode === "ALL"
                ? "bg-slate-900 border-slate-900 text-white"
                : "bg-white border-slate-100 text-slate-500"
            }`}
          >
            All
          </button>

          {/* VEG */}
          <button
            type="button"
            onClick={() => setDietaryMode?.("VEG")}
            className={`shrink-0 px-3 py-1.5 rounded-lg text-[9px] md:text-[10px] font-black transition-all border flex items-center gap-1.5 shadow-sm ${
              dietaryMode === "VEG"
                ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                : "bg-white border-slate-100 text-slate-500"
            }`}
          >
            <VegMark />
            Veg
          </button>

          {/* NON VEG */}
          <button
            type="button"
            onClick={() => setDietaryMode?.("NON_VEG")}
            className={`shrink-0 px-3 py-1.5 rounded-lg text-[9px] md:text-[10px] font-black transition-all border flex items-center gap-1.5 shadow-sm ${
              dietaryMode === "NON_VEG"
                ? "bg-rose-50 border-rose-300 text-rose-700"
                : "bg-white border-slate-100 text-slate-500"
            }`}
          >
            <NonVegMark />
            Non-Veg
          </button>

          {/* VIP */}
          {marketing?.loyalty?.isActive && (
            <div className="relative shrink-0">

              {/* GLOW */}
              {isGoalMet && (
                <div className="absolute inset-0 rounded-xl bg-emerald-400/40 blur-md animate-pulse"></div>
              )}

              <button
                type="button"
                onClick={openVipModal}
                className={`relative z-10 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border shadow-sm active:scale-95 transition-all font-black uppercase tracking-widest text-[8px] md:text-[9px] ${
                  isGoalMet
                    ? "bg-gradient-to-r from-emerald-500 to-teal-500 border-emerald-400 text-white shadow-[0_0_20px_rgba(16,185,129,0.35)]"
                    : "bg-gradient-to-r from-amber-100 to-orange-100 border-amber-300 text-amber-900"
                }`}
              >
                <Sparkles
                  size={10}
                  className={`${
                    isGoalMet
                      ? "text-white animate-pulse"
                      : "text-orange-500"
                  }`}
                />

                {isGoalMet
                  ? "Reward Ready"
                  : "VIP"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}