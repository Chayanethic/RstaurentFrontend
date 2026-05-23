"use client";
import React, { useMemo } from "react";
import { Zap } from "lucide-react";
import { CartControls } from "./ItemCards"; // 🚨 Reuse the cart controls!

export default function BundleCollection({ upsellCampaigns, itemsCache, cart, addToCart, removeFromCart }: any) {
  const bundles = (upsellCampaigns || []).filter((c: any) => c.type === 'SMART_BUNDLE');

  if (bundles.length === 0) return null;

  return (
    <div className="px-3 md:px-4 mt-4 mb-5 w-full animate-fade-in">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-[16px] font-black text-slate-900 flex items-center gap-1.5 drop-shadow-sm tracking-tight">
          <Zap size={18} className="text-amber-500 fill-amber-500" /> Value Bundles
        </h2>
      </div>

      <div className="flex overflow-x-auto gap-3 pb-4 snap-x custom-scrollbar items-stretch">
        {bundles.map((c: any) => {
          // 🚨 SMART LOGIC: Calculate original price & create content list dynamically
          const parsedItems = JSON.parse(c.bundleItems || "[]");
          const allCachedItems = (
            Object.values(itemsCache || {}).flat()
          ) as any[];
          let originalValue = 0;
          const contentsList: string[] = [];

          parsedItems.forEach((b: any) => {
            const item = allCachedItems.find((i: any) => i.id === b.itemId);
            if (item) {
              originalValue += (
                (Number(item?.price || 0)) *
                (b.quantity || 1)
              ); contentsList.push(
                `${b.quantity || 1}x ${item?.name || "Item"}`
              );
            }
          });

          // 🚨 THE FIX: Create a PERFECT virtual item so the cart knows its exact price!
          const bundleVirtualItem = {
            id: c.id,
            name: c.title,
            price: c.discountedPrice,
            discountPrice: c.discountedPrice, // This prevents the 0 price bug!
            comboBasePrice: originalValue,
            imageUrl: c.imageUrl,
            isAvailable: true,
            promotionLabel: 'Combo Deal',
            promotionText: "Includes: " + contentsList.join(" + "),
          };

          return (
            <div key={c.id} className="snap-start shrink-0 relative w-[240px] rounded-[1.25rem] overflow-hidden shadow-sm border border-slate-200 transition-all group bg-white flex flex-col hover:shadow-md">

              {/* Top Image Banner */}
              <div className="w-full h-[110px] relative overflow-hidden bg-amber-50 border-b border-slate-100">
                {c.imageUrl ? (
                  <img src={c.imageUrl} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt={c.title} />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-5xl opacity-80">🍔</div>
                )}
                {/* Vibrant Top Badge */}
                <div className="absolute top-2 left-2 z-20">
                  <span className="text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md border border-amber-400">
                    Bundle Deal
                  </span>
                </div>
              </div>

              {/* Information Body */}
              <div className="p-3 flex flex-col flex-1">
                <h3 className="text-[13px] font-black text-slate-900 leading-tight mb-1">{c.title}</h3>

                {/* 🚨 Explicitly tells them what is inside the bundle! */}
                <div className="text-[10px] font-bold text-slate-500 leading-snug mb-3">
                  {contentsList.join(" • ")}
                </div>

                <div className="mt-auto pt-3 border-t border-slate-100 flex justify-between items-end w-full">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-slate-400 line-through leading-none mb-1">Worth ₹{originalValue}</span>
                    <span className="text-[16px] font-black text-emerald-600 leading-none tracking-tight">₹{c.discountedPrice}</span>
                  </div>

                  {/* 🚨 Direct Cart Controls for the Bundle! */}
                  <div className="w-[85px]">
                    <CartControls
                      item={bundleVirtualItem}
                      cart={cart}
                      addToCart={addToCart}
                      removeFromCart={removeFromCart}
                      themePrimary="text-amber-600"
                      isComboContext={true}
                    />
                  </div>
                </div>
              </div>

            </div>
          )
        })}
      </div>
    </div>
  );
}