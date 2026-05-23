"use client";

import React from "react";
import { Lock, Zap, Timer, Sparkles, ArrowUpCircle, Flame, ArrowRight, Megaphone, ChevronRight } from "lucide-react";
import { UltraCompactItemCard } from "./CollectionBox";
import toast from "react-hot-toast";
export default function SpecialOffers({
  searchQuery,
  marketing,
  isEntireMenuFlashDeal,
  formatTime,
  upsellCampaigns,
  cartSubtotal,
  filteredSpecials,
  topSpecials,
  hasMoreSpecials,
  flashDealItems,
  itemsCache,
  cart,
  addToCart,
  onInitialAdd,
  removeFromCart,
  getDisplayPrice,
  getOriginalCrossedOutPrice,
  themePrimary,
  setViewAllModal,
  setModalVisibleCount,
  openCollectionModal,

  setAppliedCoupon,
  appliedCoupon,
}: any) {
  if (searchQuery) return null;

  const cartDropRule = upsellCampaigns?.find((c: any) => c.type === "CART_VALUE");
  const needsMoreForDrop = cartDropRule && cartSubtotal > 0 && cartSubtotal < cartDropRule.cartThreshold;
  const unlockedDrop = cartDropRule && cartSubtotal >= cartDropRule.cartThreshold;
  const parsedDropItems = cartDropRule ? JSON.parse(cartDropRule.bundleItems || "[]") : [];
  const previewDropPrice = parsedDropItems.length > 0 ? parsedDropItems[0].overridePrice : null;


  const allCachedItems = Array.isArray(itemsCache)
    ? itemsCache
    : Object.values(itemsCache || {})
      .flatMap((cat: any) =>
        Array.isArray(cat?.items)
          ? cat.items
          : Array.isArray(cat)
            ? cat
            : []
      );

  const resolvedDropItems = parsedDropItems
    .map((b: any) => {

      const item = allCachedItems.find(
        (i: any) =>
          String(i?.id) === String(b?.itemId)
      );

      if (!item) return null;

      return {
        ...item,
        overridePrice: b.overridePrice,
        quantity: b.quantity || 1,
      };
    })
    .filter(Boolean);


  const textCollections = (upsellCampaigns || []).filter((c: any) => {
    if (c.type !== "COLLECTION") return false;
    const tags = JSON.parse(c.itemTags || "{}");
    return (c.collectionPosition === "TEXT" || tags["__collectionPosition"] === "TEXT");
  });

  return (
    <div className="w-full flex flex-col gap-2">

      {/* 🚨 HIGH-END PREMIUM MARKETING BANNER */}
      {marketing?.settings?.bannerActive && (
        <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white py-3 px-4 flex items-center justify-center gap-3 shadow-[0_10px_30px_rgba(16,185,129,0.15)] rounded-2xl mx-3 mt-4 border border-emerald-500/30">
          {/* Aesthetic Star Overlay */}
          <div className="absolute inset-0 opacity-20 mix-blend-overlay bg-[url('https://www.transparenttextures.com/patterns/stardust.png')]"></div>
          {/* Moving Shine Effect */}
          <div className="absolute -inset-1 bg-gradient-to-r from-transparent via-emerald-400/20 to-transparent skew-x-12 translate-x-[-150%] animate-[shine_4s_infinite_ease-in-out]"></div>

          <Megaphone size={16} className="text-emerald-400 animate-bounce shrink-0 relative z-10" />
          <div className="text-[11px] font-black uppercase tracking-widest whitespace-nowrap overflow-hidden relative z-10 w-full text-center">
            <span className="animate-marquee inline-block text-emerald-50 drop-shadow-md">{marketing.settings.bannerText}</span>
          </div>
        </div>
      )}

      {/* 🚨 GLOBAL FLASH DEAL */}
      {isEntireMenuFlashDeal && marketing?.settings && (
        <div className="relative mx-3 mt-3 rounded-[1rem] overflow-hidden group border border-emerald-300 shadow-sm bg-white">
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 to-teal-500 bg-[length:200%_auto] animate-gradient opacity-15"></div>
          <div className="relative flex items-center justify-between px-3 py-2.5 z-10">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 bg-emerald-100 rounded-full flex items-center justify-center shrink-0 border border-emerald-200 shadow-inner">
                <Zap size={14} className="fill-emerald-500 text-emerald-500 animate-pulse" />
              </div>
              <div className="flex flex-col">
                <span className="text-[8px] font-black text-emerald-600 uppercase tracking-widest leading-none mb-0.5">Global Flash Deal</span>
                <span className="text-[11px] md:text-sm font-black text-slate-900 tracking-tight leading-none">{marketing.settings.flashDealDiscount}% OFF ENTIRE MENU</span>
              </div>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-[6px] md:text-[7px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Ends At</span>
              <span className="text-[9px] font-black text-emerald-700 bg-white px-1.5 py-0.5 rounded shadow-sm border border-emerald-100 flex items-center gap-0.5">
                <Timer size={8} />{formatTime(marketing.settings.flashDealEndTime)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 🚨 CART DROP BANNER */}
      {cartDropRule && (
        <div className="mx-3 mt-2">
          {needsMoreForDrop ? (
            <div className="relative overflow-hidden rounded-[1.9rem] bg-[linear-gradient(135deg,#0f172a_0%,#052e2b_20%,#064e3b_40%,#115e59_60%,#0f172a_100%)] border border-emerald-400/20 shadow-[0_20px_60px_rgba(16,185,129,0.25)]">
              {/* MULTI COLOR ORBS */}
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-emerald-400/25 rounded-full blur-3xl animate-pulse"></div>

              <div className="absolute top-10 left-[-30px] w-32 h-32 bg-cyan-400/20 rounded-full blur-3xl animate-pulse"></div>

              <div className="absolute bottom-[-30px] right-10 w-36 h-36 bg-teal-300/15 rounded-full blur-3xl animate-pulse"></div>

              {/* GLASS OVERLAY */}
              <div className="absolute inset-0 bg-white/[0.03] backdrop-blur-[2px]"></div>
              {/* SHINE */}
              <div className="absolute -inset-1 bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12 translate-x-[-180%] animate-[shine_5s_infinite]"></div>

              <div className="relative z-10 p-4">

                {/* TOP */}
                <div className="flex items-start justify-between gap-3">

                  <div className="flex gap-3">

                    {/* ICON */}
                    <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur border border-white/10 flex items-center justify-center shadow-inner shrink-0">

                      <Sparkles
                        size={22}
                        className="text-emerald-300 animate-pulse"
                      />
                    </div>

                    {/* TEXT */}
                    <div>

                      <div className="flex items-center gap-2">

                        <h3 className="text-[13px] font-black text-white leading-tight">
                          {cartDropRule.title ||
                            "Premium Unlock Rewards"}
                        </h3>

                        <div className="px-2 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/20 text-[6px] font-black uppercase tracking-[0.18em] text-emerald-200">
                          Locked
                        </div>
                      </div>

                      <p className="text-[9px] font-bold text-emerald-50/80 mt-1 leading-relaxed max-w-[230px]">

                        Add ₹
                        {(cartDropRule.cartThreshold -
                          cartSubtotal).toFixed(0)}

                        more to unlock exclusive rewards.
                      </p>
                    </div>
                  </div>

                  {/* VIP COUPON PREVIEW */}
                  {cartDropRule.cartDiscountPercent > 0 && (
                    <div className="px-3 py-2 rounded-2xl bg-white/10 backdrop-blur border border-white/10">

                      <div className="text-[7px] font-black uppercase tracking-widest text-emerald-200">
                        VIP Coupon
                      </div>

                      <div className="text-[13px] font-black text-white mt-0.5">
                        {cartDropRule.cartDiscountPercent}% OFF
                      </div>
                    </div>
                  )}
                </div>

                {/* PROGRESS */}
                <div className="mt-4">

                  <div className="flex items-center justify-between mb-1.5">

                    <span className="text-[7px] font-black uppercase tracking-[0.18em] text-emerald-200">
                      Unlock Progress
                    </span>

                    <span className="text-[8px] font-black text-white">
                      ₹{cartSubtotal} / ₹{cartDropRule.cartThreshold}
                    </span>
                  </div>

                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">

                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 transition-all duration-700"
                      style={{
                        width: `${Math.min(
                          100,
                          (cartSubtotal /
                            cartDropRule.cartThreshold) *
                          100
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                {/* REWARDS PREVIEW */}
                {resolvedDropItems.length > 0 && (
                  <div className="mt-4">

                    <div className="flex items-center gap-2 mb-2">

                      <Lock
                        size={10}
                        className="text-emerald-200"
                      />

                      <span className="text-[8px] font-black uppercase tracking-[0.22em] bg-gradient-to-r from-emerald-100 to-cyan-100 bg-clip-text text-transparent">Unlockable Rewards
                      </span>
                    </div>

                    <div className="flex gap-2 overflow-x-auto pb-2 snap-x snap-mandatory custom-scrollbar scroll-smooth">
                      {resolvedDropItems.map(
                        (item: any) => {

                          return (
                            <div
                              key={item.id}
                              className="group relative snap-start min-w-[112px] max-w-[112px] rounded-[1.3rem] overflow-hidden bg-white/[0.08] backdrop-blur-xl border border-white/10 shrink-0 shadow-[0_8px_24px_rgba(0,0,0,0.18)] hover:translate-y-[-2px] transition-all duration-300">

                              {/* LOCK OVERLAY */}
                              <div className="absolute inset-0 z-20 bg-gradient-to-b from-black/10 via-black/20 to-black/30 backdrop-blur-[2px] flex items-center justify-center">
                                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-white/20 to-white/10 border border-white/20 backdrop-blur flex items-center justify-center shadow-[0_8px_20px_rgba(0,0,0,0.25)] animate-pulse">
                                  <Lock
                                    size={16}
                                    className="text-white"
                                  />
                                </div>
                              </div>

                              {/* IMAGE */}
                              <div className="relative h-[68px] bg-[#f4f4f4] overflow-hidden flex items-center justify-center">
                                <img
                                  src={
                                    item.imageUrl ||
                                    item.image ||
                                    "/placeholder-food.jpg"
                                  }
                                  alt={item.name}
                                  className="w-full h-full object-cover object-center group-hover:scale-110 transition-transform duration-500" />

                                {/* PRICE BADGE */}
                                <div className="absolute bottom-1.5 left-1.5 px-2 py-[4px] rounded-full bg-white/90 text-[7px] font-black text-emerald-600 shadow-sm">

                                  ₹{item.overridePrice}
                                </div>
                              </div>

                              {/* CONTENT */}
                              <div className="p-2.5">

                                <h4 className="text-[9px] font-black text-white line-clamp-1">
                                  {item.name}
                                </h4>

                                <div className="flex items-center gap-1 mt-1">

                                  <span className="text-[7px] line-through text-white/40 font-black">
                                    ₹{item.price}
                                  </span>

                                  <span className="text-[10px] font-black text-emerald-300">
                                    ₹{item.overridePrice}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        }
                      )}
                    </div>
                  </div>
                )}

                {/* CTA */}
                <div className="mt-4 flex items-center justify-between">

                  <div className="flex items-center gap-2">

                    <Flame
                      size={12}
                      className="text-orange-300 animate-pulse"
                    />

                    <span className="text-[8px] font-black uppercase tracking-[0.15em] text-emerald-100">
                      Premium rewards waiting
                    </span>
                  </div>

                  <div className="px-3 py-2 rounded-xl bg-white text-emerald-700 text-[8px] font-black uppercase tracking-widest shadow-lg">

                    Add More
                  </div>
                </div>
              </div>
            </div>
          ) : unlockedDrop ? (

            <div className="relative bg-gradient-to-br from-emerald-500 via-teal-500 to-emerald-600 rounded-[1.4rem] overflow-hidden shadow-[0_15px_40px_rgba(16,185,129,0.25)] border border-white/20">

              {/* PREMIUM GLOW */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.22),transparent_40%)]"></div>

              {/* SHINE */}
              <div className="absolute -inset-1 bg-gradient-to-r from-transparent via-white/15 to-transparent skew-x-12 translate-x-[-180%] animate-[shine_4s_infinite]"></div>

              <div className="relative z-10 p-4">

                {/* HEADER */}
                <div className="flex items-start justify-between gap-3">

                  <div className="flex gap-3">

                    <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur border border-white/20 flex items-center justify-center shadow-inner shrink-0">
                      <Sparkles
                        size={20}
                        className="text-white animate-pulse"
                      />
                    </div>

                    <div>
                      <h3 className="text-[14px] font-black bg-gradient-to-r from-white via-emerald-100 to-cyan-100 bg-clip-text text-transparent leading-tight tracking-tight drop-shadow-sm">   {cartDropRule.title
                        ? cartDropRule.title
                        : "Premium Rewards Unlocked ✨"}
                      </h3>

                      <p className="text-[9px] font-bold text-emerald-50/90 mt-1 leading-relaxed max-w-[230px]">

                        {cartDropRule.cartDiscountPercent > 0
                          ? `You unlocked ${cartDropRule.cartDiscountPercent}% OFF on your order.`
                          : resolvedDropItems.length > 0
                            ? `Exclusive item rewards unlocked for your cart.`
                            : "Premium rewards unlocked."}

                      </p>
                    </div>
                  </div>

                  {cartDropRule.cartDiscountPercent > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon({
                          type: "PERCENTAGE",
                          value:
                            cartDropRule.cartDiscountPercent,
                          code: "CART_DROP",
                        });
                      }}
                      className={`px-3 py-2 rounded-xl text-[8px] font-black uppercase tracking-widest transition-all shadow-lg ${appliedCoupon?.code === "CART_DROP"
                        ? "bg-white text-emerald-600"
                        : "bg-white/15 text-white border border-white/20 hover:bg-white/20"
                        }`}
                    >
                      {appliedCoupon?.code === "CART_DROP"
                        ? "Applied"
                        : `Apply ${cartDropRule.cartDiscountPercent}% OFF`}
                    </button>
                  )}
                </div>
                {/* REWARD TAG */}
                <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/12 backdrop-blur border border-white/15 shadow-inner">

                  <Sparkles
                    size={10}
                    className="text-emerald-100 animate-pulse"
                  />

                  <span className="text-[7px] font-black uppercase tracking-[0.18em] text-white/90">
                    Exclusive Unlock Reward
                  </span>
                </div>
                {/* ITEMS */}
                {resolvedDropItems.length > 0 && (
                  <div className="mt-4 flex gap-2 overflow-x-auto pb-1 custom-scrollbar">

                    {resolvedDropItems.map((item: any) => {

                      const alreadyInCart =
                        Object.values(cart || {}).some(
                          (c: any) =>
                            c?.item?.isCartDropOffer
                        );

                      return (
                        <div
                          key={item.id}
                          className="min-w-[132px] max-w-[132px] bg-white/95 backdrop-blur rounded-[1.3rem] overflow-hidden border border-white/50 shadow-xl shrink-0"
                        >

                          {/* IMAGE */}
                          <div className="relative h-[82px] bg-[#f8f8f8] overflow-hidden">

                            <img
                              src={
                                item.imageUrl ||
                                item.image ||
                                "/placeholder-food.jpg"
                              }
                              alt={item.name}
                              className="w-full h-full object-cover object-center"
                            />

                            <div className="absolute top-1.5 left-1.5 px-2 py-[4px] rounded-full bg-emerald-500 text-white text-[6px] font-black uppercase tracking-widest shadow-md">
                              Unlocked
                            </div>
                          </div>

                          {/* CONTENT */}
                          <div className="p-2.5">

                            <h4 className="text-[9px] font-black text-slate-900 line-clamp-1">
                              {item.name}
                            </h4>

                            <div className="flex items-center gap-1 mt-1">

                              <span className="text-[8px] line-through text-slate-400 font-black">
                                ₹{item.price}
                              </span>

                              <span className="text-[11px] font-black text-emerald-600">
                                ₹{item.overridePrice}
                              </span>
                            </div>

                            <button
                              type="button"
                              disabled={alreadyInCart}
                              onClick={() => {

addToCart({
  ...item,

  // UNIQUE VIP ITEM
  id: `${item.id}_reward_${cartDropRule.id}`,

  // TRACK ORIGINAL
  originalItemId: item.id,

  // VIP FLAGS
  isCartDropOffer: true,
  cartDropRuleId: cartDropRule.id,

  // 🚨 FORCE SPECIAL PRICE EVERYWHERE
  specialCartDropPrice:
    Number(item.overridePrice || 2),

  price:
    Number(item.overridePrice || 2),

  basePrice:
    Number(item.overridePrice || 2),

  sellingPrice:
    Number(item.overridePrice || 2),

  mrp:
    Number(item.overridePrice || 2),

  discountedPrice:
    Number(item.overridePrice || 2),

  finalPrice:
    Number(item.overridePrice || 2),

  pricePaid:
    Number(item.overridePrice || 2),

  // 🚨 SOME ITEMS USE VARIANTS
  variants: item.variants?.map(
    (v: any) => ({
      ...v,
      price:
        Number(item.overridePrice || 2),
      sellingPrice:
        Number(item.overridePrice || 2),
    })
  ),

  quantityLimit: 1,
});
                               
                                toast.success(
                                  `${item.name} unlocked for ₹${item.overridePrice} ✨`
                                );
                              }}
                              className={`mt-2 w-full py-2 rounded-xl text-[8px] font-black uppercase tracking-widest transition-all ${alreadyInCart
                                ? "bg-slate-100 text-slate-400"
                                : "bg-emerald-500 text-white shadow-lg shadow-emerald-500/20 active:scale-95"
                                }`}
                            >
                              {alreadyInCart
                                ? "Unlocked"
                                : `Get ₹${item.overridePrice}`}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* 🚨 FEATURED SPECIALS */}
      {filteredSpecials?.length > 0 && (
        <div className="pt-3 pb-2 mb-1">
          <div className="flex justify-between items-center px-3 md:px-4 mb-2">
            <h2 className="text-[11px] md:text-[13px] font-black text-slate-900 uppercase tracking-widest flex items-center gap-1.5">
              <Sparkles size={14} className="text-emerald-500" /> Featured Specials
            </h2>
          </div>
          <div className="flex overflow-x-auto gap-3 px-3 md:px-4 pb-3 snap-x custom-scrollbar">
            {topSpecials.map((item: any) => (
              <div key={item.id} className="snap-start shrink-0">
                {/* 🚨 FIX: onInitialAdd passed properly to trigger Smart Pairings! */}
                <UltraCompactItemCard
                  item={item} cart={cart} addToCart={addToCart} onInitialAdd={onInitialAdd} removeFromCart={removeFromCart}
                  getDisplayPrice={getDisplayPrice} getOriginalCrossedOutPrice={getOriginalCrossedOutPrice} themePrimary={themePrimary}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 🚨 TEXT COLLECTIONS */}
      {textCollections.length > 0 && (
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
                  <button className="text-[10px] font-bold text-rose-600 flex items-center">See all <ChevronRight size={12} /></button>
                </div>
                <div className="flex overflow-x-auto gap-3 pb-3 snap-x custom-scrollbar">
                  {resolvedItems.map((item: any) => (
                    <div key={item.id} className="snap-start shrink-0">
                      {/* 🚨 FIX: onInitialAdd passed here too! */}
                      <UltraCompactItemCard
                        item={item} cart={cart} addToCart={addToCart} onInitialAdd={onInitialAdd} removeFromCart={removeFromCart}
                        getDisplayPrice={getDisplayPrice} getOriginalCrossedOutPrice={getOriginalCrossedOutPrice} themePrimary={themePrimary}
                      />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes shine { 0% { transform: translateX(-150%) skewX(-12deg); } 20%, 100% { transform: translateX(250%) skewX(-12deg); } }
      `}} />
    </div>
  );
}