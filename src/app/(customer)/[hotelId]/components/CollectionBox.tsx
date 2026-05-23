"use client";
import React from "react";
import { X, Plus } from "lucide-react";

// 🚨 ULTRA COMPACT CARD
export function UltraCompactItemCard({ item, cart, addToCart, onInitialAdd, removeFromCart, getDisplayPrice, getOriginalCrossedOutPrice }: any) {
  if (!item.isAvailable) return null;

  // 🚨 SMART PRICE PARSER (Safely handles 0, null, or missing overrides)
  const hasOverride = item.overridePrice !== undefined && item.overridePrice !== null && item.overridePrice !== "";
  const currentPrice = hasOverride ? Number(item.overridePrice) : getDisplayPrice(item, false);
  const originalPrice = hasOverride ? getDisplayPrice(item, false) : getOriginalCrossedOutPrice(item, false);
  
  const safeCart = cart || {};
  const cartKey = item.id;
  const qty = safeCart[cartKey]?.quantity || 0;

  const handleAdd = (e: any) => {
    e.stopPropagation();
    // 🚨 FIX: Explicitly send the safely calculated currentPrice!
    if (onInitialAdd) onInitialAdd(item, false, currentPrice);
    else addToCart(item, false, currentPrice);
  };

  const handleRemove = (e: any) => {
    e.stopPropagation();
    removeFromCart(item.id, false);
  };

  return (
    <div className="w-[125px] flex flex-col group relative">
      {/* Image Box with OVERLAPPING Button */}
      <div className="w-full aspect-[4/3] bg-slate-100 rounded-[12px] relative mb-3 border border-slate-100 shadow-sm">
        {item.imageUrl ? (
          <img src={item.imageUrl} className="w-full h-full object-cover rounded-[12px]" alt={item.name} />
        ) : (
          <div className="w-full h-full flex items-center justify-center opacity-20 text-2xl">🍽️</div>
        )}
        
        {item.tag && (
          <div className="absolute top-1 left-1 bg-gradient-to-r from-purple-500 to-indigo-500 text-white text-[7px] font-black uppercase px-1.5 py-0.5 rounded shadow-sm">
            {item.tag}
          </div>
        )}

        {/* 🚨 THE OVERLAPPING PINK ADD BUTTON */}
        <div className="absolute -bottom-3 right-1 z-20">
          {qty > 0 ? (
             <div className="flex items-center h-8 bg-white border border-rose-500 rounded-xl shadow-md overflow-hidden text-rose-600 w-16">
               <button onClick={handleRemove} className="flex-1 h-full flex items-center justify-center font-black active:bg-rose-50">−</button>
               <span className="text-[11px] font-black">{qty}</span>
               <button onClick={handleAdd} className="flex-1 h-full flex items-center justify-center font-black active:bg-rose-50">+</button>
             </div>
          ) : (
             <button onClick={handleAdd} className="w-8 h-8 bg-white border-2 border-rose-500 rounded-xl flex items-center justify-center text-rose-500 shadow-md active:scale-90 transition-transform">
               <Plus size={18} strokeWidth={3} />
             </button>
          )}
        </div>
      </div>

      {/* Details Area */}
      <div className="flex flex-col px-0.5">
        <div className="flex items-center gap-1.5 mb-1">
          <span className="bg-[#2e7d32] text-white text-[10px] font-black px-1.5 py-0.5 rounded shadow-sm leading-none tracking-wide">
            ₹{currentPrice}
          </span>
          {originalPrice && (
            <span className="text-[10px] line-through text-slate-500 font-bold leading-none">
              ₹{originalPrice}
            </span>
          )}
        </div>
        <h3 className="font-bold text-[11px] leading-tight line-clamp-2 text-slate-800">
          {item.name}
        </h3>
        {originalPrice && (
          <span className="text-[#2e7d32] font-black text-[9px] mt-0.5">
            ₹{(originalPrice - currentPrice).toFixed(0)} OFF
          </span>
        )}
      </div>
    </div>
  );
}

// 🚨 THE UNLIMITED SCROLL MODAL
export default function CollectionBox({ viewAllModal, setViewAllModal, cart, addToCart, onInitialAdd, removeFromCart, getDisplayPrice, getOriginalCrossedOutPrice, themePrimary }: any) {
  if (!viewAllModal.isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
      <div className="bg-[#f8faf9] rounded-t-[2rem] sm:rounded-2xl shadow-2xl w-full max-w-3xl h-[85vh] sm:h-[80vh] overflow-hidden flex flex-col animate-slide-up relative">
        
        {/* Sticky Header */}
        <div className="p-4 border-b border-slate-200 bg-white shrink-0 sticky top-0 z-20 shadow-sm flex justify-between items-center">
          <div className="flex items-center gap-2">
             <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
               {viewAllModal.icon}
             </div>
             <h2 className="font-black text-[15px] sm:text-base text-slate-900 tracking-tight">
               {viewAllModal.title}
             </h2>
          </div>
          <button onClick={() => setViewAllModal({ isOpen: false, title: "", items: [] })} className="w-8 h-8 bg-slate-100 text-slate-500 rounded-full flex items-center justify-center font-black hover:bg-slate-200 active:scale-95 shrink-0 border border-slate-200">
            <X size={16}/>
          </button>
        </div>
        
        {/* 🚨 ADDED pb-[120px] SO THE FLOATING CART DOESN'T HIDE BOTTOM ITEMS! */}
        <div className="flex-1 overflow-y-auto p-4 pb-[120px] custom-scrollbar relative transform-gpu scroll-smooth">
           <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-3 gap-y-6">
             {viewAllModal.items.map((item: any) => (
                <div key={item.id} className="flex justify-center">
                  <UltraCompactItemCard 
                    item={item} 
                    cart={cart} 
                    addToCart={addToCart} 
                    onInitialAdd={onInitialAdd} // 🚨 FIX: Pass this down to process correctly!
                    removeFromCart={removeFromCart} 
                    getDisplayPrice={getDisplayPrice} 
                    getOriginalCrossedOutPrice={getOriginalCrossedOutPrice} 
                    themePrimary={themePrimary} 
                  />
                </div>
             ))}
           </div>
        </div>

      </div>
    </div>
  );
}