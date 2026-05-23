"use client";
import React, { useEffect, useState } from "react";
import { X, Plus, Sparkles, ChefHat } from "lucide-react";

export default function SmartPairingModal({ pairingCampaign, itemsCache, onAdd, onDismiss }: any) {
  const [offerItems, setOfferItems] = useState<any[]>([]);

  useEffect(() => {
    if (!pairingCampaign) return;

    const parsedBundle = JSON.parse(pairingCampaign.bundleItems || "[]");
    const extractedItems: any[] = [];
    const allItems = Object.values(itemsCache || {}).flat();

    parsedBundle.forEach((bundleRule: any) => {
      const foundItem = allItems.find((i: any) => i.id === bundleRule.itemId);
      if (foundItem) {
        const override = bundleRule.overridePrice ? parseFloat(bundleRule.overridePrice) : null;
        extractedItems.push({
          ...foundItem,
          overridePrice: override,
          tag: bundleRule.tag
        });
      }
    });

    setOfferItems(extractedItems);
  }, [pairingCampaign, itemsCache]);

  if (!pairingCampaign || offerItems.length === 0) return null;

  return (
    // 🚨 FIX: Changed from items-end to items-center to float in the middle!
    <div className="fixed inset-0 z-[150] flex items-center justify-center pointer-events-none p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md pointer-events-auto animate-fade-in" onClick={onDismiss}></div>

      {/* 🚨 PREMIUM CENTERED MODAL */}
      <div className="w-full max-w-sm bg-[#f8faf9] rounded-[2rem] p-5 shadow-2xl relative pointer-events-auto animate-slide-up border border-slate-100 flex flex-col gap-4">
        
        <button onClick={onDismiss} className="absolute top-4 right-4 w-8 h-8 bg-white border border-slate-200 text-slate-400 rounded-full flex items-center justify-center hover:bg-slate-100 transition-colors shadow-sm z-10 active:scale-95">
          <X size={16} />
        </button>

        {/* Psychological UI Framing: "Chef's Suggestion" instead of "Upsell" */}
        <div className="flex items-center gap-3 pr-8">
          <div className="w-12 h-12 bg-gradient-to-br from-amber-100 to-orange-100 text-amber-600 rounded-full flex items-center justify-center shrink-0 border border-amber-200 shadow-sm">
            <ChefHat size={22} className="animate-bounce" style={{ animationDuration: '2s' }} />
          </div>
          <div>
            <h3 className="text-[17px] font-black text-slate-900 leading-tight">
              {pairingCampaign.title || "Elevate Your Meal"}
            </h3>
            <p className="text-[10px] font-black uppercase tracking-widest text-amber-600 mt-1 flex items-center gap-1">
              <Sparkles size={10} /> Chef's Suggestion
            </p>
          </div>
        </div>

        <p className="text-xs font-bold text-slate-500 leading-relaxed px-1">
          Customers who ordered this also loved these handpicked pairings.
        </p>

        <div className="space-y-3 mt-1 max-h-[45vh] overflow-y-auto custom-scrollbar pr-1">
          {offerItems.map((item, idx) => (
            <div key={idx} className="bg-white rounded-2xl p-3 border border-slate-100 flex items-center gap-3 relative overflow-hidden group shadow-sm hover:shadow-md transition-shadow">
              
              <div className="w-16 h-16 bg-slate-50 rounded-[14px] border border-slate-100 flex items-center justify-center shrink-0 overflow-hidden relative shadow-inner">
                {item.imageUrl ? <img src={item.imageUrl} className="w-full h-full object-cover" alt={item.name} /> : <span className="opacity-30 text-2xl">🍽️</span>}
                {item.tag && <div className="absolute bottom-0 w-full bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[7px] font-black uppercase tracking-widest text-center py-0.5">{item.tag}</div>}
              </div>
              
              <div className="flex-1 flex flex-col justify-center min-w-0 pr-1">
                <h4 className="text-[13px] font-black text-slate-800 leading-tight line-clamp-2">{item.name}</h4>
                <div className="flex items-center gap-1.5 mt-1.5">
                  {item.overridePrice !== null && item.overridePrice > 0 ? (
                    <>
                      <span className="text-[10px] line-through text-slate-400 font-bold">₹{item.price}</span>
                      <span className="text-emerald-600 font-black text-[13px] bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100">₹{item.overridePrice}</span>
                    </>
                  ) : (
                    <span className="text-slate-900 font-black text-[13px]">₹{item.price}</span>
                  )}
                </div>
              </div>

              {/* Add Button */}
              <button onClick={() => onAdd(item, false, item.overridePrice || item.price)} className="w-10 h-10 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-xl flex items-center justify-center active:scale-90 transition-transform shrink-0 hover:bg-emerald-500 hover:text-white shadow-sm">
                <Plus size={20} strokeWidth={3} />
              </button>
            </div>
          ))}
        </div>

        <button onClick={onDismiss} className="w-full py-3 mt-1 text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors active:scale-95">
          Skip & Continue to Cart
        </button>
      </div>
    </div>
  );
}