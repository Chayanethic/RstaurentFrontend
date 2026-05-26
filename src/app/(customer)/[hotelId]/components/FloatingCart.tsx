"use client";
import React, { useMemo, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { ChevronRight, ShoppingBag, Unlock, Lock } from "lucide-react";

export default function FloatingCart({
  totalItems,
  subtotalToPay,
  setCheckoutPhase,
  tableNumber,
  upsellCampaigns,
  cartSubtotal,
  cart,
}: any) {
  
  // 🚨 State to handle React Portal safely in Next.js
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // REAL SUBTOTAL INCLUDING VIP ITEMS
  const realSubtotal = useMemo(() => {
    return Object.values(cart || {}).reduce(
      (total: number, c: any) => {
        const price =
          c?.item?.specialCartDropPrice ??
          c?.pricePaid ??
          c?.item?.price ??
          0;
        return total + (price * c.quantity);
      },
      0
    );
  }, [cart]);

  // SMART CART LOGIC: Calculate Drop Store Thresholds
  const { nextRule, activeRule, amountNeeded, progressPercent } = useMemo(() => {
    const cartDrops = (upsellCampaigns || []).filter((c: any) => c.type === 'CART_VALUE' && c.isActive).sort((a: any, b: any) => a.cartThreshold - b.cartThreshold);
    const nRule = cartDrops.find((c: any) => (realSubtotal || 0) < c.cartThreshold);
    const aRule = cartDrops.slice().reverse().find((c: any) => (realSubtotal || 0)>= c.cartThreshold);
    const needed = nRule ? nRule.cartThreshold - (realSubtotal || 0) : 0;
    const progress = nRule ? Math.min(100, ((realSubtotal || 0) / nRule.cartThreshold) * 100) : 100;
    return { nextRule: nRule, activeRule: aRule, amountNeeded: needed, progressPercent: progress };
  }, [upsellCampaigns, realSubtotal]);

  if (totalItems <= 0 || !mounted) return null;

  const CartUI = (
    // 🚨 FIX: Portaled to body with z-[9999] so it NEVER hides behind anything
    <div className="lg:hidden fixed bottom-[65px] left-3 right-3 z-[9999] animate-slide-up flex flex-col gap-1 pointer-events-auto">

      {/* THE SMART UPSELL PROMPT INDICATOR */}
      {nextRule && (
        <div className="bg-slate-900 text-white rounded-t-2xl rounded-b-md px-4 py-2 pb-3 -mb-2 shadow-lg border border-slate-700 flex flex-col items-center justify-center relative overflow-hidden">
          <div className="flex items-center gap-1.5 z-10">
            <div className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center"><Lock size={10} className="text-pink-400" /></div>
            <p className="text-[10px] font-bold text-slate-200">Shop for <span className="font-black text-pink-400">₹{amountNeeded.toFixed(0)} more</span> to unlock free offers</p>
          </div>
          <div className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-pink-500 to-rose-500 transition-all duration-500" style={{ width: `${progressPercent}%` }}></div>
        </div>
      )}
      {activeRule && !nextRule && (
        <div className="bg-emerald-600 text-white rounded-t-2xl rounded-b-md px-4 py-2 pb-3 -mb-2 shadow-lg border border-emerald-500 flex items-center justify-center gap-1.5">
          <Unlock size={12} className="text-white animate-bounce" />
          <p className="text-[10px] font-black uppercase tracking-widest text-white">Special Offers Unlocked!</p>
        </div>
      )}

      {/* THE ACTUAL CART BUTTON */}
      <div onClick={() => {
        if (!tableNumber) return alert("Please scan QR on table to order.");
        setCheckoutPhase("PAYMENT");
      }} className="flex justify-between items-center bg-gradient-to-br from-white via-slate-50 to-slate-100 text-slate-900 p-2.5 px-4 rounded-[1rem] shadow-[0_14px_40px_rgba(15,23,42,0.18)] cursor-pointer active:scale-[0.98] transition-transform border border-slate-200 relative z-10">

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-slate-100 to-slate-200 rounded-full flex items-center justify-center shrink-0 border border-slate-200">
            <ShoppingBag size={18} className="text-slate-700" />
            <span className="absolute top-1.5 left-8 bg-pink-600 text-white text-[9px] font-black w-5 h-5 rounded-full flex items-center justify-center shadow-sm">{totalItems}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[14px] font-black tracking-tight leading-none text-slate-900">₹{realSubtotal.toFixed(2)} <span className="text-[9px] font-bold text-slate-400 ml-0.5">Plus taxes</span></span>
            <span className="text-[10px] font-bold text-emerald-600 mt-1">View detailed bill</span>
          </div>
        </div>

        <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-br from-pink-100 to-rose-100 text-pink-700 shadow-inner rounded-full">
          <ChevronRight size={20} />
        </div>
      </div>
    </div>
  );

  // 🚨 Inject directly into the body
  return createPortal(CartUI, document.body);
}