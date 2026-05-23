"use client";
import React from "react";
import { Grid } from "lucide-react";

export default function HorizontalCategory({ 
  categories, activeCategoryId, setActiveCategoryId, itemsCache, isFetching 
}: any) {
  
  return (
    <div className="w-full bg-white/80 backdrop-blur-md py-3 sticky top-0 z-20 shadow-sm border-b border-slate-100">
      <div className="flex overflow-x-auto gap-3 px-4 custom-scrollbar snap-x">
        {/* "All" / Grid Toggle */}
        <button className="snap-start shrink-0 flex flex-col items-center gap-1 group">
           <div className="w-12 h-12 rounded-full border border-slate-200 bg-slate-50 flex items-center justify-center"><Grid size={18} className="text-slate-500"/></div>
           <span className="text-[9px] font-black text-slate-700">All</span>
        </button>

        {categories.map((c: any) => {
          const isActive = activeCategoryId === c.id;
          return (
            <button key={c.id} onClick={() => setActiveCategoryId(c.id)} className="snap-start shrink-0 flex flex-col items-center gap-1 group">
              <div className={`w-12 h-12 rounded-full overflow-hidden border-2 transition-all ${isActive ? 'border-emerald-500 p-[2px]' : 'border-transparent'}`}>
                {c.imageUrl ? (
                  <img src={c.imageUrl} className="w-full h-full object-cover rounded-full bg-slate-100" />
                ) : (
                  <div className={`w-full h-full flex items-center justify-center font-black text-lg rounded-full ${isActive ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                    {c.name.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <span className={`text-[9px] font-black w-14 truncate text-center ${isActive ? 'text-emerald-700' : 'text-slate-600'}`}>
                {c.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}