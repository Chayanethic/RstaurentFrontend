"use client";
import React from "react";
import { Plus, Zap, Star } from "lucide-react";

export const VegMark = () => <div className="w-3 h-3 border border-emerald-500 flex items-center justify-center p-[1px] rounded-[3px] bg-white shadow-sm shrink-0"><div className="w-full h-full bg-emerald-500 rounded-[1.5px]"></div></div>;
export const NonVegMark = () => <div className="w-3 h-3 border border-rose-500 flex items-center justify-center p-[1px] rounded-[3px] bg-white shadow-sm shrink-0"><div className="w-full h-full bg-rose-500 rounded-[1.5px]"></div></div>;

// 🚨 ULTRA-COMPACT ZEPTO ADD BUTTON
export function CartControls({
  item,
  cart,
  addToCart,
  onInitialAdd,
  removeFromCart,
  themePrimary,
  isComboContext = false,

  // 🚨 NEW
  disableIncrease = false,

}: any) {
  const safeCart = cart || {};
  const cartKey = isComboContext ? `${item.id}_combo` : item.id;

  return safeCart[cartKey] ? (
    <div className="flex items-center rounded-[6px] overflow-hidden h-[24px] w-full bg-emerald-50 border border-emerald-500 text-emerald-700 shadow-sm">
      <button onClick={() => removeFromCart(item.id, isComboContext)} className="flex-1 h-full flex items-center justify-center font-black text-xs active:bg-emerald-200 transition-colors">−</button>
      <span className={`w-5 text-center font-black text-[10px] text-emerald-700`}>{safeCart[cartKey].quantity}</span>
      {!disableIncrease && (
        <button
          onClick={() =>
            addToCart(item, isComboContext)
          }
          className="flex-1 h-full flex items-center justify-center font-black text-xs active:bg-emerald-200 transition-colors"
        >
          +
        </button>
      )} </div>
  ) : (
    <button onClick={() => (onInitialAdd ? onInitialAdd(item, isComboContext) : addToCart(item, isComboContext))} className="w-full h-[24px] flex items-center justify-center gap-0.5 font-black text-[9px] rounded-[6px] active:scale-95 transition-all uppercase tracking-wider bg-white text-emerald-600 border border-emerald-200 shadow-md hover:border-emerald-500">
      ADD <Plus size={10} strokeWidth={3} />
    </button>
  );
}

// 🚨 COMPACT BUNDLE CARD
export function ComboBundleCard({ item, itemsCache, allSpecials, cart, addToCart, onInitialAdd, removeFromCart, currentPrice, originalPrice }: any) {
  const addonNames = item.promotionText ? item.promotionText.replace("Includes: ", "").split(" + ").map((s: string) => s.trim()).filter((s: string) => s && s.toLowerCase() !== item.name.toLowerCase()) : [];

  return (
    <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 p-2 rounded-[1rem] shadow-sm w-full relative overflow-hidden group mb-2">
      <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-500 to-orange-500 text-white text-[6px] font-black px-1.5 py-0.5 rounded-bl shadow-sm uppercase tracking-widest animate-pulse">Bundle</div>
      <div className="flex items-center gap-2">
        <div className="w-12 h-12 rounded-xl bg-white border border-amber-100 overflow-hidden shrink-0 shadow-sm">
          {item.imageUrl ? <img src={item.imageUrl} className="w-full h-full object-cover" /> : <span className="flex h-full items-center justify-center text-xl opacity-30">📦</span>}
        </div>
        <div className="flex-1">
          <h3 className="font-black text-[11px] text-amber-950 line-clamp-1">{item.name}</h3>
          <p className="text-[8px] font-bold text-amber-700/70 line-clamp-1">Includes: {addonNames.join(", ")}</p>
          <div className="flex items-center gap-1 mt-1">
            <span className="text-xs font-black text-amber-600">₹{currentPrice}</span>
            {originalPrice && <span className="text-[8px] line-through text-amber-700/50 font-bold">₹{originalPrice}</span>}
          </div>
        </div>
        <div className="w-[65px] shrink-0">
          <CartControls item={item} cart={cart} addToCart={addToCart} onInitialAdd={onInitialAdd} removeFromCart={removeFromCart} themePrimary="text-amber-600" isComboContext={true} />
        </div>
      </div>
    </div>
  )
}

// 🚨 HORIZONTAL FEATURED CARD (Zomato Style, slightly smaller)
export function ZomatoStyleItemCard({ item, cart, addToCart, onInitialAdd, removeFromCart, currentPrice, originalPrice, themePrimary, isFlash = false, flashDiscount = 0 }: any) {
  if (!item.isAvailable) return null;
  return (
    <div className="bg-white flex flex-col relative rounded-[1rem] p-1.5 shadow-sm border border-slate-100 w-full h-full">
      <div className="w-full aspect-[4/3] rounded-xl bg-slate-50 relative border border-slate-100 shadow-inner z-0">
        <div className="w-full h-full rounded-xl overflow-hidden relative">
          {item.imageUrl ? <img src={item.imageUrl} loading="lazy" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-2xl opacity-10 bg-slate-100">🍽️</div>}
          <div className="absolute top-1 left-1 bg-white/90 p-[1.5px] rounded shadow-sm z-10">{item.isVeg ? <VegMark /> : <NonVegMark />}</div>
          {isFlash && flashDiscount > 0 ? (
            <div className="absolute top-0 right-0 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-bl-lg z-20 shadow-md">
              {flashDiscount}% OFF
            </div>
          ) : item.promotionLabel && item.promotionLabel !== 'Combo Deal' && (
            <div className="absolute top-0 right-0 bg-blue-500 text-white text-[6px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-bl-lg z-20 shadow-md">{item.promotionLabel}</div>
          )}
        </div>
        <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-[85%] z-30">
          <CartControls item={item} cart={cart} addToCart={addToCart} onInitialAdd={onInitialAdd} removeFromCart={removeFromCart} themePrimary={themePrimary} isComboContext={false} />
        </div>
      </div>
      <div className="flex-1 flex flex-col justify-between px-1 pt-4 pb-1 mt-1">
        <h3 className="font-black text-[10px] leading-tight line-clamp-2 text-slate-800 text-center">{item.name}</h3>
        <div className="flex flex-col items-center justify-center mt-1">
          {originalPrice && <span className="text-[7px] line-through font-bold text-slate-400">₹{originalPrice}</span>}
          <span className={`font-black text-[12px] leading-none tracking-tight ${isFlash ? 'text-emerald-600' : 'text-slate-900'}`}>₹{currentPrice}</span>
        </div>
      </div>
    </div>
  );
}

// 🚨 ULTRA-COMPACT ZEPTO SQUARE CARD (Used in the Main Menu Grid)
export function SquareItemCard({ item, cart, addToCart, onInitialAdd, removeFromCart, currentPrice, originalPrice, themePrimary, isFlash = false, flashDiscount = 0 }: any) {
  if (!item.isAvailable) return null;
  return (
    <div className="bg-white p-1.5 rounded-[1rem] flex flex-col shadow-[0_2px_10px_rgba(0,0,0,0.02)] border border-slate-100 hover:border-emerald-200 transition-all duration-300 w-full">
      <div className="w-full aspect-square rounded-[12px] bg-slate-50 relative border border-slate-100 shadow-inner z-0 overflow-visible">
        <div className="w-full h-full rounded-[12px] overflow-hidden relative">
          {item.imageUrl ? <img src={item.imageUrl} loading="lazy" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-xl opacity-10 bg-slate-100">🍽️</div>}
          <div className="absolute top-1.5 left-1.5 bg-white/90 p-[1.5px] rounded shadow-sm z-10">{item.isVeg ? <VegMark /> : <NonVegMark />}</div>

          {/* Zepto Style Discount Pill */}
          {isFlash && flashDiscount > 0 ? (
            <div className="absolute top-0 right-0 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-bl-lg shadow-md z-20">
              {flashDiscount}% OFF
            </div>
          ) : originalPrice ? (
            <div className="absolute top-0 right-0 bg-gradient-to-r from-rose-500 to-pink-500 text-white text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-bl-lg shadow-md z-20">
              SAVE ₹{(originalPrice - currentPrice).toFixed(0)}
            </div>
          ) : null}
        </div>

        {/* Floating Add Button overlapping exactly on the bottom edge */}
        <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-[85%] z-30 drop-shadow-md">
          <CartControls item={item} cart={cart} addToCart={addToCart} onInitialAdd={onInitialAdd} removeFromCart={removeFromCart} themePrimary={themePrimary} isComboContext={false} />
        </div>
      </div>

      {/* Tiny text layout */}
      <div className="flex-1 flex flex-col justify-between px-1 pt-4 pb-0.5 mt-0.5">
        <div className="flex-1 flex flex-col justify-start">
          <h3 className="font-black text-[10px] leading-tight line-clamp-2 text-slate-800">{item.name}</h3>
          {item.description && <p className="text-[7px] text-slate-400 font-bold line-clamp-1 mt-0.5 leading-tight">{item.description}</p>}
        </div>
        <div className="flex items-center gap-1.5 mt-1.5">
          <span className={`font-black text-[12px] leading-none tracking-tight ${isFlash || originalPrice ? 'text-rose-600' : 'text-slate-900'}`}>₹{currentPrice}</span>
          {originalPrice && <span className="text-[8px] line-through font-bold text-slate-400 mt-0.5">₹{originalPrice}</span>}
        </div>
      </div>
    </div>
  );
}