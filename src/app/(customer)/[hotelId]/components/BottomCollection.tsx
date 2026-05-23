"use client";
import React from "react";
import { PackageOpen } from "lucide-react";

export default function BottomCollection({ upsellCampaigns, openCollectionModal }: any) {
  const bottomCollections = (upsellCampaigns || []).filter((c: any) => {
    if (c.type !== 'COLLECTION') return false;
    const tags = JSON.parse(c.itemTags || "{}");
    return (c.collectionPosition === "BOTTOM" || tags['__collectionPosition'] === "BOTTOM"); 
  });

  if (bottomCollections.length === 0) return null;

  return (
    <div className="px-3 md:px-4 mt-2 mb-4 w-full">
      <h2 className="text-[13px] font-black text-slate-900 mb-2">More Collections</h2>
      <div className="flex overflow-x-auto gap-3 pb-2 snap-x custom-scrollbar">
        {bottomCollections.map((c: any) => (
          <div key={c.id} onClick={() => openCollectionModal(c)} className="snap-start shrink-0 relative w-[120px] h-[120px] rounded-[1rem] overflow-hidden shadow-sm border border-slate-100 active:scale-[0.95] transition-transform cursor-pointer group">
            {c.imageUrl ? (
              <img src={c.imageUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt={c.title} />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-3xl bg-emerald-50">🍱</div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"></div>
            <div className="absolute bottom-2 left-2 right-2 text-center">
               <h3 className="text-[10px] font-black text-white leading-tight line-clamp-2">{c.title}</h3>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}