"use client";
import React, { useState } from "react";
import { Search, ShoppingCart, User, X, Sparkles, Clock, ChevronDown, ChevronUp, Flame, ChevronRight, Megaphone, Zap, Gift, Star, Crown, Timer, Receipt, Plus, ArrowRight, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";

const VegMark = () => <div className="w-3 h-3 border-[1.5px] border-emerald-500 flex items-center justify-center p-[1px] rounded-[3px] bg-white shadow-sm shrink-0"><div className="w-full h-full bg-emerald-500 rounded-[1px]"></div></div>;
const NonVegMark = () => <div className="w-3 h-3 border-[1.5px] border-rose-500 flex items-center justify-center p-[1px] rounded-[3px] bg-white shadow-sm shrink-0"><div className="w-full h-full bg-rose-500 rounded-[1px]"></div></div>;

export default function MenuScreen({
  hotelInfo, marketing, tableNumber, activeTab, setActiveTab, isSearchOpen, setIsSearchOpen, searchQuery, setSearchQuery, dietaryMode, setDietaryMode, 
  isVipModalOpen, setIsVipModalOpen, isFlashDealLive, formatTime, comboDeals, highlightedCampaigns, flashDealItems, categories, activeCategoryId, setActiveCategoryId, activeCategoryData, 
  activeCategoryItems, visibleCount, setVisibleCount, expandedCategories, toggleCategoryExpand, cart, setCart, cartArray, totalItems, cartSubtotal, flashDiscountAmount,
  addToCart, removeFromCart, setCheckoutPhase, customerStats, pastOrders, getDisplayPrice, getOriginalCrossedOutPrice, themePrimary, themeBg, itemsCache,
  customer, hasMoreOrders, loadMoreOrders, isFetchingMore, appliedCoupon, setAppliedCoupon,
  globalSearchResults, isSearching
}: any) {

  const [isSpecialsModalOpen, setIsSpecialsModalOpen] = useState(false);

  const allSpecials = [...(flashDealItems || []), ...(highlightedCampaigns || [])].filter((v, i, a) => a.findIndex(t => (t.id === v.id)) === i);
  const topSpecials = allSpecials.slice(0, 6); 
  const hasMoreSpecials = allSpecials.length > 6;

  const isEntireMenuFlashDeal = isFlashDealLive() && marketing?.settings?.flashDealType === 'ENTIRE_MENU';
  const subtotalToPay = Math.max(0, cartSubtotal - flashDiscountAmount);

  const isSpentBased = marketing?.loyalty?.conditionType === 'SPENT' || marketing?.loyalty?.minSpent > 0;
  const safeGoal = isSpentBased ? (marketing?.loyalty?.minSpent || marketing?.loyalty?.targetSpent || 5000) : (marketing?.loyalty?.minVisits || marketing?.loyalty?.targetVisits || 5);
  
  const currentValue = isSpentBased ? (customerStats?.streakSpent || 0) : (customerStats?.streakVisits || 0);

  const isGoalMet = currentValue >= safeGoal && currentValue > 0;
  const progressPercent = Math.min(100, Math.max(0, (currentValue / safeGoal) * 100));

  const baseItemsToFilter = searchQuery ? globalSearchResults : activeCategoryItems;
  const filteredActiveItems = baseItemsToFilter.filter((item: any) => {
    if (!item || !item.isAvailable) return false;
    if (dietaryMode === "VEG" && !item.isVeg) return false;
    if (dietaryMode === "NON_VEG" && item.isVeg) return false;
    return true;
  });

  return (
    <div className="flex flex-col flex-1 overflow-hidden w-full relative animate-fade-in z-10 bg-slate-50">
      
      {marketing?.settings?.bannerActive && (
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-2 px-4 flex items-center justify-center gap-2 overflow-hidden shrink-0 shadow-sm z-30 relative">
           <Megaphone size={14} className="shrink-0 text-white animate-pulse"/>
           <div className="text-[10px] font-black uppercase tracking-widest whitespace-nowrap animate-marquee shadow-sm">{marketing.settings.bannerText}</div>
        </div>
      )}

      <div className="bg-white/80 backdrop-blur-xl px-4 md:px-6 py-3 flex justify-between items-center z-20 border-b border-slate-200 shadow-sm shrink-0 w-full relative">
        <div className="flex flex-col">
          <h1 className="text-base md:text-xl font-black tracking-tight text-slate-900 leading-none truncate max-w-[200px] md:max-w-md">{hotelInfo?.name || "Menu"}</h1>
          <div className="flex items-center gap-1.5 mt-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]"></span>
            <p className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-500">Table {tableNumber || "Scan QR"}</p>
          </div>
        </div>
        <div className="flex gap-2 md:gap-4 items-center">
          <button onClick={() => setIsSearchOpen(!isSearchOpen)} className="w-9 h-9 md:w-11 md:h-11 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition-all"><Search size={16} /></button>
          <button onClick={() => setActiveTab(activeTab === "PAST_ORDERS" ? "MENU" : "PAST_ORDERS")} className="w-9 h-9 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 active:scale-95 transition-all lg:hidden"><User size={16} /></button>
        </div>
      </div>

      {isSearchOpen && (
        <div className="px-4 py-3 bg-white/90 backdrop-blur-md border-b border-slate-200 shrink-0 z-10 animate-slide-down w-full flex justify-center shadow-md relative">
          <input type="text" placeholder={`Search entire menu...`} autoFocus value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full max-w-[1600px] bg-slate-100 border border-slate-200 rounded-xl py-3 px-5 text-xs font-bold focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all shadow-inner pr-10" />
          
          {/* Animated Spinner for searching state */}
          {isSearching && (
            <div className="absolute right-8 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
          )}
        </div>
      )}

      <div className="flex flex-1 overflow-hidden w-full max-w-[1600px] mx-auto relative bg-[#fafafa] lg:shadow-2xl lg:border-x border-slate-200">
        
        {activeTab === "MENU" ? (
          <div className="flex flex-col flex-1 overflow-hidden w-full relative">
            
            <div className="flex items-center justify-between px-3 md:px-5 py-2.5 bg-white/80 backdrop-blur-md border-b border-slate-200 shrink-0 shadow-sm z-20">
              <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 shadow-inner">
                <button onClick={() => setDietaryMode("ALL")} className={`px-4 py-1.5 rounded-md text-[9px] font-black transition-all ${dietaryMode === "ALL" ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500'}`}>ALL</button>
                <button onClick={() => setDietaryMode("VEG")} className={`px-4 py-1.5 rounded-md text-[9px] font-black transition-all ${dietaryMode === "VEG" ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500'}`}>VEG</button>
                <button onClick={() => setDietaryMode("NON_VEG")} className={`px-4 py-1.5 rounded-md text-[9px] font-black transition-all ${dietaryMode === "NON_VEG" ? 'bg-rose-50 text-rose-700' : 'text-slate-500'}`}>NON-VEG</button>
              </div>
              {marketing?.loyalty?.isActive && (
                <button onClick={() => setIsVipModalOpen(true)} className="flex items-center gap-1.5 bg-gradient-to-r from-amber-100 to-orange-100 text-amber-900 hover:from-amber-200 hover:to-orange-200 text-[9px] font-black uppercase tracking-widest px-4 py-2 rounded-xl border border-amber-300 shadow-sm active:scale-95 transition-all">
                  <Sparkles size={12} className="text-orange-500"/> <span className="hidden md:inline">VIP Rewards</span>
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar pb-32 lg:pb-8 w-full bg-[#fafafa]">
              
              {isEntireMenuFlashDeal && !searchQuery && (
                <div className="relative mx-3 mt-3 mb-2 rounded-[1.25rem] overflow-hidden group border border-orange-300 shadow-sm">
                  <div className="absolute inset-0 bg-gradient-to-r from-orange-400 to-rose-500 bg-[length:200%_auto] animate-gradient opacity-10"></div>
                  <div className="relative flex items-center justify-between px-5 py-4 bg-orange-50/90 backdrop-blur-sm">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center shrink-0 border border-orange-200">
                        <Zap size={20} className="fill-orange-500 text-orange-500 animate-pulse"/>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-black text-orange-600 uppercase tracking-widest leading-none mb-1">Global Flash Deal</span>
                        <span className="text-sm md:text-base font-black text-slate-900 tracking-tight leading-none">{marketing.settings.flashDealDiscount}% OFF ENTIRE MENU</span>
                        <span className="text-[9px] font-bold text-slate-500 mt-1 uppercase tracking-widest">Discount applied instantly at checkout</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Ends At</span>
                      <span className="text-[11px] font-black text-rose-600 bg-white px-3 py-1.5 rounded-lg shadow-sm border border-rose-100 flex items-center gap-1.5"><Timer size={12}/> {formatTime(marketing.settings.flashDealEndTime)}</span>
                    </div>
                  </div>
                </div>
              )}

              {!searchQuery && allSpecials.length > 0 && (
                <div className="py-4 bg-white border-b border-slate-100 mb-3 shadow-sm">
                  <div className="flex justify-between items-center px-4 mb-3">
                    <h2 className="text-[11px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                      <Flame size={14} className="text-orange-500"/> Featured Specials
                    </h2>
                  </div>
                  
                  <div className="flex overflow-x-auto gap-3 px-4 pb-3 snap-x custom-scrollbar items-stretch">
                    {topSpecials.map((item: any) => {
                      const isFlash = flashDealItems?.some((f: any) => f.id === item.id);
                      return (
                        <div key={item.id} className="snap-start shrink-0 w-[140px] md:w-[160px] bg-white rounded-2xl border border-slate-200 shadow-[0_2px_10px_rgba(0,0,0,0.04)] overflow-hidden flex flex-col relative active:scale-[0.98] hover:shadow-lg transition-all">
                          
                          {isFlash && marketing?.settings?.flashDealDiscount ? (
                            <div className="absolute top-0 right-0 bg-gradient-to-l from-orange-500 to-rose-500 text-white text-[7px] md:text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-bl-lg z-20 shadow-md animate-pulse flex items-center gap-1">
                              <Zap size={10} className="fill-white"/> {marketing.settings.flashDealDiscount}% OFF
                            </div>
                          ) : item.promotionLabel ? (
                            <div className="absolute top-0 right-0 bg-gradient-to-l from-blue-500 to-indigo-600 text-white text-[7px] font-black uppercase tracking-widest px-2.5 py-1 rounded-bl-lg z-20 shadow-md">{item.promotionLabel}</div>
                          ) : item.isHero && (
                            <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-400 to-orange-500 text-white text-[7px] font-black uppercase tracking-widest px-2.5 py-1 rounded-bl-lg z-20 shadow-md flex items-center gap-1"><Star size={8} className="fill-white"/> Hero</div>
                          )}

                          <div className="h-[90px] md:h-[110px] w-full bg-slate-50 relative">
                            {item.imageUrl ? <img src={item.imageUrl} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center opacity-10">🍽️</div>}
                            <div className="absolute top-1.5 left-1.5 z-10 bg-white/80 p-0.5 rounded shadow-sm backdrop-blur-sm">{item.isVeg ? <VegMark /> : <NonVegMark />}</div>
                          </div>
                          
                          <div className="p-2.5 flex flex-col flex-1 justify-between bg-slate-50/50">
                            <h3 className="text-[11px] md:text-[13px] font-black leading-tight text-slate-800 line-clamp-2 mb-2">{item.name}</h3>
                            <div className="flex flex-col gap-1.5 mt-auto border-t border-slate-200/50 pt-1.5">
                              <div className="flex items-end gap-1.5">
                                <span className={`font-black text-[14px] md:text-[16px] leading-none ${isFlash ? 'text-rose-600' : 'text-slate-900'}`}>₹{getDisplayPrice(item, false)}</span>
                                {getOriginalCrossedOutPrice(item, false) && <span className="text-[9px] text-rose-400 line-through font-black leading-none mb-[1px]">₹{getOriginalCrossedOutPrice(item, false)}</span>}
                              </div>
                              <div className="w-full"><CartControls item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} themePrimary={themePrimary} isComboContext={false} compact /></div>
                            </div>
                          </div>
                        </div>
                      )
                    })}

                    {hasMoreSpecials && (
                      <button onClick={() => setIsSpecialsModalOpen(true)} className="snap-start shrink-0 w-[110px] md:w-[130px] bg-slate-50 rounded-[1.25rem] border-2 border-dashed border-slate-200 hover:bg-slate-100 flex flex-col items-center justify-center gap-2 active:scale-95 transition-all shadow-sm">
                        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm border border-slate-200 text-emerald-600"><ArrowRight size={18}/></div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 text-center">View All<br/>Specials</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="flex bg-[#fafafa] min-h-[500px]">
                
                {!searchQuery && (
                  <div className="w-[75px] lg:w-[240px] bg-white border-r border-slate-200 overflow-y-auto shrink-0 custom-scrollbar sticky top-0 shadow-[2px_0_10px_rgba(0,0,0,0.02)] z-10">
                    
                    {comboDeals.length > 0 && (
                      <button onClick={() => setActiveCategoryId("COMBOS")} className={`w-full p-2.5 lg:p-4 flex lg:flex-row flex-col items-center lg:justify-start justify-center gap-1.5 lg:gap-3 border-b border-purple-100 transition-colors relative group ${activeCategoryId === "COMBOS" ? 'bg-gradient-to-b from-purple-50 to-white' : 'hover:bg-purple-50/30'}`}>
                        {activeCategoryId === "COMBOS" && <div className={`absolute left-0 top-0 bottom-0 w-1.5 bg-purple-500 rounded-r-lg shadow-[2px_0_10px_rgba(168,85,247,0.4)]`}></div>}
                        <div className={`w-10 h-10 rounded-[0.8rem] flex items-center justify-center text-sm shrink-0 shadow-sm border transition-all ${activeCategoryId === "COMBOS" ? 'bg-purple-600 border-purple-500 font-black scale-110 text-white' : 'bg-purple-50 border-purple-100 text-purple-600 font-bold'}`}>
                          <Crown size={16}/>
                        </div>
                        <span className={`lg:hidden text-[8px] text-center leading-tight mt-1 ${activeCategoryId === "COMBOS" ? 'font-black text-purple-950' : 'font-bold text-purple-700'}`}>Combos</span>
                        <span className={`hidden lg:block text-left text-xs font-black flex-1 ${activeCategoryId === "COMBOS" ? 'text-purple-950' : 'text-purple-700'}`}>Combo Deals</span>
                      </button>
                    )}

                    {categories.map((c: any) => (
                      <button key={c.id} onClick={() => setActiveCategoryId(c.id)} className={`w-full p-2.5 lg:p-4 flex lg:flex-row flex-col items-center lg:justify-start justify-center gap-1.5 lg:gap-3 border-b border-slate-100 transition-colors relative ${activeCategoryId === c.id ? 'bg-slate-50' : 'hover:bg-slate-50/50'}`}>
                        {activeCategoryId === c.id && <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${themeBg} rounded-r-lg`}></div>}
                        <div className={`w-10 h-10 rounded-[0.8rem] flex items-center justify-center text-xs shrink-0 shadow-sm border transition-all ${activeCategoryId === c.id ? 'bg-white border-slate-300 font-black scale-110' : 'bg-slate-50 border-transparent text-slate-400 font-bold'}`}>
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                        <span className={`lg:hidden text-[8px] text-center leading-tight mt-1 ${activeCategoryId === c.id ? 'font-black text-slate-900' : 'font-bold text-slate-500'}`}>{c.name}</span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex-1 p-2 sm:p-4 w-full overflow-hidden">
                  
                  {activeCategoryId === 'COMBOS' && !searchQuery ? (
                    <div className="w-full animate-fade-in space-y-4 px-1 max-w-xl mx-auto">
                       <h3 className="text-lg font-black tracking-tight flex items-center gap-2 text-purple-950 mb-4 px-1"><Crown size={20} className="text-purple-500"/> Bundle & Save</h3>
                       {comboDeals.length === 0 && <p className="text-[10px] text-slate-400 font-bold">No combos available right now.</p>}
                       {comboDeals.map((item: any) => (
                          <ComboBundleCard key={item.id} item={item} itemsCache={itemsCache} allSpecials={allSpecials} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} currentPrice={getDisplayPrice(item, true)} originalPrice={getOriginalCrossedOutPrice(item, true)} />
                       ))}
                    </div>
                  ) : searchQuery ? (
                    // 🚨 PREMIUM SEARCH UX: Explicit UI if they haven't typed 3 letters yet!
                    searchQuery.trim().length < 3 ? (
                      <div className="w-full flex flex-col items-center justify-center py-20 animate-fade-in px-4 text-center">
                        <div className="relative mb-5">
                           <div className="absolute inset-0 bg-amber-200 rounded-full blur-xl opacity-50 animate-pulse"></div>
                           <div className="w-16 h-16 bg-gradient-to-br from-amber-50 to-orange-50 rounded-full flex items-center justify-center border border-amber-200 shadow-sm relative z-10">
                              <Search size={28} className="text-amber-500" />
                           </div>
                        </div>
                        <h3 className="text-xl font-black text-slate-900 tracking-tight mb-2">Keep typing...</h3>
                        <p className="text-xs font-bold text-slate-500 max-w-[250px] leading-relaxed">Please enter at least <span className="text-amber-600 font-black">3 characters</span> to search the entire menu.</p>
                      </div>
                    ) : (
                      <div className="space-y-4 w-full animate-fade-in">
                        <div className="flex items-center justify-between px-1 mb-4">
                           <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Global Search Results</h3>
                           {isSearching && <span className="text-[9px] font-black text-amber-500 bg-amber-50 px-2 py-1 rounded-md animate-pulse shadow-sm">Searching...</span>}
                        </div>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                          {/* 🚨 PREMIUM EMPTY STATE: If >3 chars typed but nothing found */}
                          {filteredActiveItems.length === 0 && !isSearching ? (
                            <div className="col-span-full py-12 flex flex-col items-center text-center bg-white rounded-[1.5rem] border border-dashed border-slate-200 shadow-sm mx-1">
                               <p className="text-sm font-black text-slate-800">No items found for "{searchQuery}"</p>
                               <p className="text-xs font-bold text-slate-400 mt-2">Try searching for something else.</p>
                            </div>
                          ) : (
                            filteredActiveItems.map((item: any) => <SquareItemCard key={item.id} item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} currentPrice={getDisplayPrice(item, false)} originalPrice={getOriginalCrossedOutPrice(item, false)} themePrimary={themePrimary} isFlash={flashDealItems?.some((f:any)=>f.id===item.id)} flashDiscount={marketing?.settings?.flashDealDiscount}/>)
                          )}
                        </div>
                      </div>
                    )
                  ) : (
                    <div className="w-full animate-fade-in">
                      <h3 className="text-base md:text-xl font-black mb-4 px-1 tracking-tight text-slate-900">{activeCategoryData?.name}</h3>
                      {(() => {
                        const isExpanded = expandedCategories[activeCategoryId || ""];
                        const visibleItems = isExpanded ? filteredActiveItems : filteredActiveItems.slice(0, visibleCount);
                        const hiddenCount = filteredActiveItems.length - visibleCount;

                        return (
                          <>
                            {visibleItems.length === 0 && <p className="text-[10px] text-slate-400 font-bold mt-4 px-2">No items available.</p>}
                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 w-full">
                              {visibleItems.map((item: any) => (
                                <SquareItemCard key={item.id} item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} currentPrice={getDisplayPrice(item, false)} originalPrice={getOriginalCrossedOutPrice(item, false)} themePrimary={themePrimary} isFlash={flashDealItems?.some((f:any)=>f.id===item.id)} flashDiscount={marketing?.settings?.flashDealDiscount}/>
                              ))}
                            </div>
                            
                            {!isExpanded && hiddenCount > 0 && (
                              <button onClick={() => setVisibleCount((prev: number) => prev + 12)} className="w-full md:max-w-xs mx-auto mt-6 py-3 bg-white border border-slate-200 text-slate-600 font-black text-[10px] uppercase tracking-widest rounded-xl flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-sm hover:shadow-md">
                                <ChevronDown size={14}/> Show {hiddenCount} More
                              </button>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 lg:p-8 bg-[#fafafa] custom-scrollbar pb-[100px] w-full animate-fade-in">
            <div className="max-w-2xl mx-auto w-full">
              
              {customer && (
                <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-5 rounded-[1.5rem] shadow-[0_15px_30px_rgba(0,0,0,0.15)] mb-8 flex justify-between items-center text-white border border-slate-700 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl group-hover:bg-emerald-500/20 transition-all"></div>
                  <div className="flex items-center gap-4 relative z-10">
                    <div className="w-14 h-14 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center font-black text-2xl border-2 border-white/20 shadow-inner">
                      {customer.name?.charAt(0).toUpperCase() || <User size={24}/>}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] text-emerald-400 font-black uppercase tracking-widest mb-0.5">Welcome Back</span>
                      <span className="text-xl font-black tracking-tight leading-none text-white">{customer.name}</span>
                      <span className="text-[11px] font-bold text-slate-400 mt-1">{customer.phone}</span>
                    </div>
                  </div>
                  <div className="bg-white/10 px-3 py-1.5 rounded-lg border border-white/10 flex flex-col items-center relative z-10">
                      <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest">Total Spent</span>
                      <span className="text-sm font-black">₹{customerStats?.spent || 0}</span>
                  </div>
                </div>
              )}

              <h2 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2"><Receipt size={20}/> Past Orders</h2>
              
              {pastOrders.length === 0 ? (
                <p className="text-sm text-slate-400 font-bold text-center py-10 border border-dashed border-slate-200 rounded-2xl bg-white">You have no past orders.</p>
              ) : (
                pastOrders.map((order: any) => (
                  <div key={order.id} className="bg-white p-5 rounded-[1.5rem] shadow-[0_2px_10px_rgba(0,0,0,0.02)] border border-slate-200 mb-4 hover:shadow-md transition-all">
                    <div className="flex justify-between items-center mb-4 border-b border-slate-50 pb-3">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{new Date(order.createdAt).toLocaleDateString('en-IN', {month:'short', day:'numeric', hour:'2-digit', minute:'2-digit'})}</span>
                      <span className="text-[9px] font-black uppercase bg-slate-100 px-2.5 py-1 rounded-md text-slate-600">{order.status}</span>
                    </div>
                    <div className="space-y-2 mb-5">
                      {order.items?.map((oi: any) => (
                        <div key={oi.id} className="flex justify-between text-xs text-slate-800 font-bold">
                          <span><span className="text-emerald-600 mr-2">{oi.quantity}x</span> {oi.menuItem?.name}</span>
                          <span>₹{(oi.menuItem?.price || 0) * oi.quantity}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                      <div className="flex flex-col">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Total Paid</span>
                        <span className="text-base font-black text-slate-900">₹{order.totalAmount}</span>
                      </div>
                      <button onClick={() => {
                        if (typeof setCart === 'function') {
                          const newCart = {...cart};
                          if (order.items) {
                            order.items.forEach((oi: any) => { 
                              if(oi.menuItem?.isAvailable) {
                                newCart[oi.menuItem.id] = { 
                                  item: oi.menuItem, 
                                  pricePaid: getDisplayPrice(oi.menuItem, false), 
                                  quantity: (newCart[oi.menuItem.id]?.quantity || 0) + oi.quantity 
                                }; 
                              }
                            });
                          }
                          setCart(newCart); 
                        } else {
                           if (order.items) {
                             order.items.forEach((oi: any) => {
                               if(oi.menuItem?.isAvailable) {
                                  for(let i=0; i<oi.quantity; i++) addToCart(oi.menuItem, false);
                               }
                             });
                           }
                        }
                        setActiveTab("MENU");
                        toast.success("Items added to cart!");
                      }} className="text-[9px] font-black bg-slate-900 text-white px-5 py-2.5 rounded-xl uppercase tracking-widest active:scale-95 transition-all shadow-md">
                        Reorder
                      </button>
                    </div>
                  </div>
                ))
              )}

              {hasMoreOrders && (
                <button
                  onClick={loadMoreOrders}
                  disabled={isFetchingMore}
                  className="w-full mt-2 py-4 bg-white border border-slate-200 text-slate-600 font-black text-[11px] uppercase tracking-widest rounded-[1.25rem] flex items-center justify-center gap-2 hover:bg-slate-50 active:scale-95 transition-all shadow-sm"
                >
                  {isFetchingMore ? "Loading..." : "Show More Orders ⬇"}
                </button>
              )}
            </div>
          </div>
        )}

        <div className="hidden lg:flex w-[400px] shrink-0 bg-white border-l border-slate-200 flex-col h-full relative z-20 shadow-[-10px_0_30px_rgba(0,0,0,0.02)]">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50">
            <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2"><ShoppingCart size={24}/> Your Table</h2>
            {tableNumber ? <p className="text-xs font-bold text-emerald-600 mt-1.5 uppercase tracking-widest">Table {tableNumber}</p> : <p className="text-xs font-bold text-rose-500 mt-1.5 uppercase tracking-widest">Please Scan QR</p>}
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
            {totalItems === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                <ShoppingCart size={56} className="mb-4 text-slate-400" />
                <p className="text-sm font-black text-slate-500">Your cart is empty</p>
              </div>
            ) : (
              cartArray.map((c: any) => (
                <div key={c.isComboContext ? `${c.item.id}_combo` : c.item.id} className="flex justify-between items-center bg-slate-50 p-3 rounded-2xl border border-slate-100">
                  <div className="flex-1 pr-3 pl-1">
                    <p className="text-sm font-black text-slate-800 leading-tight mb-1 line-clamp-1">
                       {c.item.name}
                       {c.isComboContext && <span className="ml-1 text-[8px] bg-purple-100 text-purple-700 px-1 py-0.5 rounded uppercase tracking-widest">Combo</span>}
                    </p>
                    <p className="text-xs font-bold text-slate-500">₹{c.pricePaid}</p>
                  </div>
                  <div className="w-[90px] shrink-0">
                    <CartControls item={c.item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} themePrimary={themePrimary} isComboContext={c.isComboContext} />
                  </div>
                </div>
              ))
            )}
          </div>

          {totalItems > 0 && (
            <div className="p-6 bg-white border-t border-slate-200 shadow-[0_-10px_30px_rgba(0,0,0,0.03)]">
              <div className="space-y-2 mb-5 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <div className="flex justify-between text-base font-black text-slate-900">
                  <span>Subtotal</span><span>₹{cartSubtotal}</span>
                </div>
                <p className="text-[10px] font-bold text-slate-400 text-right">Taxes applied at checkout</p>
              </div>
              <button onClick={() => {
                if (!tableNumber) return alert("Please scan QR on table to order.");
                setCheckoutPhase("PAYMENT");
              }} className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-black py-4.5 rounded-2xl shadow-[0_8px_20px_rgba(16,185,129,0.3)] active:scale-95 transition-all text-xs uppercase tracking-widest flex justify-center items-center gap-2">
                Checkout ➔
              </button>
            </div>
          )}
        </div>
      </div>

      {totalItems > 0 && activeTab === "MENU" && (
        <div className="lg:hidden fixed bottom-[70px] left-3 right-3 z-40 animate-slide-up">
          <div className="flex justify-between items-center bg-[#0f172a] text-white p-2 pl-4 rounded-[1.5rem] shadow-[0_10px_40px_rgba(0,0,0,0.3)] backdrop-blur-xl border border-white/10">
            <div className="flex flex-col">
              <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400">{totalItems} Item{totalItems > 1 ? 's' : ''}</span>
              <span className="text-sm font-black tracking-tight mt-0.5">₹{subtotalToPay} <span className="text-[8px] font-normal opacity-60 ml-0.5">+Taxes</span></span>
            </div>
            <button onClick={() => {
              if (!tableNumber) return alert("Please scan QR on table to order.");
              setCheckoutPhase("PAYMENT");
            }} className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white px-5 py-3 rounded-2xl font-black text-[10px] active:scale-95 transition-all tracking-widest uppercase flex items-center gap-1 shadow-lg shadow-emerald-500/30">
              Checkout <ChevronRight size={14}/>
            </button>
          </div>
        </div>
      )}

      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-slate-200 pb-safe pt-1.5 z-50 w-full shadow-[0_-10px_30px_rgba(0,0,0,0.05)]">
        <div className="flex justify-around px-2 pb-1 max-w-md mx-auto">
          <button onClick={() => setActiveTab("MENU")} className={`flex flex-col items-center gap-1 p-2 w-1/2 rounded-2xl transition-all ${activeTab === "MENU" ? themePrimary : "text-slate-400 hover:bg-slate-50"}`}>
            <span className={`text-2xl transition-transform ${activeTab === "MENU" && "scale-110 -translate-y-1"}`}>🍽️</span><span className="text-[9px] font-black uppercase tracking-widest">Menu</span>
          </button>
          <button onClick={() => setActiveTab("PAST_ORDERS")} className={`flex flex-col items-center gap-1 p-2 w-1/2 rounded-2xl transition-all ${activeTab === "PAST_ORDERS" ? "text-slate-900" : "text-slate-400 hover:bg-slate-50"}`}>
            <span className={`text-2xl transition-transform ${activeTab === "PAST_ORDERS" && "scale-110 -translate-y-1"}`}>🧾</span><span className="text-[9px] font-black uppercase tracking-widest">Orders</span>
          </button>
        </div>
      </div>

      {isVipModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-sm overflow-hidden flex flex-col animate-slide-up relative border border-slate-100">
            <div className="p-6 border-b border-slate-100 flex justify-between items-start bg-slate-50 relative overflow-hidden">
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-amber-400/20 blur-3xl rounded-full"></div>
              <div className="relative z-10">
                <h2 className="font-black text-2xl text-slate-900 flex items-center gap-2"><Crown size={24} className="text-amber-500"/> VIP Club</h2>
                <p className="text-[10px] font-black text-slate-400 mt-1 uppercase tracking-widest">Your Premium Rewards</p>
              </div>
              <button onClick={() => setIsVipModalOpen(false)} className="w-8 h-8 bg-white border border-slate-200 text-slate-400 rounded-full flex items-center justify-center font-black hover:bg-slate-100 hover:text-slate-800 shrink-0 shadow-sm relative z-10 active:scale-95 transition-all"><X size={16}/></button>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex justify-between items-center bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                 <div className="flex flex-col">
                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">All-Time Visits</span>
                    <span className="text-3xl font-black text-slate-900 leading-none">{customerStats?.visits || 0}</span>
                 </div>
                 <div className="w-px h-10 bg-slate-200"></div>
                 <div className="flex flex-col text-right">
                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">All-Time Spent</span>
                    <span className="text-3xl font-black text-slate-900 leading-none">₹{customerStats?.spent || 0}</span>
                 </div>
              </div>

              {marketing?.loyalty?.isActive ? (
                 <div className={`border ${isGoalMet ? 'bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-300' : 'bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200'} p-5 rounded-2xl relative overflow-hidden shadow-inner`}>
                    <h3 className={`text-sm font-black mb-2 flex items-center gap-1.5 ${isGoalMet ? 'text-emerald-900' : 'text-amber-900'}`}>
                      {isGoalMet ? <Sparkles size={16} className="text-emerald-500"/> : <Gift size={16} className="text-orange-500"/>} 
                      {isGoalMet ? 'Reward Unlocked!' : 'Current Goal'}
                    </h3>
                    <p className={`text-xs font-bold mb-4 leading-snug ${isGoalMet ? 'text-emerald-700/80' : 'text-amber-700/80'}`}>
                      {marketing.loyalty.rules || "Keep ordering to unlock exclusive discounts!"}
                    </p>
                    
                    <div className={`w-full rounded-full h-2.5 mb-3 overflow-hidden border ${isGoalMet ? 'bg-emerald-200/50 border-emerald-200/50' : 'bg-amber-200/50 border-amber-200/50'}`}>
                       <div className={`h-full rounded-full shadow-sm transition-all duration-1000 ${isGoalMet ? 'bg-gradient-to-r from-emerald-400 to-teal-500' : 'bg-gradient-to-r from-amber-400 to-orange-500 animate-pulse'}`} style={{ width: `${progressPercent}%` }}></div>
                    </div>
                    
                    {!isGoalMet ? (
                       <div className="flex justify-between items-center mt-1">
                         <p className="text-[9px] font-black uppercase tracking-widest text-amber-800">
                            Progress: {isSpentBased ? `₹${currentValue}` : currentValue} / {isSpentBased ? `₹${safeGoal}` : safeGoal}
                         </p>
                         <p className="text-[9px] font-black uppercase tracking-widest text-amber-800">Reward Pending</p>
                       </div>
                    ) : (
                       <div className="mt-4">
                         {appliedCoupon ? (
                            <button disabled className="w-full bg-emerald-200 text-emerald-800 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest flex justify-center items-center gap-2 shadow-inner">
                               <CheckCircle2 size={14}/> Reward Applied to Cart
                            </button>
                         ) : (
                            <button onClick={() => {
                              setAppliedCoupon({ 
                                 type: marketing?.loyalty?.rewardDiscountType || (marketing?.loyalty?.rewardType === 'PERCENTAGE' ? 'PERCENTAGE' : 'FLAT'), 
                                 value: marketing.loyalty.rewardValue || 0,
                                 code: marketing.loyalty.couponCode || 'VIP_REWARD'
                              });
                              toast.success("VIP Reward Applied!");
                              setIsVipModalOpen(false);
                            }} className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white py-3 rounded-xl text-[11px] font-black uppercase tracking-widest flex justify-center items-center gap-2 shadow-lg shadow-emerald-500/30 active:scale-95 transition-all">
                               <Sparkles size={16}/> Use Reward Now
                            </button>
                         )}
                       </div>
                    )}
                 </div>
              ) : (
                 <div className="text-center py-6 bg-slate-50 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">No active VIP program currently.</p>
                 </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ALL CAMPAIGNS MODAL */}
      {isSpecialsModalOpen && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
          <div className="bg-[#fafafa] rounded-t-[2rem] sm:rounded-3xl shadow-2xl w-full max-w-3xl h-[85vh] sm:h-[80vh] overflow-hidden flex flex-col animate-slide-up relative">
            <div className="p-4 sm:p-6 border-b border-slate-200 flex justify-between items-center bg-white shrink-0 sticky top-0 z-20">
              <div>
                <h2 className="font-black text-lg sm:text-xl text-slate-900 flex items-center gap-2"><Flame size={20} className="text-orange-500"/> All Active Specials</h2>
                <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Grab these deals before they end!</p>
              </div>
              <button onClick={() => setIsSpecialsModalOpen(false)} className="w-8 h-8 sm:w-10 sm:h-10 bg-slate-100 text-slate-500 rounded-full flex items-center justify-center font-black hover:bg-slate-200 shrink-0 shadow-sm"><X size={18}/></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar bg-[#fafafa]">
               <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                 {allSpecials.map((item: any) => (
                    <SquareItemCard 
                      key={item.id} item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} 
                      currentPrice={getDisplayPrice(item, false)} originalPrice={getOriginalCrossedOutPrice(item, false)} 
                      themePrimary={themePrimary} isFlash={flashDealItems?.some((f:any)=>f.id===item.id)} 
                      flashDiscount={marketing?.settings?.flashDealDiscount} 
                    />
                 ))}
               </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ComboBundleCard({ item, itemsCache, allSpecials, cart, addToCart, removeFromCart, currentPrice, originalPrice }: any) {
  const addonNames = item.promotionText ? item.promotionText.replace("Includes: ", "").split(" + ").map((s:string) => s.trim()).filter((s:string) => s && s.toLowerCase() !== item.name.toLowerCase()) : [];

  const getAddonImg = (name: string) => {
      for (const cat in itemsCache) {
          const found = itemsCache[cat].find((i:any) => i.name.toLowerCase() === name.toLowerCase());
          if (found && found.imageUrl) return found.imageUrl;
      }
      const foundSpecial = allSpecials?.find((i:any) => i.name.toLowerCase() === name.toLowerCase());
      if (foundSpecial && foundSpecial.imageUrl) return foundSpecial.imageUrl;
      return null;
  };

  return (
    <div className="bg-white border-2 border-purple-100 p-1.5 rounded-[1.75rem] shadow-md hover:shadow-lg transition-all w-full relative overflow-hidden group">
        <div className="absolute top-0 right-0 bg-gradient-to-l from-rose-500 to-orange-500 text-white text-[8px] font-black px-3 py-1 rounded-bl-xl z-10 shadow-sm uppercase tracking-widest animate-pulse">Combo Deal</div>
        
        <div className="p-3">
            <h3 className="font-black text-sm md:text-base text-purple-950 mb-3 line-clamp-1 pr-20">{item.name}</h3>
            
            <div className="flex items-center gap-2 md:gap-3 mb-5 overflow-x-auto custom-scrollbar pb-2">
                <div className="shrink-0 flex flex-col items-center gap-1.5">
                    <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl border border-purple-200 overflow-hidden shadow-sm bg-slate-50 relative">
                        {item.imageUrl ? <img src={item.imageUrl} className="w-full h-full object-cover"/> : <div className="w-full h-full flex items-center justify-center opacity-10">🍽️</div>}
                        <div className="absolute top-1 left-1 bg-white/80 p-[1px] rounded backdrop-blur-sm">{item.isVeg ? <VegMark /> : <NonVegMark />}</div>
                    </div>
                    <span className="text-[9px] md:text-[10px] font-black text-purple-900 max-w-[64px] md:max-w-[80px] truncate text-center leading-tight">{item.name}</span>
                </div>

                {addonNames.map((addon: string, idx: number) => {
                    const img = getAddonImg(addon);
                    return (
                        <React.Fragment key={idx}>
                            <Plus size={16} className="text-purple-300 shrink-0" />
                            <div className="shrink-0 flex flex-col items-center gap-1.5">
                                <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl border border-dashed border-purple-300 overflow-hidden shadow-sm flex items-center justify-center bg-purple-50">
                                    {img ? <img src={img} className="w-full h-full object-cover"/> : <span className="text-purple-400 font-black text-xl">{addon.charAt(0).toUpperCase()}</span>}
                                </div>
                                <span className="text-[9px] md:text-[10px] font-bold text-slate-600 max-w-[64px] md:max-w-[80px] truncate text-center leading-tight">{addon}</span>
                            </div>
                        </React.Fragment>
                    )
                })}
            </div>

            <div className="flex justify-between items-center bg-purple-50/50 p-3 rounded-[1.25rem] border border-purple-100">
                <div className="flex flex-col">
                    <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1.5">Total Deal Price</span>
                    <div className="flex items-end gap-2">
                        <span className="text-xl md:text-2xl font-black text-purple-700 leading-none">₹{currentPrice}</span>
                        {originalPrice && <span className="text-[11px] md:text-xs line-through text-rose-500 font-black leading-none mb-0.5">₹{originalPrice}</span>}
                    </div>
                </div>
                <div className="w-[100px]">
                    <CartControls item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} themePrimary="text-purple-600" isComboContext={true} />
                </div>
            </div>
        </div>
    </div>
  )
}

function SquareItemCard({ item, cart, addToCart, removeFromCart, currentPrice, originalPrice, themePrimary, isFlash = false, flashDiscount = 0, widthClass = "w-full" }: any) {
  if (!item.isAvailable) return null;

  return (
    <div className={`bg-white p-2 rounded-[1.25rem] flex flex-col gap-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] border border-slate-100 hover:border-slate-200 hover:shadow-lg overflow-hidden transition-all active:scale-[0.98] ${widthClass}`}>
      
      {isFlash && flashDiscount > 0 ? (
        <div className="absolute top-0 right-0 bg-gradient-to-l from-rose-500 to-orange-500 text-white text-[7px] md:text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-bl-xl z-20 shadow-md animate-pulse flex items-center gap-1">
           <Zap size={10} className="fill-white"/> {flashDiscount}% OFF
        </div>
      ) : item.promotionLabel && item.promotionLabel !== 'Combo Deal' ? (
        <div className="absolute top-0 right-0 bg-gradient-to-l from-blue-600 to-indigo-600 text-white text-[6px] md:text-[8px] font-black uppercase tracking-widest px-2.5 py-1 rounded-bl-xl z-20 shadow-md">{item.promotionLabel}</div>
      ) : item.isHero && (
        <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-500 to-orange-500 text-white text-[6px] md:text-[8px] font-black uppercase tracking-widest px-2.5 py-1 rounded-bl-xl z-20 shadow-md flex items-center gap-1"><Star size={8} className="fill-white"/> Hero</div>
      )}

      <div className="w-full h-20 md:h-[100px] rounded-xl bg-slate-50 border border-slate-50 overflow-hidden shrink-0 relative">
        {item.imageUrl ? <img src={item.imageUrl} loading="lazy" className="w-full h-full object-cover" alt={item.name} /> : <div className="w-full h-full flex items-center justify-center text-xl opacity-10">🍽️</div>}
        <div className="absolute top-1 left-1 bg-white/90 p-0.5 rounded shadow-sm backdrop-blur-sm">{item.isVeg ? <VegMark /> : <NonVegMark />}</div>
      </div>
      
      <div className="flex-1 flex flex-col justify-between px-0.5">
        <h3 className="font-black text-[11px] md:text-[13px] leading-tight line-clamp-2 text-slate-800 mt-1">{item.name}</h3>
        
        <div className="flex flex-col gap-2 mt-2 border-t border-slate-100/50 pt-2">
          <div className="flex items-end gap-1.5">
            <span className={`font-black text-[13px] md:text-[15px] leading-none ${isFlash ? 'text-rose-600' : 'text-slate-900'}`}>₹{currentPrice}</span>
            {originalPrice && <span className="text-[9px] md:text-[10px] line-through font-black text-rose-400 leading-none mb-[1px]">₹{originalPrice}</span>}
          </div>
          <div className="w-full"><CartControls item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} themePrimary={themePrimary} isComboContext={false} /></div>
        </div>
      </div>
    </div>
  );
}

function CartControls({ item, cart, addToCart, removeFromCart, themePrimary, isComboContext = false }: any) {
  const safeCart = cart || {};
  const cartKey = isComboContext ? `${item.id}_combo` : item.id;
  
  return safeCart[cartKey] ? (
    <div className="flex items-center rounded-lg overflow-hidden h-[28px] md:h-[32px] w-full bg-slate-50 border border-slate-200 text-slate-700 shadow-inner">
      <button onClick={() => removeFromCart(item.id, isComboContext)} className="flex-1 h-full flex items-center justify-center font-black text-sm hover:bg-slate-200 active:bg-slate-300 transition-colors">-</button>
      <span className={`w-7 text-center font-black text-[11px] md:text-[12px] ${themePrimary}`}>{safeCart[cartKey].quantity}</span>
      <button onClick={() => addToCart(item, isComboContext)} className="flex-1 h-full flex items-center justify-center font-black text-sm hover:bg-slate-200 active:bg-slate-300 transition-colors">+</button>
    </div>
  ) : (
    <button onClick={() => addToCart(item, isComboContext)} className="w-full h-[28px] md:h-[32px] font-black text-[10px] md:text-[11px] rounded-lg active:scale-95 transition-all uppercase tracking-widest bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md hover:shadow-lg">
      ADD
    </button>
  );
}