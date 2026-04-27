"use client";
import React, { useState } from "react";
import { Search, ShoppingCart, User, X, Sparkles, Clock, ChevronDown, ChevronUp, Flame, ChevronRight, Megaphone, Zap, Gift, Star, Crown, Timer, Receipt, Plus, ArrowRight, CheckCircle2, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";

const VegMark = () => <div className="w-3.5 h-3.5 border-[1.5px] border-emerald-500 flex items-center justify-center p-[1px] rounded-[3px] bg-white shadow-sm shrink-0"><div className="w-full h-full bg-emerald-500 rounded-[1.5px]"></div></div>;
const NonVegMark = () => <div className="w-3.5 h-3.5 border-[1.5px] border-rose-500 flex items-center justify-center p-[1px] rounded-[3px] bg-white shadow-sm shrink-0"><div className="w-full h-full bg-rose-500 rounded-[1.5px]"></div></div>;

export default function MenuScreen({
  hotelInfo, marketing, tableNumber, activeTab, setActiveTab, isSearchOpen, setIsSearchOpen, searchQuery, setSearchQuery, dietaryMode, setDietaryMode, 
  isVipModalOpen, setIsVipModalOpen, isFlashDealLive, formatTime, comboDeals, highlightedCampaigns, flashDealItems, categories, activeCategoryId, setActiveCategoryId, activeCategoryData, 
  activeCategoryItems, visibleCount, setVisibleCount, expandedCategories, toggleCategoryExpand, cart, setCart, cartArray, totalItems, cartSubtotal, flashDiscountAmount,
  addToCart, removeFromCart, setCheckoutPhase, customerStats, pastOrders, getDisplayPrice, getOriginalCrossedOutPrice, themePrimary, themeBg, itemsCache,
  customer, hasMoreOrders, loadMoreOrders, isFetchingMore, appliedCoupon, setAppliedCoupon,
  globalSearchResults, isSearching, refreshOrders 
}: any) {

  const [viewAllModal, setViewAllModal] = useState<{isOpen: boolean, title: string, items: any[], icon?: any}>({ isOpen: false, title: "", items: [] });
  const [modalVisibleCount, setModalVisibleCount] = useState(12);

  const allSpecials = [...(flashDealItems || []), ...(highlightedCampaigns || [])].filter((v, i, a) => a.findIndex(t => (t.id === v.id)) === i);
  const filteredSpecials = allSpecials.filter((item: any) => {
    if (!item || !item.isAvailable) return false;
    if (dietaryMode === "VEG" && !item.isVeg) return false;
    if (dietaryMode === "NON_VEG" && item.isVeg) return false;
    return true;
  });
  
  const topSpecials = filteredSpecials.slice(0, 3); 
  const hasMoreSpecials = filteredSpecials.length > 3;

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

  const handleDownloadBill = (order: any) => {
    const billWindow = window.open('', '_blank');
    if (!billWindow) {
      toast.error("Please allow popups to download your bill.");
      return;
    }

    let activeTaxes: any[] = [{ name: "GST", rate: "5" }];
    if (hotelInfo) {
      if (Array.isArray(hotelInfo.customTaxes) && hotelInfo.customTaxes.length > 0) activeTaxes = hotelInfo.customTaxes;
      else if (typeof hotelInfo.customTaxes === 'string') {
        try { const parsed = JSON.parse(hotelInfo.customTaxes); if (Array.isArray(parsed) && parsed.length > 0) activeTaxes = parsed; } catch(e) {}
      } else if (hotelInfo.taxName) activeTaxes = [{ name: hotelInfo.taxName, rate: hotelInfo.taxPercentage?.toString() || "5" }];
    }

    const itemTotal = order.items?.reduce((sum: number, oi: any) => {
        const isCombo = oi.menuItem?.promotionLabel === 'Combo Deal';
        const price = oi.price || getDisplayPrice(oi.menuItem, isCombo);
        return sum + (price * oi.quantity);
    }, 0) || 0;

    const taxRows = activeTaxes.map(tax => {
        const amt = Math.round((itemTotal * parseFloat(tax.rate || "0")) / 100);
        return `
          <div class="sub-row">
              <span>${tax.name} (${tax.rate}%)</span>
              <span>Rs.${amt}</span>
          </div>
        `;
    }).join('');

    const totalTaxAmt = activeTaxes.reduce((sum, tax) => sum + Math.round((itemTotal * parseFloat(tax.rate || "0")) / 100), 0);
    const diff = (itemTotal + totalTaxAmt) - order.totalAmount;
    let discountRow = '';
    if (diff > 0) {
        discountRow = `
          <div class="sub-row" style="color: #10b981; font-weight: bold;">
              <span>Total Discount</span>
              <span>-Rs.${diff}</span>
          </div>
        `;
    }
    
    const html = `
      <html>
      <head>
          <title>Receipt - ${order.id}</title>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
              body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 20px; color: #333; max-width: 380px; margin: 0 auto; background: #fff; }
              .header { text-align: center; padding-bottom: 15px; border-bottom: 2px dashed #ccc; }
              .hotel-name { font-size: 22px; font-weight: 900; margin: 0 0 5px 0; color: #000; letter-spacing: 1px; text-transform: uppercase; }
              .receipt-title { font-size: 11px; color: #888; letter-spacing: 2px; margin: 0; font-weight: bold; }
              .table-badge { display: inline-block; background: #000; color: #fff; padding: 4px 12px; border-radius: 4px; font-weight: bold; font-size: 14px; margin-top: 10px; letter-spacing: 1px; }
              .section { padding: 15px 0; border-bottom: 2px dashed #ccc; }
              .row { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 8px; }
              .row-title { color: #666; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
              .row-value { font-weight: 700; color: #000; }
              .item-row { display: flex; justify-content: space-between; font-size: 14px; font-weight: 700; margin-top: 12px; color: #000; }
              .item-addon { font-size: 11px; color: #666; padding-left: 15px; margin-top: 3px; font-weight: 500; }
              .totals-wrapper { padding: 15px 0; border-bottom: 2px dashed #ccc; }
              .sub-row { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 8px; color: #555; }
              .grand-total { display: flex; justify-content: space-between; font-size: 18px; font-weight: 900; margin-top: 12px; color: #000; }
              .footer { text-align: center; padding-top: 20px; font-size: 13px; color: #666; font-weight: 500; }
          </style>
      </head>
      <body>
          <div class="header">
              <h1 class="hotel-name">${hotelInfo?.name || 'RESTAURANT'}</h1>
              <p class="receipt-title">TAX INVOICE</p>
              ${tableNumber ? `<div class="table-badge">TABLE ${tableNumber}</div>` : ''}
          </div>
          
          <div class="section">
              <div class="row">
                  <span class="row-title">Order ID</span>
                  <span class="row-value">#${order.id?.substring(order.id.length - 8).toUpperCase() || order.id}</span>
              </div>
              <div class="row">
                  <span class="row-title">Date</span>
                  <span class="row-value">${new Date(order.createdAt).toLocaleString('en-IN', {day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit'})}</span>
              </div>
              <div class="row">
                  <span class="row-title">Customer</span>
                  <span class="row-value">${customer?.name || 'Guest'}</span>
              </div>
              <div class="row">
                  <span class="row-title">Payment</span>
                  <span class="row-value">${order.paymentMethod === 'CASH' ? 'Cash on Delivery' : 'Online Pay'}</span>
              </div>
          </div>
          
          <div class="section">
              ${order.items?.map((oi: any) => {
                  const isCombo = oi.menuItem?.promotionLabel === 'Combo Deal';
                  let comboAddons = '';
                  if (isCombo && oi.menuItem?.promotionText) {
                      const addons = oi.menuItem.promotionText.replace("Includes: ", "").split(" + ").map((s:string) => s.trim()).filter((s:string) => s && s.toLowerCase() !== oi.menuItem.name.toLowerCase());
                      if (addons.length > 0) {
                          comboAddons = addons.map((addon: string) => `<div class="item-addon">+ ${addon}</div>`).join('');
                      }
                  }
                  const price = oi.price || getDisplayPrice(oi.menuItem, isCombo);
                  return `
                  <div>
                      <div class="item-row">
                          <span>${oi.quantity}x ${oi.menuItem?.name} ${isCombo ? '<span style="font-size:10px; color:#8b5cf6;">(Combo)</span>' : ''}</span>
                          <span>Rs.${price * oi.quantity}</span>
                      </div>
                      ${comboAddons}
                  </div>
                  `;
              }).join('')}
          </div>
          
          <div class="totals-wrapper">
              <div class="sub-row" style="font-weight: 700; color: #000;">
                  <span>Subtotal</span>
                  <span>Rs.${itemTotal}</span>
              </div>
              ${taxRows}
              ${discountRow}
              <div class="grand-total">
                  <span>GRAND TOTAL</span>
                  <span>Rs.${order.totalAmount}</span>
              </div>
          </div>
          
          <div class="footer">
              <p style="margin:0 0 5px 0;">Thank you for dining with us!</p>
              <p style="margin:0;">Please visit again.</p>
          </div>
          <script>
              window.onload = () => { setTimeout(() => { window.print(); }, 500); }
          </script>
      </body>
      </html>
    `;
    billWindow.document.write(html);
    billWindow.document.close();
  };

  return (
    <div className="flex flex-col flex-1 overflow-hidden w-full relative animate-fade-in z-10 bg-[#f8faf9]">
      
      <div className="fixed inset-0 bg-[#f8faf9] pointer-events-none -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(167,243,208,0.4),_transparent_40%)]"></div>
      </div>

      {marketing?.settings?.bannerActive && (
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white py-1.5 px-4 flex items-center justify-center gap-2 overflow-hidden shrink-0 shadow-md z-30 relative">
           <Megaphone size={12} className="shrink-0 text-emerald-100 animate-pulse"/>
           <div className="text-[9px] font-black uppercase tracking-widest whitespace-nowrap animate-marquee shadow-sm">{marketing.settings.bannerText}</div>
        </div>
      )}

      <div className="bg-white/95 px-3 md:px-6 py-2.5 flex justify-between items-center z-20 shadow-sm shrink-0 w-full relative backdrop-blur-md">
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
             <h1 className="text-[15px] md:text-lg font-black tracking-tight text-slate-900 leading-none truncate max-w-[180px] md:max-w-md">{hotelInfo?.name || "Menu"}</h1>
             <div className="bg-emerald-100 text-emerald-700 px-1.5 py-[2px] rounded text-[7px] font-black uppercase tracking-widest flex items-center gap-1 shadow-inner">
                <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse"></span> LIVE
             </div>
          </div>
          <p className="text-[9px] md:text-[10px] font-bold text-slate-500 mt-1 uppercase tracking-widest">Table {tableNumber || "Scan QR"} • Dining In</p>
        </div>
        <div className="flex gap-2 items-center">
          <button onClick={() => setIsSearchOpen(!isSearchOpen)} className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-slate-50 border border-slate-100 shadow-sm flex items-center justify-center text-emerald-600 hover:bg-emerald-50 active:scale-95 transition-all"><Search size={14} /></button>
          <button onClick={() => setActiveTab(activeTab === "PAST_ORDERS" ? "MENU" : "PAST_ORDERS")} className="w-7 h-7 rounded-full bg-slate-50 border border-slate-100 shadow-sm flex items-center justify-center text-emerald-600 active:scale-95 transition-all lg:hidden"><User size={14} /></button>
        </div>
      </div>

      {isSearchOpen && (
        <div className="px-3 md:px-4 py-2.5 bg-white/95 backdrop-blur-md shrink-0 z-10 animate-slide-down w-full flex justify-center shadow-sm relative border-b border-slate-100">
          <div className="relative w-full max-w-[1600px]">
             <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
             <input type="text" placeholder={`Search in ${hotelInfo?.name || 'menu'}...`} autoFocus value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2.5 pl-9 pr-10 text-[11px] md:text-xs font-black text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all shadow-inner" />
             {isSearching && <div className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>}
          </div>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden w-full max-w-[1600px] mx-auto relative bg-transparent lg:shadow-2xl lg:border-x border-slate-200">
        
        {activeTab === "MENU" ? (
          <div className="flex flex-col flex-1 overflow-hidden w-full relative">
            
            {/* Glassmorphism Sticky Filter Bar */}
            <div className="flex items-center justify-between px-2 md:px-5 py-2 bg-white/80 backdrop-blur-md border-b border-slate-100 shrink-0 shadow-sm z-20 sticky top-0">
              <div className="flex gap-1.5">
                <button onClick={() => setDietaryMode("ALL")} className={`px-2.5 md:px-3 py-1 rounded-lg text-[9px] md:text-[10px] font-black transition-all border shadow-sm ${dietaryMode === "ALL" ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-100 text-slate-500 hover:bg-slate-50'}`}>All</button>
                <button onClick={() => setDietaryMode("VEG")} className={`px-2 md:px-3 py-1 rounded-lg text-[9px] md:text-[10px] font-black transition-all border flex items-center gap-1 shadow-sm ${dietaryMode === "VEG" ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'bg-white border-slate-100 text-slate-500 hover:bg-slate-50'}`}><VegMark/> Veg</button>
                <button onClick={() => setDietaryMode("NON_VEG")} className={`px-2 md:px-3 py-1 rounded-lg text-[9px] md:text-[10px] font-black transition-all border flex items-center gap-1 shadow-sm ${dietaryMode === "NON_VEG" ? 'bg-rose-50 border-rose-300 text-rose-700' : 'bg-white border-slate-100 text-slate-500 hover:bg-slate-50'}`}><NonVegMark/> Non-Veg</button>
              </div>
              {marketing?.loyalty?.isActive && (
                <button onClick={() => setIsVipModalOpen(true)} className="flex items-center gap-1 bg-gradient-to-r from-amber-100 to-orange-100 text-amber-900 hover:from-amber-200 hover:to-orange-200 text-[8px] md:text-[9px] font-black uppercase tracking-widest px-2.5 py-1.5 rounded-lg border border-amber-300 shadow-sm active:scale-95 transition-all">
                  <Sparkles size={10} className="text-orange-500"/> <span className="hidden md:inline">VIP</span>
                </button>
              )}
            </div>

            {/* Smooth Scrolling Container */}
            <div className="flex-1 overflow-y-auto custom-scrollbar pb-32 lg:pb-8 w-full bg-transparent transform-gpu scroll-smooth overscroll-y-contain">
              
              {isEntireMenuFlashDeal && !searchQuery && (
                <div className="relative mx-2 md:mx-3 mt-2 mb-1 rounded-[1rem] overflow-hidden group border border-emerald-300 shadow-sm bg-white">
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 to-teal-500 bg-[length:200%_auto] animate-gradient opacity-15"></div>
                  <div className="relative flex items-center justify-between px-3 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 bg-emerald-100 rounded-full flex items-center justify-center shrink-0 border border-emerald-200 shadow-inner">
                        <Zap size={14} className="fill-emerald-500 text-emerald-500 animate-pulse"/>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[8px] font-black text-emerald-600 uppercase tracking-widest leading-none mb-0.5">Global Flash Deal</span>
                        <span className="text-[11px] md:text-sm font-black text-slate-900 tracking-tight leading-none">{marketing.settings.flashDealDiscount}% OFF ENTIRE MENU</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-[6px] md:text-[7px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Ends At</span>
                      <span className="text-[9px] font-black text-emerald-700 bg-white px-1.5 py-0.5 rounded shadow-sm border border-emerald-100 flex items-center gap-0.5"><Timer size={8}/> {formatTime(marketing.settings.flashDealEndTime)}</span>
                    </div>
                  </div>
                </div>
              )}

              {!searchQuery && filteredSpecials.length > 0 && (
                <div className="pt-3 pb-2 mb-1">
                  <div className="flex justify-between items-center px-3 md:px-4 mb-2">
                    <h2 className="text-[11px] md:text-[13px] font-black text-slate-900 uppercase tracking-widest flex items-center gap-1.5">
                      <Sparkles size={14} className="text-emerald-500"/> Featured Specials
                    </h2>
                  </div>
                  
                  {/* Smooth horizontal scrolling for specials */}
                  <div className="flex overflow-x-auto gap-2 md:gap-3 px-3 md:px-4 pb-2 snap-x custom-scrollbar items-stretch transform-gpu scroll-smooth">
                    {topSpecials.map((item: any) => {
                      const isFlash = flashDealItems?.some((f: any) => f.id === item.id);
                      return (
                        <div key={item.id} className="snap-start shrink-0 w-[125px] md:w-[140px] ios-specials-w">
                           <ZomatoStyleItemCard item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} currentPrice={getDisplayPrice(item, false)} originalPrice={getOriginalCrossedOutPrice(item, false)} themePrimary={themePrimary} isFlash={isFlash} flashDiscount={marketing?.settings?.flashDealDiscount} />
                        </div>
                      )
                    })}
                    
                    {hasMoreSpecials && (
                      <button onClick={() => {
                        setViewAllModal({ isOpen: true, title: "Featured Specials", items: filteredSpecials, icon: <Flame size={16} className="text-orange-500"/> });
                        setModalVisibleCount(12);
                      }} className="snap-start shrink-0 w-[100px] md:w-[120px] bg-white rounded-xl border border-slate-200 hover:bg-slate-50 flex flex-col items-center justify-center gap-2 active:scale-95 transition-all shadow-sm ios-card">
                        <div className="w-10 h-10 bg-emerald-50 rounded-full flex items-center justify-center border border-emerald-100 text-emerald-600 shadow-inner"><ArrowRight size={16}/></div>
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-500 text-center ios-title">View All<br/>Specials</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="flex bg-transparent min-h-[500px]">
                
                {!searchQuery && (
                  <div className="w-[65px] lg:w-[240px] bg-white/60 backdrop-blur-md border-r border-slate-100 overflow-y-auto shrink-0 custom-scrollbar sticky top-0 z-10 py-2 shadow-sm transform-gpu ios-sidebar">
                    
                    {comboDeals.length > 0 && (
                      <button onClick={() => setActiveCategoryId("COMBOS")} className={`w-full py-2 px-1 flex lg:flex-row flex-col items-center lg:justify-start justify-center gap-1 transition-all relative ${activeCategoryId === "COMBOS" ? 'bg-white shadow-sm rounded-r-xl border border-l-0 border-slate-100' : 'hover:bg-white/50'}`}>
                        {activeCategoryId === "COMBOS" && <div className={`absolute left-0 top-2 bottom-2 w-1 bg-purple-500 rounded-r-lg`}></div>}
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-[10px] shrink-0 transition-all ${activeCategoryId === "COMBOS" ? 'bg-purple-100 text-purple-600 shadow-inner' : 'bg-slate-100 text-slate-400'}`}>
                          <Crown size={14}/>
                        </div>
                        <span className={`lg:hidden text-[7px] text-center leading-tight mt-1 ${activeCategoryId === "COMBOS" ? 'font-black text-slate-900' : 'font-bold text-slate-500'}`}>Combos</span>
                        <span className={`hidden lg:block text-left text-xs font-black flex-1 ${activeCategoryId === "COMBOS" ? 'text-slate-900' : 'text-slate-600'}`}>Bundle Deals</span>
                      </button>
                    )}

                    {categories.map((c: any) => (
                      <button key={c.id} onClick={() => setActiveCategoryId(c.id)} className={`w-full py-2 px-1 flex lg:flex-row flex-col items-center lg:justify-start justify-center gap-1 transition-all relative ${activeCategoryId === c.id ? 'bg-white shadow-sm rounded-r-xl border border-l-0 border-slate-100' : 'hover:bg-white/50'}`}>
                        {activeCategoryId === c.id && <div className={`absolute left-0 top-2 bottom-2 w-1 bg-emerald-500 rounded-r-lg`}></div>}
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-[12px] shrink-0 transition-all overflow-hidden ${activeCategoryId === c.id ? 'bg-emerald-100 text-emerald-600 font-black shadow-inner' : 'bg-slate-100 text-slate-400 font-bold'}`}>
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                        <span className={`lg:hidden text-[7px] text-center leading-tight mt-1 px-1 ${activeCategoryId === c.id ? 'font-black text-slate-900' : 'font-bold text-slate-500'}`}>{c.name}</span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex-1 p-2 md:p-4 w-full overflow-hidden bg-transparent ios-main-pad">
                  
                  {activeCategoryId === 'COMBOS' && !searchQuery ? (
                    <div key="combos" className="w-full animate-tab-switch space-y-2 max-w-xl mx-auto">
                       <h3 className="text-[13px] md:text-base font-black tracking-tight flex items-center gap-1 text-slate-900 mb-2 px-1"><Crown size={14} className="text-purple-500"/> Bundle Deals</h3>
                       {comboDeals.length === 0 && <p className="text-[9px] text-slate-400 font-bold">No combos available right now.</p>}
                       {comboDeals.map((item: any) => (
                          <ComboBundleCard key={item.id} item={item} itemsCache={itemsCache} allSpecials={allSpecials} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} currentPrice={getDisplayPrice(item, true)} originalPrice={getOriginalCrossedOutPrice(item, true)} />
                       ))}
                    </div>
                  ) : searchQuery ? (
                    searchQuery.trim().length < 3 ? (
                      <div key="search-empty" className="w-full flex flex-col items-center justify-center py-16 animate-fade-in px-4 text-center">
                        <div className="relative mb-4">
                           <div className="absolute inset-0 bg-emerald-200 rounded-full blur-xl opacity-50 animate-pulse"></div>
                           <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center border border-white shadow-sm relative z-10">
                              <Search size={20} className="text-emerald-500" />
                           </div>
                        </div>
                        <h3 className="text-sm md:text-lg font-black text-slate-900 tracking-tight mb-1.5">Keep typing...</h3>
                        <p className="text-[9px] md:text-[10px] font-bold text-slate-500 max-w-[200px] leading-relaxed">Please enter at least <span className="text-emerald-600 font-black">3 characters</span> to search the menu.</p>
                      </div>
                    ) : (
                      <div key={searchQuery} className="space-y-2 w-full animate-fade-in">
                        <div className="flex items-center justify-between px-1 mb-1">
                           <h3 className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Search Results</h3>
                           {isSearching && <span className="text-[7px] font-black text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded shadow-sm">Searching...</span>}
                        </div>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 ios-grid">
                          {filteredActiveItems.length === 0 && !isSearching ? (
                            <div className="col-span-full py-10 flex flex-col items-center text-center bg-white rounded-xl border border-dashed border-slate-200 shadow-sm mx-1">
                               <p className="text-[10px] md:text-xs font-black text-slate-800">No items found for "{searchQuery}"</p>
                            </div>
                          ) : (
                            filteredActiveItems.map((item: any) => <SquareItemCard key={item.id} item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} currentPrice={getDisplayPrice(item, false)} originalPrice={getOriginalCrossedOutPrice(item, false)} themePrimary={themePrimary} isFlash={flashDealItems?.some((f:any)=>f.id===item.id)} flashDiscount={marketing?.settings?.flashDealDiscount}/>)
                          )}
                        </div>
                      </div>
                    )
                  ) : (
                    <div key={activeCategoryId} className="w-full animate-tab-switch">
                      <h3 className="text-[13px] md:text-base font-black mb-2 px-1 tracking-tight text-slate-900">{activeCategoryData?.name}</h3>
                      {(() => {
                        const INLINE_LIMIT = 8;
                        const visibleItems = filteredActiveItems.slice(0, INLINE_LIMIT);
                        const hasMoreCategoryItems = filteredActiveItems.length > INLINE_LIMIT;

                        return (
                          <>
                            {visibleItems.length === 0 && <p className="text-[9px] text-slate-400 font-bold mt-3 px-1">No items available.</p>}
                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 w-full pb-6 ios-grid">
                              {visibleItems.map((item: any) => (
                                <SquareItemCard key={item.id} item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} currentPrice={getDisplayPrice(item, false)} originalPrice={getOriginalCrossedOutPrice(item, false)} themePrimary={themePrimary} isFlash={flashDealItems?.some((f:any)=>f.id===item.id)} flashDiscount={marketing?.settings?.flashDealDiscount}/>
                              ))}
                              
                              {hasMoreCategoryItems && (
                                <button onClick={() => {
                                  setViewAllModal({ isOpen: true, title: activeCategoryData?.name || "Items", items: filteredActiveItems, icon: <Search size={14} className="text-emerald-500"/> });
                                  setModalVisibleCount(12);
                                }} className="bg-white rounded-[1rem] border border-dashed border-slate-200 hover:bg-slate-50 flex flex-col items-center justify-center gap-2 active:scale-95 transition-all shadow-sm min-h-[140px] ios-card">
                                  <div className="w-10 h-10 bg-emerald-50 rounded-full flex items-center justify-center border border-emerald-100 text-emerald-600 shadow-inner"><ArrowRight size={16}/></div>
                                  <span className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-500 text-center ios-title">View All<br/>{filteredActiveItems.length} Items</span>
                                </button>
                              )}
                            </div>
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
          <div className="flex-1 overflow-y-auto p-3 lg:p-8 bg-[#fafafa] custom-scrollbar pb-[100px] w-full animate-fade-in">
            <div className="max-w-2xl mx-auto w-full">
              
              {customer && (
                <div className="bg-gradient-to-r from-emerald-800 to-slate-900 p-3 md:p-4 rounded-xl shadow-md mb-4 flex justify-between items-center text-white border border-emerald-700/50 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/20 rounded-full blur-2xl group-hover:bg-emerald-400/30 transition-all"></div>
                  <div className="flex items-center gap-2.5 relative z-10">
                    <div className="w-10 h-10 md:w-12 md:h-12 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center font-black text-lg border-2 border-white/20 shadow-inner">
                      {customer.name?.charAt(0).toUpperCase() || <User size={16}/>}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[8px] text-emerald-300 font-black uppercase tracking-widest mb-0.5">Welcome Back</span>
                      <span className="text-base md:text-lg font-black tracking-tight leading-none text-white">{customer.name}</span>
                      <span className="text-[9px] font-bold text-slate-300 mt-0.5">{customer.phone}</span>
                    </div>
                  </div>
                  <div className="bg-white/10 px-2 py-1.5 rounded-lg border border-white/10 flex flex-col items-center relative z-10">
                      <span className="text-[7px] font-black text-emerald-300 uppercase tracking-widest">Total Spent</span>
                      <span className="text-xs font-black">₹{customerStats?.spent || 0}</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-black text-slate-900 flex items-center gap-1.5"><Receipt size={16}/> Past Orders</h2>
                <button onClick={refreshOrders} disabled={isFetchingMore} className="text-[8px] font-black text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200 uppercase tracking-widest active:scale-95 transition-all shadow-sm flex items-center gap-1 disabled:opacity-50">
                  <RefreshCw size={10} className={isFetchingMore ? "animate-spin" : ""}/> 
                  {isFetchingMore ? "Updating..." : "Refresh"}
                </button>
              </div>
              
              {pastOrders.length === 0 ? (
                <p className="text-[10px] text-slate-400 font-bold text-center py-6 border border-dashed border-slate-200 rounded-xl bg-white/60">You have no past orders.</p>
              ) : (
                pastOrders.map((order: any) => (
                  <div key={order.id} className="bg-white p-3 rounded-xl shadow-sm border border-slate-100 mb-2.5 hover:shadow-md transition-all">
                    <div className="flex justify-between items-center mb-2.5 border-b border-slate-50 pb-2">
                      <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest">{new Date(order.createdAt).toLocaleDateString('en-IN', {month:'short', day:'numeric', hour:'2-digit', minute:'2-digit'})}</span>
                      <span className="text-[7px] font-black uppercase bg-emerald-50 px-1.5 py-0.5 rounded text-emerald-600 border border-emerald-100">{order.status}</span>
                    </div>
                    
                    <div className="space-y-1 mb-3">
                      {order.items?.map((oi: any) => {
                        const isCombo = oi.menuItem?.promotionLabel === 'Combo Deal';
                        const price = oi.price || getDisplayPrice(oi.menuItem, isCombo);
                        return (
                          <div key={oi.id} className="flex justify-between text-[10px] text-slate-800 font-bold">
                            <div className="flex flex-col">
                              <span><span className="text-emerald-600 mr-1.5">{oi.quantity}x</span> {oi.menuItem?.name} {isCombo && <span className="ml-1 text-[6px] bg-purple-100 text-purple-700 px-1 py-[2px] rounded uppercase tracking-widest align-middle">Combo</span>}</span>
                              {isCombo && oi.menuItem?.promotionText && (
                                <span className="text-[8px] text-slate-400 font-bold ml-4 mt-0.5">+ {oi.menuItem.promotionText.replace("Includes: ", "")}</span>
                              )}
                            </div>
                            <span>₹{price * oi.quantity}</span>
                          </div>
                        );
                      })}
                    </div>
                    
                    <div className="flex justify-between items-center pt-2.5 border-t border-slate-50">
                      <div className="flex flex-col">
                        <span className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Total Paid</span>
                        <span className="text-xs font-black text-slate-900">₹{order.totalAmount}</span>
                      </div>
                      
                      <div className="flex flex-col items-end gap-1">
                        <div className="flex items-center gap-1.5">
                          {(order.paymentStatus === 'COMPLETED' || order.status === 'COMPLETED') ? (
                            <button onClick={() => handleDownloadBill(order)} className="text-[8px] font-black bg-white border border-emerald-200 text-emerald-600 px-2.5 py-1 rounded uppercase tracking-widest active:scale-95 transition-all shadow-sm flex items-center gap-1 hover:bg-emerald-50">
                              <Receipt size={8}/> Bill
                            </button>
                          ) : null}
                          
                          <button onClick={() => {
                            let hasMissingCombos = false;
                            let itemsAdded = false;
                            
                            if (typeof setCart === 'function') {
                              const newCart = {...cart};
                              if (order.items) {
                                order.items.forEach((oi: any) => { 
                                  if(oi.menuItem?.isAvailable) {
                                    const isCombo = oi.menuItem?.promotionLabel === 'Combo Deal';
                                    if (isCombo && !comboDeals.some((c:any) => c.id === oi.menuItem.id)) {
                                       hasMissingCombos = true; return; 
                                    }
                                    itemsAdded = true;
                                    const cartKey = isCombo ? `${oi.menuItem.id}_combo` : oi.menuItem.id;
                                    newCart[cartKey] = { 
                                      item: oi.menuItem, 
                                      isComboContext: isCombo,
                                      pricePaid: getDisplayPrice(oi.menuItem, isCombo), 
                                      quantity: (newCart[cartKey]?.quantity || 0) + oi.quantity 
                                    }; 
                                  }
                                });
                              }
                              setCart(newCart); 
                            } else {
                               if (order.items) {
                                 order.items.forEach((oi: any) => {
                                   if(oi.menuItem?.isAvailable) {
                                      const isCombo = oi.menuItem?.promotionLabel === 'Combo Deal';
                                      if (isCombo && !comboDeals.some((c:any) => c.id === oi.menuItem.id)) {
                                         hasMissingCombos = true; return;
                                      }
                                      itemsAdded = true;
                                      for(let i=0; i<oi.quantity; i++) addToCart(oi.menuItem, isCombo);
                                   }
                                 });
                               }
                            }
                            
                            if (hasMissingCombos) {
                              toast.error("Some combos in this order are no longer active. Try a new deal!", { duration: 4000 });
                            } else if (itemsAdded) {
                              toast.success("Items added to cart!");
                            } else {
                              toast.error("No active items to reorder.");
                            }
                            setActiveTab("MENU");
                          }} className="text-[8px] font-black bg-emerald-600 text-white px-3 py-1 rounded uppercase tracking-widest active:scale-95 transition-all shadow-sm">
                            Reorder
                          </button>
                        </div>
                        {(order.paymentStatus !== 'COMPLETED' && order.status !== 'COMPLETED') && (
                          <span className="text-[6px] font-black text-amber-600 bg-amber-50 px-1 py-0.5 rounded border border-amber-100 uppercase tracking-widest">
                            Pay at counter for Bill
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}

              {hasMoreOrders && (
                <button
                  onClick={loadMoreOrders}
                  disabled={isFetchingMore}
                  className="w-full mt-2 py-2.5 bg-white border border-slate-200 text-emerald-600 font-black text-[9px] uppercase tracking-widest rounded-xl flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-sm"
                >
                  {isFetchingMore ? "Loading..." : "Show More Orders ⬇"}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Desktop Sidebar */}
        <div className="hidden lg:flex w-[320px] shrink-0 bg-white border-l border-slate-100 flex-col h-full relative z-20 shadow-[-10px_0_30px_rgba(0,0,0,0.02)]">
          <div className="p-4 border-b border-slate-100 bg-white">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-1.5"><ShoppingCart size={16}/> Your Table</h2>
            {tableNumber ? <p className="text-[9px] font-bold text-emerald-600 mt-1 uppercase tracking-widest">Table {tableNumber}</p> : <p className="text-[9px] font-bold text-rose-500 mt-1 uppercase tracking-widest">Please Scan QR</p>}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar scroll-smooth">
            {totalItems === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                <ShoppingCart size={40} className="mb-2 text-slate-400" />
                <p className="text-[10px] font-black text-slate-500">Your cart is empty</p>
              </div>
            ) : (
              cartArray.map((c: any) => (
                <div key={c.isComboContext ? `${c.item.id}_combo` : c.item.id} className="flex justify-between items-center bg-slate-50 p-2 rounded-lg border border-slate-100">
                  <div className="flex-1 pr-2 pl-1">
                    <p className="text-[11px] font-black text-slate-800 leading-tight mb-0.5 line-clamp-1">
                       {c.item.name}
                       {c.isComboContext && <span className="ml-1 text-[6px] bg-purple-100 text-purple-700 px-1 py-0.5 rounded uppercase tracking-widest">Combo</span>}
                    </p>
                    {c.isComboContext && c.item.promotionText && (
                       <p className="text-[7px] text-slate-400 font-bold mb-0.5 truncate">+ {c.item.promotionText.replace("Includes: ", "")}</p>
                    )}
                    <p className="text-[9px] font-bold text-emerald-600">₹{c.pricePaid}</p>
                  </div>
                  <div className="w-[75px] shrink-0">
                    <CartControls item={c.item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} themePrimary={themePrimary} isComboContext={c.isComboContext} />
                  </div>
                </div>
              ))
            )}
          </div>

          {totalItems > 0 && (
            <div className="p-4 bg-white border-t border-slate-100 shadow-[0_-10px_30px_rgba(0,0,0,0.02)]">
              <div className="space-y-1 mb-3 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                <div className="flex justify-between text-xs font-black text-slate-900">
                  <span>Subtotal</span><span>₹{cartSubtotal}</span>
                </div>
                <p className="text-[8px] font-bold text-slate-400 text-right">Taxes applied at checkout</p>
              </div>
              <button onClick={() => {
                if (!tableNumber) return alert("Please scan QR on table to order.");
                setCheckoutPhase("PAYMENT");
              }} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-2.5 rounded-lg shadow-[0_4px_15px_rgba(16,185,129,0.3)] active:scale-95 transition-all text-[10px] uppercase tracking-widest flex justify-center items-center gap-1.5">
                Checkout ➔
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 🚨 ZEPTO-STYLE FLOATING CART PILL */}
      {totalItems > 0 && activeTab === "MENU" && (
        <div className="lg:hidden fixed bottom-[60px] left-3 right-3 z-40 animate-slide-up">
          <div onClick={() => {
              if (!tableNumber) return alert("Please scan QR on table to order.");
              setCheckoutPhase("PAYMENT");
            }} className="flex justify-between items-center bg-emerald-700 text-white p-2 px-3 rounded-xl shadow-[0_8px_20px_rgba(4,120,87,0.4)] cursor-pointer active:scale-[0.98] transition-transform border border-emerald-600">
            <div className="flex flex-col">
              <span className="text-[8px] font-black uppercase tracking-widest text-emerald-200">{totalItems} Item{totalItems > 1 ? 's' : ''}</span>
              <span className="text-[13px] font-black tracking-tight mt-0.5 flex items-center gap-1">₹{subtotalToPay} <span className="text-[7px] font-normal opacity-80">+taxes</span></span>
            </div>
            <div className="flex items-center gap-1 font-black text-[9px] tracking-widest uppercase bg-white/20 px-2 py-1.5 rounded-md">
              View Cart <ChevronRight size={12}/>
            </div>
          </div>
        </div>
      )}

      {/* 🚨 COMPACT BOTTOM NAVIGATION */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-100 pb-safe z-50 w-full shadow-[0_-5px_20px_rgba(0,0,0,0.03)]">
        <div className="flex justify-around px-2 py-1 max-w-md mx-auto">
          <button onClick={() => setActiveTab("MENU")} className={`flex flex-col items-center gap-0.5 p-1 w-1/2 rounded-lg transition-all ${activeTab === "MENU" ? "text-emerald-600" : "text-slate-400 hover:bg-slate-50"}`}>
            <span className={`text-lg transition-transform ${activeTab === "MENU" && "scale-110 -translate-y-0.5"}`}>🍽️</span><span className="text-[8px] font-black uppercase tracking-widest">Menu</span>
          </button>
          <button onClick={() => setActiveTab("PAST_ORDERS")} className={`flex flex-col items-center gap-0.5 p-1 w-1/2 rounded-lg transition-all ${activeTab === "PAST_ORDERS" ? "text-emerald-600" : "text-slate-400 hover:bg-slate-50"}`}>
            <span className={`text-lg transition-transform ${activeTab === "PAST_ORDERS" && "scale-110 -translate-y-0.5"}`}>🧾</span><span className="text-[8px] font-black uppercase tracking-widest">Orders</span>
          </button>
        </div>
      </div>

      {/* VIP Modal */}
      {isVipModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xs overflow-hidden flex flex-col animate-slide-up relative border border-slate-100">
            <div className="p-5 border-b border-slate-100 flex justify-between items-start bg-slate-50 relative overflow-hidden">
              <div className="absolute -top-10 -right-10 w-32 h-32 bg-amber-400/20 blur-2xl rounded-full"></div>
              <div className="relative z-10">
                <h2 className="font-black text-xl text-slate-900 flex items-center gap-1.5"><Crown size={20} className="text-amber-500"/> VIP Club</h2>
                <p className="text-[9px] font-black text-slate-400 mt-0.5 uppercase tracking-widest">Your Premium Rewards</p>
              </div>
              <button onClick={() => setIsVipModalOpen(false)} className="w-7 h-7 bg-white border border-slate-200 text-slate-400 rounded-full flex items-center justify-center font-black hover:bg-slate-100 hover:text-slate-800 shrink-0 shadow-sm relative z-10 active:scale-95 transition-all"><X size={14}/></button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                 <div className="flex flex-col">
                    <span className="text-[8px] font-black uppercase tracking-widest text-slate-400 mb-0.5">All-Time Visits</span>
                    <span className="text-2xl font-black text-slate-900 leading-none">{customerStats?.visits || 0}</span>
                 </div>
                 <div className="w-px h-8 bg-slate-200"></div>
                 <div className="flex flex-col text-right">
                    <span className="text-[8px] font-black uppercase tracking-widest text-slate-400 mb-0.5">All-Time Spent</span>
                    <span className="text-2xl font-black text-slate-900 leading-none">₹{customerStats?.spent || 0}</span>
                 </div>
              </div>

              {marketing?.loyalty?.isActive ? (
                 <div className={`border ${isGoalMet ? 'bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-300' : 'bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200'} p-4 rounded-xl relative overflow-hidden shadow-inner`}>
                    <h3 className={`text-xs font-black mb-1.5 flex items-center gap-1 ${isGoalMet ? 'text-emerald-900' : 'text-amber-900'}`}>
                      {isGoalMet ? <Sparkles size={14} className="text-emerald-500"/> : <Gift size={14} className="text-orange-500"/>} 
                      {isGoalMet ? 'Reward Unlocked!' : 'Current Goal'}
                    </h3>
                    <p className={`text-[10px] font-bold mb-3 leading-snug ${isGoalMet ? 'text-emerald-700/80' : 'text-amber-700/80'}`}>
                      {marketing.loyalty.rules || "Keep ordering to unlock exclusive discounts!"}
                    </p>
                    
                    <div className={`w-full rounded-full h-2 mb-2 overflow-hidden border ${isGoalMet ? 'bg-emerald-200/50 border-emerald-200/50' : 'bg-amber-200/50 border-amber-200/50'}`}>
                       <div className={`h-full rounded-full shadow-sm transition-all duration-1000 ${isGoalMet ? 'bg-gradient-to-r from-emerald-400 to-teal-500' : 'bg-gradient-to-r from-amber-400 to-orange-500 animate-pulse'}`} style={{ width: `${progressPercent}%` }}></div>
                    </div>
                    
                    {!isGoalMet ? (
                       <div className="flex justify-between items-center mt-1">
                         <p className="text-[8px] font-black uppercase tracking-widest text-amber-800">
                            Progress: {isSpentBased ? `₹${currentValue}` : currentValue} / {isSpentBased ? `₹${safeGoal}` : safeGoal}
                         </p>
                         <p className="text-[8px] font-black uppercase tracking-widest text-amber-800">Reward Pending</p>
                       </div>
                    ) : (
                       <div className="mt-3">
                         {appliedCoupon ? (
                            <button disabled className="w-full bg-emerald-200 text-emerald-800 py-2.5 rounded-lg text-[9px] font-black uppercase tracking-widest flex justify-center items-center gap-1.5 shadow-inner">
                               <CheckCircle2 size={12}/> Reward Applied to Cart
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
                            }} className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white py-2.5 rounded-lg text-[9px] font-black uppercase tracking-widest flex justify-center items-center gap-1.5 shadow-lg shadow-emerald-500/30 active:scale-95 transition-all">
                               <Sparkles size={14}/> Use Reward Now
                            </button>
                         )}
                       </div>
                    )}
                 </div>
              ) : (
                 <div className="text-center py-4 bg-slate-50 rounded-xl border border-slate-100">
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">No active VIP program currently.</p>
                 </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* UNIFIED "VIEW ALL" MODAL ENGINE */}
      {viewAllModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl w-full max-w-3xl h-[85vh] sm:h-[80vh] overflow-hidden flex flex-col animate-slide-up relative">
            <div className="p-3 sm:p-4 border-b border-slate-100 flex justify-between items-center bg-white shrink-0 sticky top-0 z-20 shadow-sm">
              <div>
                <h2 className="font-black text-[13px] sm:text-base text-slate-900 flex items-center gap-1">
                  {viewAllModal.icon || <Sparkles size={14} className="text-emerald-500"/>} 
                  {viewAllModal.title}
                </h2>
              </div>
              <button onClick={() => { setViewAllModal({ isOpen: false, title: "", items: [] }); setModalVisibleCount(12); }} className="w-7 h-7 sm:w-8 sm:h-8 bg-slate-50 text-slate-500 rounded-full flex items-center justify-center font-black hover:bg-slate-100 shrink-0 border border-slate-200"><X size={14}/></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-2 sm:p-4 custom-scrollbar bg-slate-50/50 relative transform-gpu scroll-smooth overscroll-y-contain">
               <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4 ios-grid">
                 {viewAllModal.items.slice(0, modalVisibleCount).map((item: any) => (
                    <SquareItemCard key={item.id} item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} currentPrice={getDisplayPrice(item, false)} originalPrice={getOriginalCrossedOutPrice(item, false)} themePrimary={themePrimary} isFlash={flashDealItems?.some((f:any)=>f.id===item.id)} flashDiscount={marketing?.settings?.flashDealDiscount} />
                 ))}
               </div>
               
               {modalVisibleCount < viewAllModal.items.length && (
                 <button onClick={() => setModalVisibleCount(prev => prev + 12)} className="w-full md:max-w-xs mx-auto mt-4 mb-8 py-2.5 bg-white border border-slate-200 text-emerald-600 font-black text-[9px] uppercase tracking-widest rounded-lg flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-sm hover:shadow-md">
                    <ChevronDown size={12}/> Load More Items
                 </button>
               )}
            </div>
          </div>
        </div>
      )}

      {/* 🚨 UPDATED CSS: Custom perfectly-scaled CSS targeting the small boxes */}
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { display: none; } 
        .pb-safe { padding-bottom: env(safe-area-inset-bottom, 16px); }
        .animate-slide-up { animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        
        .animate-tab-switch { animation: tabSwitch 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes tabSwitch {
          from { opacity: 0; transform: translateY(10px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

        @supports (-webkit-touch-callout: none) {
          .ios-card { padding: 0.35rem !important; border-radius: 0.85rem !important; }
          .ios-img-box { aspect-ratio: 4 / 3 !important; border-radius: 0.6rem !important; }
          .ios-title { font-size: 11px !important; line-height: 1.15 !important; }
          .ios-price { font-size: 13px !important; }
          .ios-cart-wrap { bottom: -10px !important; width: 85% !important; max-width: 90px !important; }
          .ios-cart-btn { height: 26px !important; font-size: 10px !important; }
          .ios-sidebar { width: 65px !important; }
          .ios-grid { gap: 6px !important; }
          .ios-main-pad { padding: 6px !important; }
          .ios-specials-w { width: 125px !important; }
        }
      `}} />
    </div>
  );
}

function ComboBundleCard({ item, itemsCache, allSpecials, cart, addToCart, removeFromCart, currentPrice, originalPrice }: any) {
  const addonNames = item.promotionText ? item.promotionText.replace("Includes: ", "").split(" + ").map((s:string) => s.trim()).filter((s:string) => s && s.toLowerCase() !== item.name.toLowerCase()) : [];
  const getAddonImg = (name: string) => {
      for (const cat in itemsCache) { const found = itemsCache[cat].find((i:any) => i.name.toLowerCase() === name.toLowerCase()); if (found && found.imageUrl) return found.imageUrl; }
      const foundSpecial = allSpecials?.find((i:any) => i.name.toLowerCase() === name.toLowerCase());
      if (foundSpecial && foundSpecial.imageUrl) return foundSpecial.imageUrl;
      return null;
  };

  return (
    <div className="bg-white border border-purple-100 p-1.5 rounded-xl shadow-sm hover:shadow-md transition-all w-full relative overflow-hidden group mx-1 ios-card">
        <div className="absolute top-0 right-0 bg-gradient-to-l from-purple-500 to-indigo-500 text-white text-[6px] font-black px-1.5 py-0.5 rounded-bl shadow-sm uppercase tracking-widest animate-pulse">Combo</div>
        
        <div className="p-1.5">
            <h3 className="font-black text-[11px] md:text-xs text-purple-950 mb-1.5 line-clamp-1 pr-10 ios-title">{item.name}</h3>
            
            <div className="flex items-center gap-1.5 mb-2 overflow-x-auto custom-scrollbar pb-1 transform-gpu scroll-smooth">
                <div className="shrink-0 flex flex-col items-center gap-0.5">
                    <div className="w-10 h-10 md:w-12 md:h-12 rounded-lg border border-purple-100 overflow-hidden shadow-sm bg-white relative">
                        {item.imageUrl ? <img src={item.imageUrl} className="w-full h-full object-cover"/> : <div className="w-full h-full flex items-center justify-center opacity-10">🍽️</div>}
                        <div className="absolute top-0.5 left-0.5 bg-white p-[1px] rounded shadow-sm">{item.isVeg ? <VegMark /> : <NonVegMark />}</div>
                    </div>
                    <span className="text-[7px] md:text-[8px] font-bold text-purple-800 max-w-[40px] truncate text-center leading-tight">{item.name}</span>
                </div>

                {addonNames.map((addon: string, idx: number) => {
                    const img = getAddonImg(addon);
                    return (
                        <React.Fragment key={idx}>
                            <Plus size={10} className="text-purple-300 shrink-0" />
                            <div className="shrink-0 flex flex-col items-center gap-0.5">
                                <div className="w-10 h-10 md:w-12 md:h-12 rounded-lg border border-dashed border-purple-300 overflow-hidden shadow-sm flex items-center justify-center bg-purple-50">
                                    {img ? <img src={img} className="w-full h-full object-cover"/> : <span className="text-purple-400 font-black text-xs">{addon.charAt(0).toUpperCase()}</span>}
                                </div>
                                <span className="text-[7px] md:text-[8px] font-bold text-slate-500 max-w-[40px] truncate text-center leading-tight">{addon}</span>
                            </div>
                        </React.Fragment>
                    )
                })}
            </div>

            <div className="flex justify-between items-center bg-purple-50 p-1.5 rounded-lg border border-purple-100/50">
                <div className="flex flex-col">
                    <span className="text-[7px] font-black text-slate-400 uppercase tracking-widest leading-none mb-0.5">Total Deal</span>
                    <div className="flex items-end gap-1">
                        <span className="text-sm font-black text-purple-700 leading-none ios-price">₹{currentPrice}</span>
                        {originalPrice && <span className="text-[8px] line-through text-rose-400 font-black leading-none mb-[2px]">₹{originalPrice}</span>}
                    </div>
                </div>
                <div className="w-[70px]">
                    <CartControls item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} themePrimary="text-purple-600" isComboContext={true} />
                </div>
            </div>
        </div>
    </div>
  )
}

// 🚨 COMPACT TRUE ZOMATO STYLE CARD (Used in Featured Specials)
function ZomatoStyleItemCard({ item, cart, addToCart, removeFromCart, currentPrice, originalPrice, themePrimary, isFlash = false, flashDiscount = 0 }: any) {
  if (!item.isAvailable) return null;

  return (
    <div className="bg-white flex flex-col relative rounded-xl p-1.5 shadow-sm border border-slate-100 hover:border-emerald-300 hover:shadow-md transition-all duration-300 group ios-card">
      
      {/* 🚨 FIT TO BOX: Aspect-4/3 ensures no aggressive cropping while remaining compact */}
      <div className="w-full aspect-[4/3] rounded-lg bg-slate-50 relative border border-slate-50 shadow-inner ios-img-box z-0">
        <div className="w-full h-full rounded-lg overflow-hidden relative">
          {item.imageUrl ? <img src={item.imageUrl} loading="lazy" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt={item.name} /> : <div className="w-full h-full flex items-center justify-center text-2xl opacity-10 bg-slate-100">🍽️</div>}
          
          <div className="absolute top-1 left-1 bg-white/90 p-[1.5px] rounded shadow-sm z-10">{item.isVeg ? <VegMark /> : <NonVegMark />}</div>
          
          {isFlash && flashDiscount > 0 ? (
            <div className="absolute top-1 right-0 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-l-md z-20 shadow-md animate-pulse flex items-center gap-0.5">
               <Zap size={8} className="fill-white"/> {flashDiscount}% OFF
            </div>
          ) : item.promotionLabel && item.promotionLabel !== 'Combo Deal' ? (
            <div className="absolute top-1 right-0 bg-blue-600 text-white text-[6px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-l-md z-20 shadow-md">{item.promotionLabel}</div>
          ) : item.isHero && (
            <div className="absolute top-1 right-0 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[6px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-l-md z-20 shadow-md flex items-center gap-0.5"><Star size={8} className="fill-white"/> Hero</div>
          )}
        </div>

        {/* Floating Cart Button */}
        <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-[85%] max-w-[90px] z-30 shadow-[0_4px_10px_rgba(0,0,0,0.12)] rounded-md bg-white ios-cart-wrap">
           <CartControls item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} themePrimary={themePrimary} isComboContext={false} />
        </div>
      </div>
      
      {/* 🚨 MORE BREATHING ROOM: Layout under the image */}
      <div className="flex-1 flex flex-col justify-between px-0.5 pt-5 pb-1">
        <h3 className="font-black text-[12px] md:text-[13px] leading-tight line-clamp-2 text-slate-800 text-center ios-title">{item.name}</h3>
        
        {/* Psychological Pricing Highlight */}
        <div className="flex flex-col items-center justify-center mt-1.5">
           {originalPrice && (
             <div className="flex items-center gap-1 mb-0.5">
               <span className="text-[9px] line-through font-bold text-slate-400">₹{originalPrice}</span>
               <span className="text-emerald-600 font-black px-1.5 py-0.5 bg-emerald-50 rounded text-[7px] border border-emerald-100 shadow-sm">SAVE ₹{(originalPrice - currentPrice).toFixed(0)}</span>
             </div>
           )}
           <span className={`font-black text-[14px] md:text-[15px] leading-none ios-price tracking-tight ${isFlash ? 'text-emerald-600' : 'text-slate-900'}`}>₹{currentPrice}</span>
        </div>
      </div>
    </div>
  );
}

// 🚨 UPGRADED: ULTRA-COMPACT SQUARE ITEM CARD (Used in the Main Grid)
function SquareItemCard({ item, cart, addToCart, removeFromCart, currentPrice, originalPrice, themePrimary, isFlash = false, flashDiscount = 0, widthClass = "w-full" }: any) {
  if (!item.isAvailable) return null;

  return (
    <div className={`bg-white p-2 rounded-[1rem] flex flex-col shadow-sm border border-slate-100 hover:border-emerald-200 hover:shadow-md transition-all duration-300 active:scale-[0.98] group ios-card ${widthClass}`}>
      
      {/* 🚨 FIT TO BOX: Aspect-4/3 ensures no aggressive cropping */}
      <div className="w-full aspect-[4/3] rounded-[10px] bg-slate-50 relative border border-slate-50 shadow-inner ios-img-box z-0">
        <div className="w-full h-full rounded-[10px] overflow-hidden relative">
          {item.imageUrl ? <img src={item.imageUrl} loading="lazy" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt={item.name} /> : <div className="w-full h-full flex items-center justify-center text-2xl opacity-10 bg-slate-100">🍽️</div>}
          
          <div className="absolute top-1.5 left-1.5 bg-white/90 p-[1.5px] rounded shadow-sm z-10">{item.isVeg ? <VegMark /> : <NonVegMark />}</div>
          
          {isFlash && flashDiscount > 0 ? (
            <div className="absolute top-0 right-0 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[7px] font-black uppercase tracking-widest px-2 py-1 rounded-bl-lg shadow-md animate-pulse flex items-center gap-0.5 z-20">
               <Zap size={8} className="fill-white"/> {flashDiscount}% OFF
            </div>
          ) : item.isHero && (
            <div className="absolute top-0 right-0 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[6px] font-black uppercase tracking-widest px-2 py-1 rounded-bl-lg shadow-md flex items-center gap-0.5 z-20"><Star size={8} className="fill-white"/> Hero</div>
          )}
        </div>
        
        {/* Floating Cart Button */}
        <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-[85%] max-w-[90px] z-30 shadow-[0_4px_10px_rgba(0,0,0,0.12)] rounded-md bg-white ios-cart-wrap">
           <CartControls item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} themePrimary={themePrimary} isComboContext={false} />
        </div>
      </div>
      
      {/* 🚨 MORE BREATHING ROOM: Layout under the image */}
      <div className="flex-1 flex flex-col justify-between px-0.5 pt-5 pb-1">
        <div className="flex-1 flex flex-col justify-start">
           <h3 className="font-black text-[12px] md:text-[13px] leading-tight line-clamp-2 text-slate-800 text-center ios-title">{item.name}</h3>
           {item.description && (
             <p className="text-[9px] text-slate-400 font-medium line-clamp-1 mt-1 text-center leading-tight">{item.description}</p>
           )}
        </div>
        
        {/* Psychological Pricing Highlight */}
        <div className="flex flex-col items-center justify-end mt-2">
           {originalPrice && (
             <div className="flex items-center gap-1 mb-0.5">
               <span className="text-[9px] line-through font-bold text-slate-400">₹{originalPrice}</span>
               <span className="text-emerald-600 font-black px-1.5 py-0.5 bg-emerald-50 rounded text-[7px] border border-emerald-100 shadow-sm">SAVE ₹{(originalPrice - currentPrice).toFixed(0)}</span>
             </div>
           )}
           <span className={`font-black text-[14px] md:text-[15px] leading-none ios-price tracking-tight ${isFlash ? 'text-emerald-600' : 'text-slate-900'}`}>₹{currentPrice}</span>
        </div>
      </div>
    </div>
  );
}

// 🚨 UPGRADED CART BUTTON UI (Clean, Sleek, Easy to Tap)
function CartControls({ item, cart, addToCart, removeFromCart, themePrimary, isComboContext = false }: any) {
  const safeCart = cart || {};
  const cartKey = isComboContext ? `${item.id}_combo` : item.id;
  
  return safeCart[cartKey] ? (
    <div className="flex items-center rounded-md overflow-hidden h-[26px] md:h-[28px] w-full bg-white border border-emerald-500 text-emerald-700 shadow-sm ios-cart-btn">
      <button onClick={() => removeFromCart(item.id, isComboContext)} className="flex-1 h-full flex items-center justify-center font-black text-sm active:bg-emerald-50 transition-colors">−</button>
      <span className={`w-5 text-center font-black text-[10px] md:text-[12px] text-emerald-600`}>{safeCart[cartKey].quantity}</span>
      <button onClick={() => addToCart(item, isComboContext)} className="flex-1 h-full flex items-center justify-center font-black text-sm active:bg-emerald-50 transition-colors">+</button>
    </div>
  ) : (
    <button onClick={() => addToCart(item, isComboContext)} className="w-full h-[26px] md:h-[28px] font-black text-[10px] rounded-md active:scale-95 transition-all uppercase tracking-wider bg-white text-emerald-600 border border-emerald-200 shadow-sm hover:border-emerald-500 hover:bg-emerald-50 ios-cart-btn">
      ADD
    </button>
  );
}