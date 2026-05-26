"use client";
import React from "react";
import { Grid } from "lucide-react";

export default function HorizontalCategory({ 
  categories, 
  activeCategoryId, 
  setActiveCategoryId, 
  setShowCategorySidebar 
}: any) {
  if (!categories || categories.length === 0) return null;

  return (
    // 🚨 Notice there are NO 'sticky' or 'fixed' classes here. It scrolls smoothly!
    <div className="px-3 bg-white pt-3 pb-2 border-b border-slate-100 shadow-sm relative z-10 mt-1 animate-fade-in w-full">
      <div className="flex overflow-x-auto gap-3 pb-2 pt-1 snap-x custom-scrollbar items-start">
        
        {/* "See All" Toggle Button */}
        <button onClick={() => setShowCategorySidebar(true)} className="snap-start shrink-0 flex flex-col items-center gap-1.5 group">
          <div className="w-14 h-14 rounded-full overflow-hidden border border-slate-200 bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center shadow-sm group-active:scale-95 transition-all duration-200 group-hover:shadow-md group-hover:border-slate-300">
            <Grid size={20} className="text-slate-500 group-hover:text-slate-700 transition-colors" />
          </div>
          <span className="text-[10px] font-black text-slate-600 leading-tight tracking-tight">See All</span>
        </button>

        {/* Dynamic Category Circles */}
        {categories.map((c: any) => (
          <button key={c.id} onClick={() => setActiveCategoryId(c.id)} className="snap-start shrink-0 flex flex-col items-center gap-1.5 group">
            <div className={`w-14 h-14 rounded-full overflow-hidden transition-all duration-200 group-active:scale-95
              ${activeCategoryId === c.id 
                ? 'border-2 border-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.15)] p-0.5 scale-105' 
                : 'border-2 border-slate-200 bg-slate-50 shadow-sm group-hover:border-emerald-300 group-hover:shadow-md'
              }`}>
              
              {/* 🚨 SAFELY FETCHES IMAGE OR FALLS BACK TO FIRST LETTER */}
              {c.imageUrl ? (
                <img src={c.imageUrl} className="w-full h-full object-cover rounded-full" alt={c.name} />
              ) : (
                <div className={`w-full h-full flex items-center justify-center font-black text-lg rounded-full transition-all duration-200
                  ${activeCategoryId === c.id 
                    ? 'bg-gradient-to-br from-emerald-400 to-teal-500 text-white' 
                    : 'bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400 group-hover:from-emerald-50 group-hover:to-teal-50 group-hover:text-emerald-500'
                  }`}>
                  {c.name.charAt(0).toUpperCase()}
                </div>
              )}

            </div>
            <span className={`text-[10px] text-center leading-tight truncate w-14 font-bold transition-colors duration-200
              ${activeCategoryId === c.id 
                ? 'text-emerald-600 font-black' 
                : 'text-slate-600 group-hover:text-emerald-500'
              }`}>
              {c.name}
            </span>
            {/* Active indicator dot */}
            {activeCategoryId === c.id && (
              <span className="w-1 h-1 rounded-full bg-emerald-500 -mt-0.5 animate-fade-in" />
            )}
          </button>
        ))}

      </div>
    </div>
  );
}