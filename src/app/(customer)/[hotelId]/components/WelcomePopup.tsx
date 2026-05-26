"use client";
import React, { useState, useEffect } from "react";
import { X, Sparkles, ChevronRight, Star, Flame, Tag, ShoppingBag } from "lucide-react";
import { toast } from "react-hot-toast";

export default function WelcomePopup({
  campaign, itemsCache, onInitialAdd, themePrimary
}: any) {
  const [isVisible, setIsVisible] = useState(false);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const hasSeen = sessionStorage.getItem(`welcome_popup_${campaign.id}`);
    if (hasSeen) return;
    const delayMs = (campaign.popupDelay || 0) * 1000;
    const timer = setTimeout(() => setIsVisible(true), delayMs);
    return () => clearTimeout(timer);
  }, [campaign]);

  const handleClose = () => {
    setIsVisible(false);
    sessionStorage.setItem(`welcome_popup_${campaign.id}`, "true");
  };

  if (!isVisible) return null;

  const parsedBundle: any[] = JSON.parse(campaign.bundleItems || "[]");
  const allItems = Object.values(itemsCache || {}).flat() as any[];

  const resolvedItems = parsedBundle
    .map((b: any) => {
      const itemData = allItems.find((i: any) => String(i.id) === String(b.itemId));
      if (!itemData) return null;
      return { ...itemData, overridePrice: b.overridePrice, _originalPrice: itemData.price };
    })
    .filter(Boolean);

  const hasDiscount = resolvedItems.some((i: any) => i.overridePrice && i.overridePrice < i._originalPrice);

  return (
    <div className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center sm:p-4 animate-fade-in">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
        onClick={handleClose}
      />

      {/* Sheet */}
      <div className="relative w-full max-w-md sm:rounded-[2.5rem] rounded-t-[2.5rem] overflow-hidden shadow-2xl animate-slide-up flex flex-col max-h-[90vh] z-10">

        {/* ── Hero Section ── */}
        <div className="relative shrink-0">
          {campaign.imageUrl ? (
            <div className="relative h-52 bg-slate-900">
              <img
                src={campaign.imageUrl}
                alt={campaign.title}
                className="w-full h-full object-cover opacity-80"
              />
              {/* Gradient overlays */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/50 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/40 to-transparent" />

              {/* Floating badge */}
              {hasDiscount && (
                <div className="absolute top-4 left-4 flex items-center gap-1 bg-rose-500 text-white px-3 py-1 rounded-full shadow-lg shadow-rose-500/30">
                  <Flame size={10} className="animate-pulse" />
                  <span className="text-[9px] font-black uppercase tracking-[0.2em]">Hot Deals</span>
                </div>
              )}

              {/* Title area */}
              <div className="absolute bottom-5 left-5 right-12">
                <span className="text-[9px] font-black text-white/50 uppercase tracking-[0.3em] block mb-1.5">
                  Special For You
                </span>
                <h2 className="text-2xl font-black text-white leading-tight tracking-tight">
                  {campaign.title}
                </h2>
              </div>
            </div>
          ) : (
            <div className="relative h-44 bg-gradient-to-br from-slate-900 via-violet-950 to-slate-900 overflow-hidden">
              {/* Animated orbs */}
              <div className="absolute top-[-40px] left-[-40px] w-48 h-48 bg-violet-500/20 rounded-full blur-3xl animate-pulse" />
              <div className="absolute bottom-[-30px] right-[-30px] w-40 h-40 bg-rose-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "1s" }} />

              {/* Grid pattern */}
              <div className="absolute inset-0 opacity-[0.06]"
                style={{ backgroundImage: "radial-gradient(circle, #a78bfa 1px, transparent 1px)", backgroundSize: "20px 20px" }}
              />

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5">
                <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center mb-3 shadow-xl">
                  <Sparkles size={26} className="text-violet-300" />
                </div>
                <span className="text-[9px] font-black text-violet-400 uppercase tracking-[0.3em] mb-1">Just For You</span>
                <h2 className="text-xl font-black text-white tracking-tight leading-tight">{campaign.title}</h2>
              </div>
            </div>
          )}

          {/* Close button */}
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 z-30 w-8 h-8 rounded-full bg-black/40 backdrop-blur-sm border border-white/10 flex items-center justify-center active:scale-90 transition-all"
          >
            <X size={15} className="text-white" />
          </button>
        </div>

        {/* ── Items List ── */}
        <div className="bg-white flex flex-col flex-1 overflow-hidden">
          {/* Stats bar */}
          <div className="flex items-center gap-4 px-5 py-3 border-b border-slate-100 bg-slate-50/80 shrink-0">
            <div className="flex items-center gap-1.5">
              <ShoppingBag size={12} className="text-violet-500" />
              <span className="text-[10px] font-black text-slate-600">{resolvedItems.length} curated items</span>
            </div>
            {hasDiscount && (
              <div className="flex items-center gap-1.5 ml-auto">
                <Tag size={11} className="text-rose-500" />
                <span className="text-[10px] font-black text-rose-600">Special prices</span>
              </div>
            )}
          </div>

          {/* Scrollable items */}
          <div className="overflow-y-auto flex-1 custom-scrollbar">
            <div className="p-4 space-y-2.5">
              {resolvedItems.map((item: any, idx: number) => {
                const priceToUse = item.overridePrice || item._originalPrice;
                const hasItemDiscount = item.overridePrice && item.overridePrice < item._originalPrice;
                const discountPct = hasItemDiscount
                  ? Math.round(((item._originalPrice - item.overridePrice) / item._originalPrice) * 100)
                  : 0;
                const isAdded = addedIds.has(item.id);

                return (
                  <div
                    key={idx}
                    className="group relative flex items-center gap-3 bg-white border border-slate-100 rounded-2xl p-3 shadow-sm hover:border-violet-100 hover:shadow-md transition-all duration-200"
                  >
                    {/* Discount ribbon */}
                    {hasItemDiscount && (
                      <div className="absolute -top-1.5 -left-1.5 bg-rose-500 text-white text-[8px] font-black px-1.5 py-0.5 rounded-full shadow-sm shadow-rose-300 z-10">
                        -{discountPct}%
                      </div>
                    )}

                    {/* Image */}
                    <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-2xl">
                          🍽️
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex flex-col min-w-0 flex-1">
                      <span className="text-[12px] font-black text-slate-800 truncate">{item.name}</span>
                      {item.description && (
                        <span className="text-[9px] text-slate-400 font-medium truncate mt-0.5">{item.description}</span>
                      )}
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[13px] font-black text-slate-900">₹{priceToUse}</span>
                        {hasItemDiscount && (
                          <span className="text-[10px] line-through text-slate-400 font-bold">₹{item._originalPrice}</span>
                        )}
                        {hasItemDiscount && (
                          <span className="text-[9px] font-black text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full">
                            Save ₹{item._originalPrice - priceToUse}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Add button */}
                    <button
                      onClick={() => {
                        if (!isAdded) {
                          onInitialAdd(item, false, priceToUse);
                          toast.success(`${item.name} Added!`, { icon: "✨", duration: 1200 });
                          setAddedIds(prev => new Set([...prev, item.id]));
                        }
                      }}
                      className={`shrink-0 px-3.5 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest active:scale-95 transition-all duration-200 border ${
                        isAdded
                          ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                          : "bg-gradient-to-br from-violet-500 to-indigo-600 text-white border-transparent shadow-md shadow-violet-200/50"
                      }`}
                    >
                      {isAdded ? "✓ Added" : "Add"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── CTA Footer ── */}
          <div className="p-4 pt-3 border-t border-slate-100 bg-white shrink-0">
            <button
              onClick={handleClose}
              className="w-full relative overflow-hidden bg-slate-900 text-white py-4 rounded-2xl text-[11px] font-black uppercase tracking-widest active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-lg shadow-slate-900/20"
            >
              {/* Shimmer effect */}
              <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full animate-shimmer" />
              Explore Full Menu
              <ChevronRight size={14} />
            </button>
            <p className="text-center text-[9px] text-slate-400 font-bold mt-2">
              Tap anywhere outside to close
            </p>
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{
        __html: `
          @keyframes shimmer {
            0%   { transform: translateX(-100%); }
            100% { transform: translateX(200%); }
          }
          .animate-shimmer { animation: shimmer 2.5s ease-in-out infinite; }
        `
      }} />
    </div>
  );
}