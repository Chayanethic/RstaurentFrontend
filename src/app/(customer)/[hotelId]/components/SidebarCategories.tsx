"use client";
import React from "react";
import { Grid } from "lucide-react";

export default function SidebarCategories({ categories, activeCategoryId, setActiveCategoryId }: any) {
  
  return (
    <div className="w-[85px] bg-slate-50/50 border-r border-slate-100 overflow-y-auto shrink-0 custom-scrollbar h-full py-3 shadow-[inset_-4px_0_10px_rgba(0,0,0,0.01)] relative z-20 space-y-2">
      
      {/* 1. All Items */}
      <button onClick={() => setActiveCategoryId("ALL")} className={`w-full py-2 px-1 flex flex-col items-center justify-center gap-1.5 relative transition-all group ${activeCategoryId === "ALL" ? 'bg-white shadow-sm rounded-l-xl border-y border-l border-slate-100 scale-105 ml-1' : 'hover:bg-white/60'}`}>
        <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-colors ${activeCategoryId === "ALL" ? 'bg-emerald-500 text-white shadow-md' : 'bg-white border border-slate-200 text-slate-400 group-hover:border-emerald-200 group-hover:text-emerald-500'}`}>
          <Grid size={18}/>
        </div>
        <span className={`text-[8px] text-center leading-tight tracking-wide ${activeCategoryId === "ALL" ? 'font-black text-emerald-700' : 'font-bold text-slate-500'}`}>All Items</span>
      </button>

      <div className="w-10 mx-auto border-t border-slate-200 my-3"></div>

      {/* 2. Regular Categories */}
      {categories.map((c: any) => (
        <button key={c.id} onClick={() => setActiveCategoryId(c.id)} className={`w-full py-2 px-1 flex flex-col items-center justify-center gap-1.5 relative transition-all group ${activeCategoryId === c.id ? 'bg-white shadow-sm rounded-l-xl border-y border-l border-slate-100 scale-105 ml-1' : 'hover:bg-white/60'}`}>
          <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 overflow-hidden transition-colors ${activeCategoryId === c.id ? 'border-2 border-emerald-500 shadow-md p-0.5' : 'bg-white border border-slate-200 text-slate-400 group-hover:border-emerald-200'}`}>
            {c.imageUrl ? (
              <img src={c.imageUrl} className="w-full h-full object-cover rounded-full"/>
            ) : (
              <span className={`font-black text-sm ${activeCategoryId === c.id ? 'text-emerald-500' : 'text-slate-400'}`}>{c.name.charAt(0).toUpperCase()}</span>
            )}
          </div>
          <span className={`text-[8px] text-center leading-tight px-1 ${activeCategoryId === c.id ? 'font-black text-emerald-700' : 'font-bold text-slate-500'}`}>{c.name}</span>
        </button>
      ))}
    </div>
  );
}