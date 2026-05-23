"use client";
import React, { useState, useMemo, useRef } from "react";
import { Search, User, Receipt, RefreshCw, ShoppingCart, Crown, Gift, Sparkles, CheckCircle2, X, Grid, ChevronLeft, ArrowUp, ChevronRight } from "lucide-react";
import toast from "react-hot-toast";

import { SquareItemCard, ComboBundleCard, CartControls, VegMark, NonVegMark, ZomatoStyleItemCard } from "./components/ItemCards";
import MenuHeader from "./components/MenuHeader";
import SidebarCategories from "./components/SidebarCategories";
import FloatingCart from "./components/FloatingCart";
import SmartPairingModal from "./components/SmartPairingModal";
import SpecialOffers from "./components/SpecialOffers";
import TopCollection from "./components/TopCollection";
import TextCollection from "./components/TextCollection";
import BottomCollection from "./components/BottomCollection";
import BundleCollection from "./components/BundleCollection";
import CollectionBox from "./components/CollectionBox";
import FooterBanner from "./components/FooterBanner";

const findPerfectMatch = (addedItem: any, filteredUpsellCampaigns: any[]) => {
  return filteredUpsellCampaigns?.find((c: any) => c.type === 'PAIRING' && c.triggerItemId === addedItem.id);
};

export default function MenuScreen({
  hotelInfo, marketing, tableNumber, activeTab, setActiveTab, isSearchOpen, setIsSearchOpen, searchQuery, setSearchQuery, dietaryMode, setDietaryMode,
  isVipModalOpen, setIsVipModalOpen, isFlashDealLive, formatTime, comboDeals, highlightedCampaigns, flashDealItems, categories, activeCategoryId, setActiveCategoryId, activeCategoryData,
  activeCategoryItems, visibleCount, setVisibleCount, expandedCategories, toggleCategoryExpand, cart, setCart, cartArray, totalItems, cartSubtotal, flashDiscountAmount,
  addToCart, removeFromCart, setCheckoutPhase, customerStats, pastOrders, getDisplayPrice, getOriginalCrossedOutPrice, themePrimary, themeBg, itemsCache,
  customer, hasMoreOrders, loadMoreOrders, isFetchingMore, appliedCoupon, setAppliedCoupon,
  globalSearchResults, isSearching, refreshOrders, upsellCampaigns, campaigns
}: any) {

  const [activePairingRule, setActivePairingRule] = useState<any>(null);
  const [collectionCache, setCollectionCache] = useState<Record<string, any[]>>({});
  const [viewAllModal, setViewAllModal] = useState<{ isOpen: boolean, title: string, items: any[], icon?: any, isLoading?: boolean }>({ isOpen: false, title: "", items: [] });

  const [showCategorySidebar, setShowCategorySidebar] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (e.currentTarget.scrollTop > 400) setShowScrollTop(true);
    else setShowScrollTop(false);
  };

  const scrollToTop = () => { scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }); };

  const filteredUpsellCampaigns = useMemo(() => {
    if (!upsellCampaigns) return [];
    if (dietaryMode === "ALL") return upsellCampaigns;

    const allKnownItems = [
      ...Object.values(itemsCache || {}).flat(),
      ...(campaigns || []),
      ...(globalSearchResults || [])
    ];

    return upsellCampaigns.map((camp: any) => {
      if (!camp.bundleItems) return camp;
      try {
        const parsed = JSON.parse(camp.bundleItems);
        const validItems = parsed.filter((b: any) => {
          const itemData = allKnownItems.find((i: any) => i.id === b.itemId);
          if (!itemData) return false;
          if (dietaryMode === "VEG" && !itemData.isVeg) return false;
          if (dietaryMode === "NON_VEG" && itemData.isVeg) return false;
          return true;
        });

        if (camp.type === 'SMART_BUNDLE' && validItems.length !== parsed.length) return null;
        if (camp.type !== 'SMART_BUNDLE' && validItems.length === 0 && parsed.length > 0) return null;

        return { ...camp, bundleItems: JSON.stringify(validItems) };
      } catch (e) {
        return camp;
      }
    }).filter(Boolean);
  }, [upsellCampaigns, dietaryMode, itemsCache, campaigns, globalSearchResults]);

  const filteredComboDeals = useMemo(() => {
    if (!comboDeals) return [];
    if (dietaryMode === "ALL") return comboDeals;
    return comboDeals.filter((item: any) => {
      if (dietaryMode === "VEG" && !item.isVeg) return false;
      if (dietaryMode === "NON_VEG" && item.isVeg) return false;
      return true;
    });
  }, [comboDeals, dietaryMode]);

  const handleInitialAdd = (item: any, isComboContext: boolean, overridePrice?: number, isCartDropOffer: boolean = false) => {
    addToCart(item, isComboContext, overridePrice, isCartDropOffer);
    const matchRule = findPerfectMatch(item, filteredUpsellCampaigns);
    if (matchRule) setActivePairingRule(matchRule);
    else toast.success("Added to cart!", { duration: 1000 });
  };

  const handleAcceptUpsell = (item: any, isComboContext: boolean, overridePrice?: number) => {
    addToCart(item, isComboContext, overridePrice, false);
    setActivePairingRule(null);
    toast.success("Perfect match added! 🔥", { icon: "✨" });
  };

  const openCollectionModal = async (campaign: any) => {
    if (campaign.type === 'SMART_BUNDLE') return;

    let iconStr = "✨";
    if (campaign.collectionPosition === "BOTTOM") iconStr = "🍱";

    if (collectionCache[campaign.id]) {
      setViewAllModal({ isOpen: true, title: campaign.title, items: collectionCache[campaign.id], icon: iconStr, isLoading: false });
      return;
    }

    setViewAllModal({ isOpen: true, title: campaign.title, items: [], icon: iconStr, isLoading: true });

    const parsedBundle = JSON.parse(campaign.bundleItems || "[]");
    const allCachedItems = Object.values(itemsCache).flat();
    let resolvedItems: any[] = [];
    let missingIds: string[] = [];

    parsedBundle.forEach((b: any) => {
      const it = allCachedItems.find((i: any) => i.id === b.itemId);
      if (it) resolvedItems.push({ ...it, overridePrice: b.overridePrice, tag: b.tag });
      else missingIds.push(b.itemId);
    });

    if (missingIds.length > 0) {
      try {
        await Promise.all(missingIds.map(async (mId) => {
          const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080"}/api/menu/item/${mId}`);
          if (res.ok) {
            const fetchedIt = await res.json();
            const bundleData = parsedBundle.find((b: any) => b.itemId === fetchedIt.id);
            if (bundleData) resolvedItems.push({ ...fetchedIt, overridePrice: bundleData.overridePrice, tag: bundleData.tag });
          }
        }));
      } catch (e) { }
    }

    resolvedItems.sort((a: any, b: any) => (b.tag ? 1 : 0) - (a.tag ? 1 : 0));
    setCollectionCache(prev => ({ ...prev, [campaign.id]: resolvedItems }));
    setViewAllModal({ isOpen: true, title: campaign.title, items: resolvedItems, icon: iconStr, isLoading: false });
  };

  const { top1, topRemaining, text1, text2, textRemaining, bottomCols, bundleCols } = useMemo(() => {
    const collections = filteredUpsellCampaigns?.filter((c: any) => c.type === 'COLLECTION') || [];
    const tops = collections.filter((c: any) => { const t = JSON.parse(c.itemTags || "{}"); return c.collectionPosition === "TOP" || t['__collectionPosition'] === "TOP" || (!c.collectionPosition && !t['__collectionPosition']); });
    const texts = collections.filter((c: any) => { const t = JSON.parse(c.itemTags || "{}"); return c.collectionPosition === "TEXT" || t['__collectionPosition'] === "TEXT"; });
    const bottoms = collections.filter((c: any) => { const t = JSON.parse(c.itemTags || "{}"); return c.collectionPosition === "BOTTOM" || t['__collectionPosition'] === "BOTTOM"; });
    const bundles = filteredUpsellCampaigns?.filter((c: any) => c.type === 'SMART_BUNDLE') || [];

    return {
      top1: tops.slice(0, 3), topRemaining: tops.slice(3), text1: texts.slice(0, 1), text2: texts.slice(1, 3), textRemaining: texts.slice(3), bottomCols: bottoms, bundleCols: bundles
    };
  }, [filteredUpsellCampaigns]);

  const activeUpsellRule = filteredUpsellCampaigns?.find((c: any) => c.id === activeCategoryId);
  const isEntireMenuFlashDeal = isFlashDealLive() && marketing?.settings?.flashDealType === 'ENTIRE_MENU';
  const subtotalToPay = Math.max(0, cartSubtotal - flashDiscountAmount);

  const baseItemsToFilter = searchQuery ? globalSearchResults : activeCategoryItems;
  const filteredActiveItems = baseItemsToFilter.filter((item: any) => {
    if (!item || !item.isAvailable) return false;
    if (dietaryMode === "VEG" && !item.isVeg) return false;
    if (dietaryMode === "NON_VEG" && item.isVeg) return false;
    return true;
  });

  const allSpecials = [...(flashDealItems || []), ...(highlightedCampaigns || [])].filter((v: any, i: number, a: any[]) => a.findIndex((t: any) => (t.id === v.id)) === i);
  const filteredSpecials = allSpecials.filter((item: any) => {
    if (!item || !item.isAvailable) return false;
    if (dietaryMode === "VEG" && !item.isVeg) return false;
    if (dietaryMode === "NON_VEG" && item.isVeg) return false;
    return true;
  });

  const isSpentBased = marketing?.loyalty?.conditionType === 'SPENT' || marketing?.loyalty?.minSpent > 0;
  const safeGoal = isSpentBased ? (marketing?.loyalty?.minSpent || marketing?.loyalty?.targetSpent || 5000) : (marketing?.loyalty?.minVisits || marketing?.loyalty?.targetVisits || 5);
  const currentValue = isSpentBased ? (customerStats?.streakSpent || 0) : (customerStats?.streakVisits || 0);
  const isGoalMet = currentValue >= safeGoal && currentValue > 0;

  const handleDownloadBill = (order: any) => {
    const billWindow = window.open('', '_blank');
    if (!billWindow) { toast.error("Please allow popups to download your bill."); return; }
    billWindow.document.write(`<html><body style="font-family:sans-serif; text-align:center; padding:20px;"><h2>Receipt #${order.id.substring(order.id.length - 8)}</h2><h3>${hotelInfo?.name || "Restaurant"}</h3><p>Total: Rs.${order.totalAmount}</p><script>window.onload=()=>window.print();</script></body></html>`);
    billWindow.document.close();
  };

  return (
    <div className="flex flex-col flex-1 overflow-hidden w-full relative animate-fade-in z-10 bg-[#f4f6f8]">

      {/* Scroll to Top Button */}
      {showScrollTop && !showCategorySidebar && activeTab === "MENU" && (
        <button onClick={scrollToTop} className="fixed bottom-[130px] right-4 z-50 w-10 h-10 bg-slate-900/80 backdrop-blur text-white rounded-full flex items-center justify-center shadow-lg animate-fade-in-up hover:bg-slate-900 active:scale-95 transition-all border border-slate-700">
          <ArrowUp size={20} />
        </button>
      )}

      {/* SIDEBAR DEDICATED VIEW */}
      {showCategorySidebar && !searchQuery && (
        <div className="absolute inset-0 z-30 bg-[#f4f6f8] flex flex-col animate-fade-in">
          <div className="flex items-center gap-3 p-3 border-b border-slate-200 bg-white shadow-sm shrink-0">
            <button onClick={() => setShowCategorySidebar(false)} className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center active:scale-95 border border-slate-200"><ChevronLeft size={20} /></button>
            <h2 className="text-sm font-black text-slate-900 tracking-tight">Menu Categories</h2>
          </div>
          <div className="flex flex-1 overflow-hidden">
            <SidebarCategories categories={categories} activeCategoryId={activeCategoryId} setActiveCategoryId={setActiveCategoryId} />
            <div className="flex-1 overflow-y-auto p-2 bg-[#f4f6f8] custom-scrollbar pb-32" ref={scrollRef}>
              <h3 className="text-[13px] font-black mb-3 px-1 text-slate-900 mt-2">{activeCategoryId === "ALL" ? "All Items" : (activeCategoryData?.name || "Menu Items")}</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 w-full pb-6">
                {activeCategoryId === "ALL" ? (
                  Object.values(itemsCache).flat().filter(Boolean)
                    .filter((item: any) => dietaryMode === "ALL" ? true : (dietaryMode === "VEG" ? item.isVeg : !item.isVeg))
                    .slice(0, 50).map((item: any) => (
                      <SquareItemCard key={item.id} item={item} cart={cart} addToCart={addToCart} onInitialAdd={handleInitialAdd} removeFromCart={removeFromCart} currentPrice={getDisplayPrice(item, false)} originalPrice={getOriginalCrossedOutPrice(item, false)} themePrimary={themePrimary} isFlash={flashDealItems?.some((f: any) => f.id === item.id)} flashDiscount={marketing?.settings?.flashDealDiscount} />
                    ))
                ) : (
                  filteredActiveItems.map((item: any) => (
                    <SquareItemCard key={item.id} item={item} cart={cart} addToCart={addToCart} onInitialAdd={handleInitialAdd} removeFromCart={removeFromCart} currentPrice={getDisplayPrice(item, false)} originalPrice={getOriginalCrossedOutPrice(item, false)} themePrimary={themePrimary} isFlash={flashDealItems?.some((f: any) => f.id === item.id)} flashDiscount={marketing?.settings?.flashDealDiscount} />
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MAIN HOME FEED VIEW */}
      {!showCategorySidebar && (
        <div className="flex flex-col flex-1 overflow-hidden w-full relative">

          {/* 🚨 CRITICAL FIX: MenuHeader is now INSIDE the scrollable container! */}
          <div className="flex-1 overflow-y-auto custom-scrollbar pb-[120px] w-full bg-transparent transform-gpu scroll-smooth" onScroll={handleScroll} ref={scrollRef}>

            <MenuHeader
              hotelInfo={hotelInfo}
              tableNumber={tableNumber}
              marketing={marketing}

              isSearchOpen={isSearchOpen}
              setIsSearchOpen={setIsSearchOpen}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              isSearching={isSearching}

              activeTab={activeTab}
              setActiveTab={setActiveTab}

              dietaryMode={dietaryMode}
              setDietaryMode={setDietaryMode}

              setIsVipModalOpen={setIsVipModalOpen}
            />
            {activeTab === "MENU" ? (
              <>
                {!searchQuery && (
                  <div className="px-3 bg-white pt-3 pb-2 border-b border-slate-100 shadow-sm relative z-10 mt-1">
                    <div className="flex overflow-x-auto gap-3 pb-2 pt-1 snap-x custom-scrollbar items-start">
                      <button onClick={() => setShowCategorySidebar(true)} className="snap-start shrink-0 flex flex-col items-center gap-1.5 group">
                        <div className="w-14 h-14 rounded-full overflow-hidden border border-slate-200 bg-slate-50 flex items-center justify-center shadow-sm group-active:scale-95 transition-transform">
                          <Grid size={20} className="text-slate-500" />
                        </div>
                        <span className="text-[10px] font-black text-slate-800 leading-tight">See All</span>
                      </button>
                      {categories.map((c: any) => (
                        <button key={c.id} onClick={() => setActiveCategoryId(c.id)} className="snap-start shrink-0 flex flex-col items-center gap-1.5 group">
                          <div className={`w-14 h-14 rounded-full overflow-hidden border-2 ${activeCategoryId === c.id ? 'border-emerald-500 shadow-md p-0.5' : 'border-slate-200 bg-slate-50 shadow-sm'} group-active:scale-95 transition-transform`}>
                            {c.imageUrl ? <img src={c.imageUrl} className="w-full h-full object-cover rounded-full" /> : <div className="w-full h-full flex items-center justify-center text-slate-300 font-black text-lg rounded-full">{c.name.charAt(0)}</div>}
                          </div>
                          <span className={`text-[10px] text-center leading-tight truncate w-14 font-bold ${activeCategoryId === c.id ? 'text-emerald-700 font-black' : 'text-slate-700'}`}>{c.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* ACTIVE CATEGORY HORIZONTAL STRIP */}
                {!searchQuery && activeCategoryId && activeCategoryId !== "COMBOS" && itemsCache[activeCategoryId] && itemsCache[activeCategoryId].length > 0 && (
                  <div className="bg-white mb-2 pt-3 pb-4 shadow-sm border-b border-slate-100 animate-fade-in">
                    <div className="flex items-center justify-between px-3 md:px-4 mb-3">
                      <h2 className="text-[16px] font-black tracking-tight text-slate-900 drop-shadow-sm">{activeCategoryData?.name}</h2>
                    </div>
                    <div className="flex overflow-x-auto gap-3 px-3 md:px-4 pb-2 snap-x custom-scrollbar items-stretch">
                      {filteredActiveItems.map((item: any) => (
                        <div key={item.id} className="snap-start shrink-0 w-[130px] md:w-[140px]">
                          <SquareItemCard item={item} cart={cart} addToCart={addToCart} onInitialAdd={handleInitialAdd} removeFromCart={removeFromCart} currentPrice={getDisplayPrice(item, false)} originalPrice={getOriginalCrossedOutPrice(item, false)} themePrimary={themePrimary} isFlash={flashDealItems?.some((f: any) => f.id === item.id)} flashDiscount={marketing?.settings?.flashDealDiscount} />
                        </div>
                      ))}
                    </div>
                    <div className="px-4 mt-2">
                      <button onClick={() => setShowCategorySidebar(true)} className="w-full bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-100 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-sm">
                        Show More in {activeCategoryData?.name} <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                )}

                {!searchQuery && activeCategoryId === "COMBOS" && filteredComboDeals.length > 0 && (
                  <div className="bg-white mb-2 pt-3 pb-4 shadow-sm border-b border-slate-100 animate-fade-in">
                    <div className="flex items-center justify-between px-3 md:px-4 mb-3">
                      <h2 className="text-[16px] font-black tracking-tight text-slate-900 drop-shadow-sm">Bundle Deals</h2>
                    </div>
                    <div className="flex overflow-x-auto gap-3 px-3 md:px-4 pb-2 snap-x custom-scrollbar items-stretch">
                      {filteredComboDeals.map((item: any) => (
                        <div key={item.id} className="snap-start shrink-0 w-[240px]">
                          <ComboBundleCard item={item} itemsCache={itemsCache} allSpecials={allSpecials} cart={cart} addToCart={addToCart} onInitialAdd={handleInitialAdd} removeFromCart={removeFromCart} currentPrice={getDisplayPrice(item, true)} originalPrice={getOriginalCrossedOutPrice(item, true)} />
                        </div>
                      ))}
                    </div>
                    <div className="px-4 mt-2">
                      <button onClick={() => setShowCategorySidebar(true)} className="w-full bg-purple-50 hover:bg-purple-100 text-purple-600 border border-purple-100 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-sm">
                        Show More Combos <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                )}

                {!searchQuery && (
                  <div className="mt-2">
                    <TopCollection upsellCampaigns={top1} openCollectionModal={openCollectionModal} />
                    <TextCollection upsellCampaigns={text1} itemsCache={itemsCache} cart={cart} addToCart={addToCart} onInitialAdd={handleInitialAdd} removeFromCart={removeFromCart} getDisplayPrice={getDisplayPrice} getOriginalCrossedOutPrice={getOriginalCrossedOutPrice} themePrimary={themePrimary} openCollectionModal={openCollectionModal} />

                    <SpecialOffers
                      searchQuery={searchQuery} isEntireMenuFlashDeal={isEntireMenuFlashDeal} marketing={marketing} formatTime={formatTime}
                      filteredSpecials={filteredSpecials} topSpecials={filteredSpecials.slice(0, 4)} hasMoreSpecials={false}
                      flashDealItems={flashDealItems} cart={cart} addToCart={addToCart} onInitialAdd={handleInitialAdd} removeFromCart={removeFromCart}
                      getDisplayPrice={getDisplayPrice} getOriginalCrossedOutPrice={getOriginalCrossedOutPrice} themePrimary={themePrimary}
                      upsellCampaigns={filteredUpsellCampaigns} cartSubtotal={cartSubtotal} itemsCache={itemsCache}
                    />

                    <BundleCollection upsellCampaigns={bundleCols} itemsCache={itemsCache} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} />

                    <TextCollection upsellCampaigns={text2} itemsCache={itemsCache} cart={cart} addToCart={addToCart} onInitialAdd={handleInitialAdd} removeFromCart={removeFromCart} getDisplayPrice={getDisplayPrice} getOriginalCrossedOutPrice={getOriginalCrossedOutPrice} themePrimary={themePrimary} openCollectionModal={openCollectionModal} />
                    <TopCollection upsellCampaigns={topRemaining} openCollectionModal={openCollectionModal} />
                    <TextCollection upsellCampaigns={textRemaining} itemsCache={itemsCache} cart={cart} addToCart={addToCart} onInitialAdd={handleInitialAdd} removeFromCart={removeFromCart} getDisplayPrice={getDisplayPrice} getOriginalCrossedOutPrice={getOriginalCrossedOutPrice} themePrimary={themePrimary} openCollectionModal={openCollectionModal} />
                    <BottomCollection upsellCampaigns={bottomCols} openCollectionModal={openCollectionModal} />
                    <FooterBanner />
                  </div>
                )}

                {searchQuery && (
                  <div className="p-3">
                    {/* Search forces 3 chars */}
                    {searchQuery.trim().length < 3 ? (
                      <div className="w-full flex flex-col items-center justify-center py-16 animate-fade-in px-4 text-center">
                        <div className="relative mb-4">
                          <div className="absolute inset-0 bg-emerald-200 rounded-full blur-xl opacity-50 animate-pulse"></div>
                          <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center border border-white shadow-sm relative z-10"><Search size={20} className="text-emerald-500" /></div>
                        </div>
                        <h3 className="text-sm md:text-lg font-black text-slate-900 tracking-tight mb-1.5">Keep typing...</h3>
                        <p className="text-[9px] md:text-[10px] font-bold text-slate-500 max-w-[200px] leading-relaxed">Please enter at least <span className="text-emerald-600 font-black">3 characters</span> to search.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-2 sm:gap-3 w-full pb-6">
                        {filteredActiveItems.map((item: any) => <SquareItemCard key={item.id} item={item} cart={cart} addToCart={addToCart} onInitialAdd={handleInitialAdd} removeFromCart={removeFromCart} currentPrice={getDisplayPrice(item, false)} originalPrice={getOriginalCrossedOutPrice(item, false)} themePrimary={themePrimary} />)}
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              /* PROFILE TAB */
              <div className="p-3 lg:p-8 w-full animate-fade-in">
                <div className="max-w-2xl mx-auto w-full">
                  {customer && (
                    <div className="bg-gradient-to-r from-emerald-800 to-slate-900 p-4 md:p-5 rounded-2xl shadow-xl mb-6 flex justify-between items-center text-white border border-emerald-700/50 relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/20 rounded-full blur-2xl"></div>
                      <div className="flex items-center gap-3 relative z-10">
                        <div className="w-12 h-12 md:w-14 md:h-14 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center font-black text-xl border-2 border-white/20 shadow-inner">
                          {customer.name?.charAt(0).toUpperCase() || <User size={20} />}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[9px] text-emerald-300 font-black uppercase tracking-widest mb-0.5">Welcome Back</span>
                          <span className="text-lg md:text-xl font-black tracking-tight leading-none text-white">{customer.name}</span>
                          <span className="text-[10px] font-bold text-slate-300 mt-1">{customer.phone}</span>
                        </div>
                      </div>
                      <div className="bg-white/10 px-3 py-2 rounded-xl border border-white/10 flex flex-col items-center relative z-10">
                        <span className="text-[8px] font-black text-emerald-300 uppercase tracking-widest mb-0.5">Total Spent</span>
                        <span className="text-sm font-black">₹{customerStats?.spent || 0}</span>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-base font-black text-slate-900 flex items-center gap-1.5"><Receipt size={16} /> Past Orders</h2>
                    <button onClick={refreshOrders} className="text-[9px] font-black text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 uppercase tracking-widest shadow-sm active:scale-95"><RefreshCw size={10} className={`inline ${isFetchingMore ? "animate-spin" : ""}`} /> Refresh</button>
                  </div>

                  {pastOrders.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-10 bg-white rounded-2xl border border-dashed border-slate-200">
                      <Receipt size={32} className="text-slate-300 mb-2" />
                      <p className="text-xs text-slate-500 font-bold">You have no past orders yet.</p>
                    </div>
                  ) : (
                    pastOrders.map((order: any) => (
                      <div key={order.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 mb-3 hover:shadow-md transition-all">
                        <div className="flex justify-between items-center mb-3 border-b border-slate-50 pb-2.5">
                          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{new Date(order.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                          <span className={`text-[8px] font-black uppercase px-2 py-1 rounded border ${order.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-amber-50 text-amber-600 border-amber-100'}`}>{order.status}</span>
                        </div>

                        <div className="space-y-1.5 mb-4">
                          {order.items?.map((oi: any) => {
                            const isCombo = oi.menuItem?.promotionLabel === 'Combo Deal';
                            const price = oi.price || getDisplayPrice(oi.menuItem, isCombo);
                            return (
                              <div key={oi.id} className="flex justify-between text-[11px] text-slate-800 font-bold">
                                <div className="flex flex-col">
                                  <span><span className="text-emerald-600 mr-1.5">{oi.quantity}x</span> {oi.menuItem?.name}</span>
                                </div>
                                <span>₹{price * oi.quantity}</span>
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex justify-between items-end pt-3 border-t border-slate-50">
                          <div className="flex flex-col">
                            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Total Paid</span>
                            <span className="text-sm font-black text-slate-900">₹{order.totalAmount}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            {(order.paymentStatus === 'COMPLETED' || order.status === 'COMPLETED') && (
                              <button onClick={() => handleDownloadBill(order)} className="text-[9px] font-black bg-slate-50 border border-slate-200 text-slate-600 px-3 py-1.5 rounded-lg uppercase tracking-widest active:scale-95 transition-all shadow-sm flex items-center gap-1 hover:bg-slate-100">
                                <Receipt size={10} /> Bill
                              </button>
                            )}
                            <button onClick={() => {
                              if (order.items) {
                                order.items.forEach((oi: any) => {
                                  if (oi.menuItem?.isAvailable) {
                                    const isCombo = oi.menuItem?.promotionLabel === 'Combo Deal';
                                    for (let i = 0; i < oi.quantity; i++) addToCart(oi.menuItem, isCombo);
                                  }
                                });
                                toast.success("Items added to cart!");
                                setActiveTab("MENU");
                              }
                            }} className="text-[9px] font-black bg-emerald-600 text-white px-4 py-1.5 rounded-lg uppercase tracking-widest active:scale-95 transition-all shadow-[0_4px_10px_rgba(16,185,129,0.3)]">
                              Reorder
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <FloatingCart
        totalItems={totalItems}
        subtotalToPay={subtotalToPay}
        setCheckoutPhase={setCheckoutPhase}
        tableNumber={tableNumber}
        upsellCampaigns={upsellCampaigns}
        cartSubtotal={cartSubtotal}

        // 🚨 IMPORTANT
        cart={cart}
      /> <SmartPairingModal pairingCampaign={activePairingRule} itemsCache={itemsCache} onAdd={handleAcceptUpsell} onDismiss={() => setActivePairingRule(null)} />

      {/* VIP LOYALTY MODAL */}
      {isVipModalOpen && marketing?.loyalty?.isActive && (
        <div
          className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setIsVipModalOpen(false)}
        >

          {/* MODAL */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[340px] bg-white rounded-[2rem] overflow-hidden shadow-[0_20px_80px_rgba(0,0,0,0.35)] border border-amber-100 animate-slide-up"
          >

            {/* CLOSE */}
            <button
              type="button"
              onClick={() => setIsVipModalOpen(false)}
              className="absolute top-3 right-3 z-30 w-8 h-8 rounded-full bg-black/10 hover:bg-black/20 backdrop-blur flex items-center justify-center active:scale-95 transition-all"
            >
              <X size={16} className="text-white" />
            </button>

            {/* HEADER */}
            <div className="relative bg-gradient-to-br from-amber-400 via-orange-400 to-yellow-500 px-5 pt-6 pb-5 text-white overflow-hidden">

              <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-3xl"></div>

              <div className="relative z-10 flex flex-col items-center text-center">

                <div className="w-16 h-16 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center shadow-xl mb-3">
                  <Crown size={30} className="text-white" />
                </div>

                <span className="text-[9px] font-black uppercase tracking-[0.3em] text-amber-100 mb-1">
                  VIP CLUB
                </span>

                <h2 className="text-xl font-black tracking-tight">
                  {marketing?.loyalty?.programName || "Rewards Club"}
                </h2>

                <p className="text-[10px] text-amber-50 mt-2 font-bold max-w-[220px] leading-relaxed">
                  {marketing?.loyalty?.description ||
                    "Unlock exclusive rewards and premium dining benefits."}
                </p>
              </div>
            </div>

            {/* CONTENT */}
            <div className="p-4 max-h-[75vh] overflow-y-auto custom-scrollbar">

              {/* PROGRESS */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">

                <div className="flex items-center justify-between mb-2">
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">
                    Your Progress
                  </span>

                  <span className="text-[10px] font-black text-emerald-600">
                    {currentValue} / {safeGoal}
                  </span>
                </div>

                <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-700"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(0, (currentValue / safeGoal) * 100)
                      )}%`,
                    }}
                  />
                </div>

                <div className="mt-3 text-center">
                  {isGoalMet ? (
                    <div className="flex items-center justify-center gap-1 text-emerald-600 font-black text-[10px]">
                      <CheckCircle2 size={13} />
                      Reward Unlocked
                    </div>
                  ) : (
                    <span className="text-[9px] font-bold text-slate-500">
                      Complete your goal to unlock rewards
                    </span>
                  )}
                </div>
              </div>

              {/* REWARD RULES */}
              <div className="mt-4">

                <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 px-1">
                  Your Benefits
                </h3>

                <div className="space-y-2">

                  {/* DISCOUNT */}
                  {marketing?.loyalty?.rewardDiscount > 0 && (
                    <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-100 rounded-xl p-3">
                      <Gift size={16} className="text-emerald-500 shrink-0" />

                      <div>
                        <h4 className="text-[10px] font-black text-slate-900">
                          {marketing.loyalty.rewardDiscount}% OFF Reward
                        </h4>

                        <p className="text-[8px] font-bold text-slate-500 mt-0.5">
                          Get exclusive VIP discount after completing your target.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* FREE ITEM */}
                  {marketing?.loyalty?.rewardItemName && (
                    <div className="flex items-center gap-3 bg-amber-50 border border-amber-100 rounded-xl p-3">
                      <Sparkles
                        size={16}
                        className="text-amber-500 shrink-0"
                      />

                      <div>
                        <h4 className="text-[10px] font-black text-slate-900">
                          Free {marketing.loyalty.rewardItemName}
                        </h4>

                        <p className="text-[8px] font-bold text-slate-500 mt-0.5">
                          Unlock a complimentary reward item from the restaurant.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* CUSTOM REWARD */}
                  {marketing?.loyalty?.rewardDescription && (
                    <div className="flex items-center gap-3 bg-purple-50 border border-purple-100 rounded-xl p-3">
                      <Crown
                        size={16}
                        className="text-purple-500 shrink-0"
                      />

                      <div>
                        <h4 className="text-[10px] font-black text-slate-900">
                          Premium VIP Access
                        </h4>

                        <p className="text-[8px] font-bold text-slate-500 mt-0.5">
                          {marketing.loyalty.rewardDescription}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* CONDITION */}
              <div className="mt-4 bg-slate-900 rounded-2xl p-3 text-white">

                <div className="flex items-center justify-between">

                  <div>
                    <span className="text-[8px] uppercase tracking-widest text-slate-400 font-black">
                      Unlock Condition
                    </span>

                    <h4 className="text-[11px] font-black mt-1">
                      {isSpentBased
                        ? `Spend ₹${safeGoal}`
                        : `Visit ${safeGoal} Times`}
                    </h4>
                  </div>

                  <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                    <Crown size={18} className="text-amber-400" />
                  </div>
                </div>
              </div>

              {/* BUTTON */}
              <button
                type="button"
                onClick={() => setIsVipModalOpen(false)}
                className="w-full mt-4 bg-slate-900 hover:bg-black text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all"
              >
                Awesome
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 🚨 FIX: Collection Modal Grid Sizing Preserved */}
      {viewAllModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
          <div className="bg-white rounded-t-[2rem] sm:rounded-[2rem] shadow-2xl w-full max-w-3xl h-[85vh] sm:h-[80vh] overflow-hidden flex flex-col animate-slide-up relative">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-white shrink-0 sticky top-0 z-20 shadow-sm">
              <h2 className="font-black text-[15px] sm:text-base text-slate-900 flex items-center gap-1.5">
                {viewAllModal.icon} {viewAllModal.title}
              </h2>
              <button onClick={() => setViewAllModal({ isOpen: false, title: "", items: [] })} className="w-8 h-8 bg-slate-50 text-slate-500 rounded-full flex items-center justify-center font-black hover:bg-slate-100 border border-slate-200"><X size={16} /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 sm:p-4 custom-scrollbar bg-slate-50/50">
              {viewAllModal.isLoading ? (
                <div className="flex flex-col items-center justify-center h-full opacity-50">
                  <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3"></div>
                  <p className="text-xs font-black uppercase tracking-widest text-emerald-600">Curating Collection...</p>
                </div>
              ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-2 sm:gap-3 w-full pb-10">
                  {viewAllModal.items.map((item: any) => (
                    <SquareItemCard key={item.id} item={item} cart={cart} addToCart={addToCart} onInitialAdd={handleInitialAdd} removeFromCart={removeFromCart} currentPrice={getDisplayPrice(item, false)} originalPrice={getOriginalCrossedOutPrice(item, false)} themePrimary={themePrimary} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-100 pb-safe z-50 w-full shadow-[0_-5px_20px_rgba(0,0,0,0.03)]">
        <div className="flex justify-around px-2 py-1 max-w-md mx-auto">
          <button onClick={() => { setActiveTab("MENU"); setShowCategorySidebar(false); scrollToTop(); }} className={`flex flex-col items-center gap-0.5 p-1 w-1/2 rounded-lg transition-all ${activeTab === "MENU" ? "text-emerald-600" : "text-slate-400 hover:bg-slate-50"}`}>
            <span className={`text-lg transition-transform ${activeTab === "MENU" && "scale-110 -translate-y-0.5"}`}>🍽️</span><span className="text-[8px] font-black uppercase tracking-widest">Menu</span>
          </button>
          <button onClick={() => setActiveTab("PAST_ORDERS")} className={`flex flex-col items-center gap-0.5 p-1 w-1/2 rounded-lg transition-all ${activeTab === "PAST_ORDERS" ? "text-emerald-600" : "text-slate-400 hover:bg-slate-50"}`}>
            <span className={`text-lg transition-transform ${activeTab === "PAST_ORDERS" && "scale-110 -translate-y-0.5"}`}>🧾</span><span className="text-[8px] font-black uppercase tracking-widest">Profile</span>
          </button>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{
        __html: `
        .custom-scrollbar::-webkit-scrollbar { display: none; } 
        .pb-safe { padding-bottom: env(safe-area-inset-bottom, 16px); }
        .animate-fade-in { animation: fadeIn 0.3s ease-in-out forwards; }
        .animate-slide-up { animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
      `}} />
    </div>
  );
}