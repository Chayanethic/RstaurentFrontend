"use client";
import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { Layers, ChevronLeft, Package2, X, Plus, Minus, ArrowRight } from "lucide-react";

// ==========================================
// 1. POLISHED MINI CARD (Bigger Text, Premium UI)
// ==========================================
const MicroGridItemCard = ({ item, cart, addToCart, removeFromCart, currentPrice, originalPrice }: any) => {
  const cartItem = cart?.[item.id];
  const qty = cartItem?.quantity || 0;
  const discount = originalPrice > currentPrice ? originalPrice - currentPrice : 0;

  return (
    <div className="flex flex-col bg-white rounded-[1.25rem] p-1.5 relative border border-slate-100 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] w-full h-full hover:shadow-[0_8px_30px_-4px_rgba(0,0,0,0.1)] transition-shadow">
      
      {/* Category Tag */}
      {item.category && (
        <div className="absolute top-2 left-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-[7px] font-black px-1.5 py-0.5 rounded flex items-center justify-center z-10 uppercase tracking-widest shadow-sm">
          {item.category.substring(0, 10)}
        </div>
      )}

      {/* Image Area with Premium Gradient Background */}
      <div className="relative w-full aspect-square bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-[1rem] mb-2 flex items-center justify-center overflow-visible border border-slate-50">
        {item.imageUrl ? (
          <img src={item.imageUrl} className="w-full h-full object-contain p-1.5 drop-shadow-md" alt={item.name} />
        ) : (
          <div className="text-slate-300"><Package2 size={28}/></div>
        )}

        {/* Action Button */}
        <div className="absolute -bottom-2 -right-1 z-20">
          {qty > 0 ? (
            <div className="h-8 flex items-center bg-white border-2 border-rose-500 rounded-[10px] shadow-md overflow-hidden">
              <button onClick={(e) => { e.stopPropagation(); removeFromCart(item.id); }} className="w-6 h-full flex items-center justify-center text-rose-500 active:bg-rose-50"><Minus size={12} strokeWidth={3} /></button>
              <span className="text-[10px] font-black text-rose-500 w-4 text-center">{qty}</span>
              <button onClick={(e) => { e.stopPropagation(); addToCart(item); }} className="w-6 h-full flex items-center justify-center text-rose-500 active:bg-rose-50"><Plus size={12} strokeWidth={3} /></button>
            </div>
          ) : (
            <button
              onClick={(e) => { e.stopPropagation(); addToCart(item); }}
              className="w-8 h-8 bg-white border-2 border-rose-500 rounded-[10px] flex items-center justify-center text-rose-500 shadow-md active:scale-95 transition-transform hover:bg-rose-50"
            >
              <Plus strokeWidth={3} size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Details Section (ENHANCED LEGIBILITY) */}
      <div className="px-1 flex flex-col justify-between flex-1 pb-1">
        <div>
          {/* Price Block */}
          <div className="flex items-center gap-1.5 mb-1 flex-wrap">
            <div className="bg-emerald-50 text-emerald-700 border border-emerald-100 text-[11px] font-black px-1.5 py-[2px] rounded-md shadow-sm leading-none">
              ₹{currentPrice}
            </div>
            {discount > 0 && (
              <span className="text-slate-400 text-[9px] font-bold line-through leading-none">₹{originalPrice}</span>
            )}
          </div>
          {/* Name Block */}
          <h3 className="text-[12px] font-black text-slate-800 leading-tight line-clamp-2 mt-1">{item.name}</h3>
        </div>
        
        {/* Discount Alert */}
        <div className="mt-1.5 h-3 flex items-end">
          {discount > 0 && <span className="text-[9px] font-black text-rose-500 tracking-wide">SAVE ₹{discount}</span>}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// MAIN COMPONENT
// ==========================================
export default function NestedCollection({ 
  campaign, itemsCache, cart, addToCart, removeFromCart, getDisplayPrice, getOriginalCrossedOutPrice 
}: any) {
  
  const [isOpen, setIsOpen] = useState(false);
  const [activeSubcat, setActiveSubcat] = useState<any | null>(null);
  const [mounted, setMounted] = useState(false);

  // Parse once for UI
  const subcategories = useMemo(() => {
    try {
      return JSON.parse(campaign.subcategories || "[]");
    } catch (e) { return []; }
  }, [campaign.subcategories]);

  // Flatten once to save CPU cycles
  const flattenedCache = useMemo(() => {
    return Object.values(itemsCache || {}).flat() as any[];
  }, [itemsCache]);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  if (!subcategories || subcategories.length === 0) return null;

  const handleClose = () => {
    setIsOpen(false);
    setTimeout(() => setActiveSubcat(null), 300);
  };

  const ModalContent = (
    <>
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes sheetSlideUp { 0% { transform: translateY(100%); opacity: 0; } 100% { transform: translateY(0); opacity: 1; } }
        @keyframes backdropFade { 0% { opacity: 0; } 100% { opacity: 1; } }
        @keyframes contentFadeIn { 0% { opacity: 0; transform: scale(0.98); } 100% { opacity: 1; transform: scale(1); } }
        .animate-sheet-up { animation: sheetSlideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-backdrop { animation: backdropFade 0.3s ease-out forwards; }
        .animate-content { animation: contentFadeIn 0.3s ease-out forwards; }
        .custom-scrollbar::-webkit-scrollbar { display: none; }
      `}} />

      {/* DARK BACKDROP */}
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[90] animate-backdrop" onClick={handleClose} />

      {/* BOTTOM SHEET */}
      <div className="fixed bottom-0 left-0 w-full h-[90dvh] bg-[#f8fafc] rounded-t-[2rem] z-[100] flex flex-col animate-sheet-up shadow-2xl overflow-hidden pointer-events-auto">
        
        {/* Drag Handle */}
        <div className="w-full flex justify-center pt-3 pb-2 shrink-0 bg-white cursor-pointer" onClick={handleClose}>
          <div className="w-10 h-1.5 bg-slate-200 rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-4 pb-4 pt-1 bg-white border-b border-slate-100 shadow-sm shrink-0">
          <div className="flex items-center gap-3">
            {activeSubcat && (
              <button 
                onClick={() => setActiveSubcat(null)}
                className="w-9 h-9 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-100 transition-colors shadow-sm"
              >
                <ChevronLeft size={20} strokeWidth={2.5} />
              </button>
            )}
            <div>
              <p className="text-[9px] font-black uppercase tracking-widest text-indigo-500 mb-0.5">
                {activeSubcat ? campaign.title : 'Explore Menu'}
              </p>
              <h2 className="text-xl font-black text-slate-900 tracking-tight leading-none">
                {activeSubcat ? activeSubcat.name : campaign.title}
              </h2>
            </div>
          </div>
          <button onClick={handleClose} className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center hover:bg-slate-200 transition-colors">
            <X size={16} strokeWidth={2.5} />
          </button>
        </div>

        {/* SCROLLABLE CONTENT */}
        <div className="flex-1 overflow-y-auto custom-scrollbar relative w-full h-full">
          
          {/* VIEW A: SUBCATEGORY GRID */}
          {!activeSubcat && (
            <div className="p-4 animate-content">
              <div className="grid grid-cols-3 gap-3 md:gap-4">
                {subcategories.map((sub: any) => (
                  <button 
                    key={sub.id}
                    onClick={() => setActiveSubcat(sub)}
                    className="group relative flex flex-col items-center justify-center bg-white border border-slate-100 rounded-2xl p-3 shadow-sm hover:border-indigo-200 hover:shadow-md active:scale-95 transition-all aspect-square overflow-hidden"
                  >
                    <div className="relative z-10 flex flex-col items-center w-full">
                      {sub.imageUrl ? (
                        <div className="w-14 h-14 rounded-full border-[3px] border-slate-50 shadow-sm overflow-hidden mb-2">
                          <img src={sub.imageUrl} className="w-full h-full object-cover bg-slate-100" alt={sub.name} />
                        </div>
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-indigo-50 to-indigo-100 border-[3px] border-white text-indigo-600 flex items-center justify-center text-xl font-black shadow-sm mb-2">
                          {sub.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <h3 className="text-[12px] font-black text-slate-800 text-center leading-tight px-1">
                        {sub.name}
                      </h3>
                    </div>
                  </button>
                ))}
              </div>
              <div className="w-full h-[140px] shrink-0 pointer-events-none"></div>
            </div>
          )}

          {/* VIEW B: ITEMS GRID */}
          {activeSubcat && (
            <div className="p-3 animate-content">
              {activeSubcat.items && activeSubcat.items.length > 0 ? (
                <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                  {activeSubcat.items.map((b: any) => {
                     const itemData = flattenedCache.find((i: any) => String(i.id) === String(b.id || b.itemId));
                     if (!itemData) return null;

                     const itemWithOverride = { 
                         ...itemData, 
                         price: b.overridePrice || itemData.price 
                     };

                     return (
                       <MicroGridItemCard 
                         key={itemWithOverride.id}
                         item={itemWithOverride} 
                         cart={cart} 
                         addToCart={addToCart} 
                         removeFromCart={removeFromCart} 
                         currentPrice={getDisplayPrice(itemWithOverride, false)} 
                         originalPrice={getOriginalCrossedOutPrice ? getOriginalCrossedOutPrice(itemWithOverride, false) : itemData.price} 
                       />
                     );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-24 text-slate-400">
                  <Package2 size={40} className="mb-4 opacity-20" strokeWidth={1.5} />
                  <p className="text-xs font-black text-slate-500 tracking-wider uppercase">No items mapped</p>
                </div>
              )}
              <div className="w-full h-[140px] shrink-0 pointer-events-none"></div>
            </div>
          )}
        </div>
      </div>
    </>
  );

  const bgImage = campaign.imageUrl || null;

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="relative w-[150px] md:w-[180px] h-[180px] md:h-[200px] rounded-[1.25rem] overflow-hidden shadow-md border border-slate-100 group text-left flex flex-col active:scale-95 transition-all shrink-0 bg-slate-900"
      >
        {bgImage ? (
          <div 
            className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110" 
            style={{ backgroundImage: `url(${bgImage})` }} 
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-900 to-slate-900" />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/60 to-transparent opacity-90" />
        
        <div className="relative z-10 p-4 flex flex-col h-full justify-between text-white">
          <div className="flex justify-between items-start w-full">
            <div className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30 shadow-lg">
              <Layers size={16} className="text-white" />
            </div>
            <div className="bg-black/40 backdrop-blur-md rounded-full w-7 h-7 flex items-center justify-center border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity">
              <ArrowRight size={12} className="text-white" />
            </div>
          </div>
          
          <div className="transform translate-y-1 group-hover:translate-y-0 transition-transform">
            <p className="text-[8px] font-black uppercase tracking-[0.25em] text-indigo-300 mb-1.5 drop-shadow-md">
              Collection
            </p>
            <h3 className="text-[15px] font-black leading-tight tracking-tight drop-shadow-lg text-white">
              {campaign.title}
            </h3>
            <p className="text-[9px] font-bold text-slate-300 mt-2 flex items-center gap-1.5">
              <span className="w-1 h-1 rounded-full bg-indigo-400"></span>
              {subcategories.length} Categories
            </p>
          </div>
        </div>
      </button>

      {mounted && isOpen && createPortal(ModalContent, document.body)}
    </>
  );
}