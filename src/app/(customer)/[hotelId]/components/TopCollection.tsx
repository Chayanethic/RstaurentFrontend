"use client";
import React from "react";
import { ArrowRight, Sparkles } from "lucide-react";

export default function TopCollection({ upsellCampaigns, openCollectionModal }: any) {
  const topCollections = (upsellCampaigns || []).filter((c: any) => {
    if (c.type !== 'COLLECTION') return false;
    const tags = JSON.parse(c.itemTags || "{}");
    return (c.collectionPosition === "TOP" || tags['__collectionPosition'] === "TOP" || !tags['__collectionPosition']); 
  });

  if (topCollections.length === 0) return null;

  return (
    <div className="px-3 md:px-4 mt-4 mb-6 w-full animate-fade-in">
      <div className="flex justify-between items-center mb-3 px-1">
         <h2 className="text-[14px] md:text-[16px] font-black text-slate-900 tracking-tight flex items-center gap-1.5">
           <Sparkles size={16} className="text-emerald-500"/> Curated For You
         </h2>
      </div>
      <div className="flex overflow-x-auto gap-3 pb-4 snap-x custom-scrollbar items-start">
        {topCollections.map((c: any, idx: number) => {
          // Premium Multi-Color Gradients
          const borderGradients = [
            "from-emerald-400 via-teal-500 to-emerald-600",
            "from-amber-400 via-orange-500 to-rose-500",
            "from-purple-400 via-indigo-500 to-blue-500",
            "from-rose-400 via-pink-500 to-red-600"
          ];
          const activeGradient = borderGradients[idx % borderGradients.length];

          return (
            <div key={c.id} onClick={() => openCollectionModal(c)} className="snap-start shrink-0 relative w-[160px] md:w-[180px] aspect-square rounded-[1.5rem] p-[2.5px] active:scale-[0.96] transition-transform cursor-pointer group shadow-lg hover:shadow-xl">
              
              {/* Premium Glowing Border */}
              <div className={`absolute inset-0 bg-gradient-to-br ${activeGradient} rounded-[1.5rem] opacity-70 group-hover:opacity-100 transition-opacity`}></div>
              
              <div className="relative w-full h-full rounded-[1.35rem] overflow-hidden bg-white flex flex-col">
                
                {/* 🚨 Top Image Section - FULL IMAGE (object-contain) */}
                <div className="w-full h-[65%] relative bg-slate-50/80 p-3 flex items-center justify-center">
                  {c.imageUrl ? (
                    <img src={c.imageUrl} className="w-full h-full object-contain drop-shadow-md transition-transform duration-700 group-hover:scale-110" alt={c.title} />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-5xl drop-shadow-sm">🍱</div>
                  )}
                  
                  <div className="absolute top-2 left-2">
                    <span className="text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded bg-white/90 backdrop-blur-md text-slate-900 border border-slate-100 flex items-center gap-1 shadow-sm">
                      <Sparkles size={10} className="text-emerald-500"/> Featured
                    </span>
                  </div>
                </div>
                
                {/* Bottom Text Section */}
                <div className="w-full h-[35%] bg-slate-900 p-3 flex flex-col justify-center relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-150%] group-hover:animate-[shine_1.5s_ease-in-out]"></div>
                  <h3 className="text-[12px] md:text-sm font-black text-white leading-tight line-clamp-2">{c.title}</h3>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-[8px] font-bold text-emerald-400 uppercase tracking-widest">Tap to View</span>
                    <ArrowRight size={12} className="text-emerald-400 group-hover:translate-x-1 transition-transform"/>
                  </div>
                </div>

              </div>
            </div>
          )
        })}
      </div>
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes shine { 0% { transform: translateX(-150%) skewX(-12deg); } 20%, 100% { transform: translateX(250%) skewX(-12deg); } }
      `}}/>
    </div>
  );
}