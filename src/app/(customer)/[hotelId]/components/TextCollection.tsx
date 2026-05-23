"use client";
import React from "react";
import { ChevronRight } from "lucide-react";
import { UltraCompactItemCard } from "./CollectionBox"; // We will build this below!

export default function TextCollection({ upsellCampaigns, itemsCache, cart, addToCart, removeFromCart, getDisplayPrice, getOriginalCrossedOutPrice, themePrimary, openCollectionModal }: any) {
  const textCollections = (upsellCampaigns || []).filter((c: any) => {
    if (c.type !== 'COLLECTION') return false;
    const tags = JSON.parse(c.itemTags || "{}");
    return (c.collectionPosition === "TEXT" || tags['__collectionPosition'] === "TEXT"); 
  });

  if (textCollections.length === 0) return null;

  return (
    <div className="w-full flex flex-col gap-4 mt-2 mb-4">
      {textCollections.map((c: any) => {
        const parsedItems = JSON.parse(c.bundleItems || "[]");
        const allCachedItems = Object.values(itemsCache || {}).flat();
        const resolvedItems = parsedItems.map((b: any) => {
          const it = allCachedItems.find((i: any) => i.id === b.itemId);
          return it ? { ...it, overridePrice: b.overridePrice, tag: b.tag } : null;
        }).filter(Boolean);

        if (resolvedItems.length === 0) return null;

        return (
          <div key={c.id} className="w-full px-3 md:px-4">
             <div className="flex justify-between items-center mb-2" onClick={() => openCollectionModal(c)}>
               <h2 className="text-[14px] font-black text-slate-900 tracking-tight">{c.title}</h2>
               <button className="text-[10px] font-bold text-rose-600 flex items-center">See all <ChevronRight size={12}/></button>
             </div>
             <div className="flex overflow-x-auto gap-3 pb-3 snap-x custom-scrollbar">
                {resolvedItems.map((item: any) => (
                  <div key={item.id} className="snap-start shrink-0">
                    <UltraCompactItemCard item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} getDisplayPrice={getDisplayPrice} getOriginalCrossedOutPrice={getOriginalCrossedOutPrice} themePrimary={themePrimary} />
                  </div>
                ))}
             </div>
          </div>
        );
      })}
    </div>
  );
}