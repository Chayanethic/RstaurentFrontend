"use client";

import React, { useState, useEffect, useRef } from "react";
import { useSearchParams, useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { Search, ShoppingCart, User, ArrowLeft, CheckCircle2, Camera, X, Sparkles, Clock, CreditCard, Banknote, MapPin, Receipt, ChevronDown, ChevronUp, Flame, ChevronRight, Ticket, ShieldCheck, Megaphone, Zap, Gift, Star, Crown, Timer, Utensils, Plus } from "lucide-react";
import toast from "react-hot-toast";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function CustomerApp() {
  const params = useParams();
  const hotelId = params?.hotelId;
  const searchParams = useSearchParams();
  const tableNumber = searchParams.get("table"); 
  
  // --- STATE ---
  const [customer, setCustomer] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<string>("MENU"); 
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [dietaryMode, setDietaryMode] = useState<string>("ALL");
  const [isVipModalOpen, setIsVipModalOpen] = useState<boolean>(false);
  const [hotelInfo, setHotelInfo] = useState<any>(null);
  const [marketing, setMarketing] = useState<any>(null);
  
  // 🚨 OPTIMIZED LAZY LOAD STATE
  const [categories, setCategories] = useState<any[]>([]);
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>("COMBOS"); 
  const [itemsCache, setItemsCache] = useState<Record<string, any[]>>({});
  const [isFetchingItems, setIsFetchingItems] = useState<boolean>(false);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [visibleCount, setVisibleCount] = useState<number>(12); 

  // CAMPAIGNS
  const [campaigns, setCampaigns] = useState<any[]>([]);

  // Pagination & Orders
  const [pastOrders, setPastOrders] = useState<any[]>([]);
  const [customerStats, setCustomerStats] = useState<{ visits: number; spent: number }>({ visits: 0, spent: 0 });
  
  // Cart & Checkout
  const [cart, setCart] = useState<any>({});
  const [checkoutPhase, setCheckoutPhase] = useState<string>("IDLE");
  const [paymentMethod, setPaymentMethod] = useState<string>("UPI"); 
  const [isProcessingPayment, setIsProcessingPayment] = useState<boolean>(false);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);

  // Auth & Search
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selfieUrl, setSelfieUrl] = useState<string | null>(null);
  const [authStep, setAuthStep] = useState<string>("PHONE"); 
  const [phone, setPhone] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [otp, setOtp] = useState<string>("");
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);

  // 1. BOOT: FETCH LIGHTWEIGHT SETTINGS ONLY
  useEffect(() => {
    if (!hotelId) return;
    const storedCustomer = localStorage.getItem(`customer_session_${hotelId}`);
    if (storedCustomer) setCustomer(JSON.parse(storedCustomer));

    const fetchAppConfig = async () => {
      try {
        const now = Date.now();
        const [catRes, mktRes, hotelRes, campRes] = await Promise.all([
          fetch(`${BACKEND_URL}/api/admin/categories?hotelId=${hotelId}&_t=${now}`),
          fetch(`${BACKEND_URL}/api/marketing?hotelId=${hotelId}&_t=${now}`),
          fetch(`${BACKEND_URL}/api/hotel?hotelId=${hotelId}&_t=${now}`),
          fetch(`${BACKEND_URL}/api/marketing/campaigns?hotelId=${hotelId}&_t=${now}`)
        ]);
        
        let fetchedCategories = [];
        if (catRes.ok) {
          fetchedCategories = await catRes.json() || [];
          setCategories(fetchedCategories);
        }
        if (mktRes.ok) setMarketing(await mktRes.json());
        if (hotelRes.ok) setHotelInfo(await hotelRes.json());
        if (campRes.ok) {
          const campData = await campRes.json();
          const activeCamps = campData.campaigns || [];
          setCampaigns(activeCamps);
          
          const hasCombos = activeCamps.filter((c:any) => c.promotionLabel === 'Combo Deal').length > 0;
          if (hasCombos) setActiveCategoryId("COMBOS");
          else if (fetchedCategories.length > 0) setActiveCategoryId(fetchedCategories[0].id);
        }
      } catch (error) { } finally { setIsLoading(false); }
    };
    fetchAppConfig();
  }, [hotelId]);

  // 2. LAZY LOAD NORMAL MENU CATEGORIES
  useEffect(() => {
    if (!activeCategoryId || activeCategoryId === "COMBOS" || itemsCache[activeCategoryId]) return; 

    const fetchItems = async () => {
      setIsFetchingItems(true);
      try {
        const res = await fetch(`${BACKEND_URL}/api/admin/categories/${activeCategoryId}/items`);
        if (res.ok) {
          const items = await res.json();
          setItemsCache(prev => ({ ...prev, [activeCategoryId]: items || [] }));
        }
      } catch (e) { } finally { setIsFetchingItems(false); }
    };
    fetchItems();
  }, [activeCategoryId]);

  useEffect(() => { setVisibleCount(12); }, [activeCategoryId, searchQuery, dietaryMode]);

  const fetchMyOrders = async () => {
    if (!customer?.id || !hotelId) return;
    try {
      const res = await fetch(`${BACKEND_URL}/api/orders?customerId=${customer.id}&hotelId=${hotelId}&page=1&limit=5`, { cache: 'no-store' });
      const data = await res.json();
      if (data && data.orders) {
        setPastOrders(data.orders);
        setCustomerStats({ visits: data.totalVisits || 0, spent: data.totalSpent || 0 });
      }
    } catch (err) {}
  };

  useEffect(() => { fetchMyOrders(); }, [customer?.id, hotelId]); 

  // --- AUTH FLOW ---
  const handleSendOTP = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (phone.length < 10 || !name) return alert("Enter valid details.");
    setIsAuthenticating(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/customer/auth`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "SEND_OTP", phone }) });
      const data = await res.json();
      if (data.success) { setAuthStep("OTP"); alert(`TEST MODE OTP: ${data.testOtp}`); }
    } catch(err) {}
    setIsAuthenticating(false);
  };

  const handleVerifyOTP = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsAuthenticating(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/customer/auth`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "VERIFY_OTP", phone, name, code: otp }) });
      const data = await res.json();
      if (data.success) {
        setCustomer(data.customer);
        localStorage.setItem(`customer_session_${hotelId}`, JSON.stringify(data.customer));
        setTimeout(() => fetchMyOrders(), 500); 
      } else alert("Invalid OTP.");
    } catch(err) {}
    setIsAuthenticating(false);
  };

  // --- 🚨 MARKETING & PRICING ENGINE ---
  const formatTime = (time24: string) => {
    if(!time24) return "";
    const [h, m] = time24.split(":");
    let hours = parseInt(h);
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    return `${hours}:${m} ${ampm}`;
  };

  const isFlashDealLive = (): boolean => {
    if (!marketing?.settings?.flashDealActive || !marketing?.settings?.flashDealStartTime || !marketing?.settings?.flashDealEndTime) return false;
    const now = new Date();
    const currentMins = now.getHours() * 60 + now.getMinutes();
    const [sH, sM] = marketing.settings.flashDealStartTime.split(':').map(Number);
    const [eH, eM] = marketing.settings.flashDealEndTime.split(':').map(Number);
    const startMins = sH * 60 + sM;
    const endMins = eH * 60 + eM;

    if (startMins <= endMins) {
       return currentMins >= startMins && currentMins <= endMins;
    } else {
       return currentMins >= startMins || currentMins <= endMins;
    }
  };

  const getDisplayPrice = (item: any): number => {
    if (!item) return 0;
    if (isFlashDealLive() && marketing?.settings?.flashDealDiscount) {
      if (marketing.settings.flashDealType === 'ENTIRE_MENU' || (marketing.settings.flashDealType === 'SPECIFIC_ITEMS' && marketing.settings.flashDealItemIds?.includes(item.id))) {
        return Math.floor(item.price - (item.price * (marketing.settings.flashDealDiscount / 100)));
      }
    }
    if (item.discountPrice !== null && item.discountPrice !== undefined) return parseFloat(item.discountPrice);
    return item.price || 0;
  };

  const getOriginalCrossedOutPrice = (item: any): number | null => {
    if (item.promotionLabel === 'Combo Deal' && item.comboBasePrice && item.comboBasePrice > getDisplayPrice(item)) return item.comboBasePrice;
    if (item.price > getDisplayPrice(item)) return item.price;
    return null;
  };

  // --- CART MATH ---
  const safeCart = cart || {};
  const cartArray = Object.values(safeCart);
  const totalItems: number = cartArray.reduce((sum: number, item: any) => sum + (item?.quantity || 0), 0);
  const cartSubtotal: number = cartArray.reduce((sum: number, item: any) => sum + ((item?.pricePaid || 0) * (item?.quantity || 0)), 0);
  
  const addToCart = (item: any) => {
    if(!item || !item.id) return;
    setCart((prev: any) => ({ ...prev, [item.id]: { item, pricePaid: getDisplayPrice(item), quantity: (prev[item.id]?.quantity || 0) + 1 } }));
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev: any) => {
      const newCart = { ...prev };
      if (!newCart[itemId]) return newCart;
      if (newCart[itemId].quantity > 1) newCart[itemId].quantity -= 1;
      else delete newCart[itemId];
      return newCart;
    });
  };

  let activeTaxes: any[] = [{ name: "GST", rate: "5" }];
  if (hotelInfo) {
    if (Array.isArray(hotelInfo.customTaxes) && hotelInfo.customTaxes.length > 0) activeTaxes = hotelInfo.customTaxes;
    else if (typeof hotelInfo.customTaxes === 'string') {
      try { const parsed = JSON.parse(hotelInfo.customTaxes); if (Array.isArray(parsed) && parsed.length > 0) activeTaxes = parsed; } catch(e) {}
    } else if (hotelInfo.taxName) activeTaxes = [{ name: hotelInfo.taxName, rate: hotelInfo.taxPercentage?.toString() || "5" }];
  }

  let totalTaxAmount: number = 0;
  const taxBreakdown = activeTaxes.map((tax: any) => {
    const amount = Math.round((cartSubtotal * parseFloat(tax.rate || "0")) / 100);
    totalTaxAmount += amount;
    return { name: tax.name, rate: tax.rate, amount };
  });

  const handleApplyCoupon = () => {
    if (!couponInput) return;
    if (marketing?.loyalty?.isActive && marketing?.loyalty?.rewardType === 'COUPON' && marketing?.loyalty?.couponCode === couponInput) {
      setAppliedCoupon({ type: 'FLAT', value: marketing.loyalty.rewardValue });
      toast.success("Coupon Applied!");
    } else {
      toast.error("Invalid or expired coupon.");
      setAppliedCoupon(null);
    }
  };

  let discountAmount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.type === 'FLAT') discountAmount = appliedCoupon.value;
    else if (appliedCoupon.type === 'PERCENTAGE') discountAmount = (cartSubtotal * appliedCoupon.value) / 100;
  }

  const grandTotal: number = Math.max(0, cartSubtotal + totalTaxAmount - discountAmount);

  const processFinalOrder = async () => {
    setIsProcessingPayment(true);
    const orderItems = Object.entries(safeCart).map(([menuItemId, cartItem]: [string, any]) => ({ menuItemId, quantity: cartItem.quantity }));
    await fetch(`${BACKEND_URL}/api/orders`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hotelId, tableNumber, items: orderItems, totalAmount: grandTotal, customerId: customer.id, paymentMethod })
    });

    await fetchMyOrders();
    setCart({}); setAppliedCoupon(null); setCouponInput(""); setIsProcessingPayment(false); setCheckoutPhase("SUCCESS");
  };

  // --- CAMPAIGN ARRAYS ---
  const comboDeals = campaigns.filter(i => i.promotionLabel === 'Combo Deal' && i.isAvailable);
  const highlightedCampaigns = campaigns.filter(i => i.promotionLabel !== 'Combo Deal' && i.isAvailable);
  
  const activeCategoryData = activeCategoryId === "COMBOS" ? { name: "Special Combos" } : categories.find(c => c.id === activeCategoryId);
  const activeCategoryItems = activeCategoryId === "COMBOS" ? comboDeals : (itemsCache[activeCategoryId || ""] || []);
  
  const filteredActiveItems = activeCategoryItems.filter((item: any) => {
    if (!item || !item.isAvailable) return false;
    if (dietaryMode === "VEG" && !item.isVeg) return false;
    if (dietaryMode === "NON_VEG" && item.isVeg) return false;
    if (searchQuery && !item?.name?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const toggleCategoryExpand = () => {
    if (!activeCategoryId) return;
    setExpandedCategories(prev => ({ ...prev, [activeCategoryId]: !prev[activeCategoryId] }));
  };

  const handleSelfieCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setSelfieUrl(URL.createObjectURL(file));
  };

  const themePrimary = dietaryMode === "NON_VEG" ? "text-rose-600" : dietaryMode === "VEG" ? "text-emerald-600" : "text-amber-600";
  const themeBg = dietaryMode === "NON_VEG" ? "bg-rose-600" : dietaryMode === "VEG" ? "bg-emerald-600" : "bg-amber-600";

  if (isLoading) return (
    <div className="h-[100dvh] w-full flex flex-col items-center justify-center bg-[#fafafa] print:hidden overflow-hidden">
      <div className="w-12 h-12 border-4 border-slate-200 border-t-emerald-500 rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="print:hidden h-[100dvh] w-full bg-[#fafafa] text-slate-800 font-sans relative overflow-hidden flex flex-col selection:bg-amber-200">
      
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-400/10 rounded-full blur-[100px] pointer-events-none mix-blend-multiply"></div>
      
      {/* LOGIN SCREEN */}
      {!customer && (
        <div className="flex-1 flex flex-col items-center justify-center p-4 relative z-10 w-full">
          <div className="bg-white p-8 rounded-[2.5rem] shadow-2xl w-full max-w-sm border border-slate-100/50 animate-fade-in-up backdrop-blur-xl">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4"><Utensils size={32}/></div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">{hotelInfo?.name || "Welcome"}</h1>
              <p className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1 mt-1 uppercase tracking-widest"><MapPin size={10}/> {hotelInfo?.address || "Dine-In App"}</p>
            </div>
            {authStep === "PHONE" ? (
              <form onSubmit={handleSendOTP} className="space-y-4">
                <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 font-bold text-slate-800 text-xs focus:border-emerald-500 outline-none transition-all shadow-sm" placeholder="Your Name" />
                <div className="flex rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 focus-within:border-emerald-500 transition-all shadow-sm">
                  <span className="bg-slate-100 px-4 py-4 font-black text-slate-400 text-xs flex items-center">+91</span>
                  <input type="tel" maxLength={10} required value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} className="w-full bg-transparent px-3 py-4 font-black text-slate-800 outline-none tracking-widest text-xs" placeholder="Mobile Number"/>
                </div>
                <button type="submit" disabled={isAuthenticating} className="w-full mt-4 bg-slate-900 text-white font-black py-4 rounded-2xl text-[10px] uppercase tracking-widest active:scale-95 transition-transform disabled:opacity-70 shadow-xl shadow-slate-900/20">
                  {isAuthenticating ? "Sending..." : "Enter Menu ➔"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOTP} className="space-y-4 animate-fade-in">
                <p className="text-[10px] font-bold text-slate-500 text-center mb-2">OTP sent to <span className="text-emerald-600">+91 {phone}</span></p>
                <input type="text" maxLength={4} required value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 text-center text-2xl font-black tracking-[0.5em] outline-none focus:border-emerald-500 transition-all shadow-sm" placeholder="0000" />
                <button type="submit" disabled={isAuthenticating} className="w-full mt-4 bg-emerald-500 text-white font-black py-4 rounded-2xl text-[10px] uppercase tracking-widest active:scale-95 transition-transform disabled:opacity-70 shadow-xl shadow-emerald-500/20">
                  {isAuthenticating ? "Verifying..." : "Unlock Menu"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MAIN APP SHELL */}
      {customer && checkoutPhase === "IDLE" && (
        <div className="flex flex-col flex-1 overflow-hidden w-full relative animate-fade-in z-10 bg-slate-50">
          
          {/* 🚨 GLOBAL ANNOUNCEMENT BANNER */}
          {marketing?.settings?.bannerActive && (
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-2 px-4 flex items-center justify-center gap-2 overflow-hidden shrink-0 shadow-sm z-30 relative">
               <Megaphone size={14} className="shrink-0 text-white animate-pulse"/>
               <div className="text-[10px] font-black uppercase tracking-widest whitespace-nowrap animate-marquee shadow-sm">
                 {marketing.settings.bannerText}
               </div>
            </div>
          )}

          {/* Universal Top Header */}
          <div className="bg-white/80 backdrop-blur-xl px-4 md:px-6 py-3 flex justify-between items-center z-20 border-b border-slate-200 shadow-sm shrink-0 w-full relative">
            <div className="flex flex-col">
              <h1 className="text-base md:text-xl font-black tracking-tight text-slate-900 leading-none truncate max-w-[200px] md:max-w-md">{hotelInfo?.name || "Menu"}</h1>
              <div className="flex items-center gap-1.5 mt-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]"></span>
                <p className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-500">Table {tableNumber || "Scan QR"}</p>
              </div>
            </div>
            <div className="flex gap-2 md:gap-4 items-center">
              <div className="hidden lg:flex bg-slate-100 p-1 rounded-full border border-slate-200 mr-2 shadow-inner">
                <button onClick={() => setActiveTab("MENU")} className={`px-6 py-2 rounded-full text-xs font-black transition-all ${activeTab === "MENU" ? "bg-white shadow-md text-slate-900" : "text-slate-500 hover:text-slate-800"}`}>Menu</button>
                <button onClick={() => setActiveTab("PAST_ORDERS")} className={`px-6 py-2 rounded-full text-xs font-black transition-all ${activeTab === "PAST_ORDERS" ? "bg-white shadow-md text-slate-900" : "text-slate-500 hover:text-slate-800"}`}>Orders</button>
              </div>
              <button onClick={() => setIsSearchOpen(!isSearchOpen)} className="w-9 h-9 md:w-11 md:h-11 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition-all"><Search size={16} /></button>
              <button onClick={() => setActiveTab(activeTab === "PAST_ORDERS" ? "MENU" : "PAST_ORDERS")} className="w-9 h-9 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 active:scale-95 transition-all lg:hidden"><User size={16} /></button>
            </div>
          </div>

          {isSearchOpen && (
            <div className="px-4 py-3 bg-white/90 backdrop-blur-md border-b border-slate-200 shrink-0 z-10 animate-slide-down w-full flex justify-center shadow-md">
              <input type="text" placeholder={`Search menu...`} autoFocus value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full max-w-[1600px] bg-slate-100 border border-slate-200 rounded-xl py-3 px-5 text-xs font-bold focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all shadow-inner" />
            </div>
          )}

          <div className="flex flex-1 overflow-hidden w-full max-w-[1600px] mx-auto relative bg-[#fafafa] lg:shadow-2xl lg:border-x border-slate-200">
            
            {activeTab === "MENU" ? (
              <div className="flex flex-col flex-1 overflow-hidden w-full relative">
                
                {/* Horizontal Toggles & VIP */}
                <div className="flex items-center justify-between px-3 md:px-5 py-2.5 bg-white/80 backdrop-blur-md border-b border-slate-200 shrink-0 shadow-sm z-20">
                  <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 shadow-inner">
                    <button onClick={() => setDietaryMode("ALL")} className={`px-4 md:px-6 py-1.5 rounded-md text-[9px] md:text-[10px] font-black transition-all ${dietaryMode === "ALL" ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500'}`}>ALL</button>
                    <button onClick={() => setDietaryMode("VEG")} className={`px-4 md:px-6 py-1.5 rounded-md text-[9px] md:text-[10px] font-black transition-all ${dietaryMode === "VEG" ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500'}`}>VEG</button>
                    <button onClick={() => setDietaryMode("NON_VEG")} className={`px-4 md:px-6 py-1.5 rounded-md text-[9px] md:text-[10px] font-black transition-all ${dietaryMode === "NON_VEG" ? 'bg-rose-50 text-rose-700' : 'text-slate-500'}`}>NON-VEG</button>
                  </div>
                  {marketing?.loyalty?.isActive && (
                    <button onClick={() => setIsVipModalOpen(true)} className="flex items-center gap-1.5 bg-gradient-to-r from-amber-100 to-orange-100 text-amber-900 hover:from-amber-200 hover:to-orange-200 text-[9px] font-black uppercase tracking-widest px-4 py-2 rounded-xl border border-amber-300 shadow-sm active:scale-95 transition-all">
                      <Sparkles size={12} className="text-orange-500"/> <span className="hidden md:inline">My VIP Rewards</span>
                    </button>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar pb-28 lg:pb-8 w-full bg-[#fafafa]">
                  
                  {/* 🚨 ADVANCED ANIMATED FLASH DEAL ALERT WITH TICKING CLOCK */}
                  {isFlashDealLive() && (
                    <div className="relative mx-3 mt-3 mb-2 rounded-2xl overflow-hidden group">
                      <div className="absolute inset-0 bg-gradient-to-r from-rose-500 via-orange-500 to-rose-500 bg-[length:200%_auto] animate-gradient shadow-inner"></div>
                      <div className="relative flex items-center justify-between px-5 py-3 backdrop-blur-sm bg-black/10">
                        <div className="flex items-center gap-2 text-white">
                          <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center shrink-0 border border-white/30 backdrop-blur-md">
                            <Zap size={16} className="fill-white animate-pulse"/>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[10px] font-bold text-white/90 uppercase tracking-widest leading-none">Flash Deal Live</span>
                            <span className="text-base sm:text-lg font-black tracking-tight leading-none mt-0.5">{marketing.settings.flashDealDiscount}% OFF</span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end">
                          <span className="text-[8px] font-black text-rose-100 uppercase tracking-widest mb-1 opacity-80">Offer ends at</span>
                          <span className="text-xs font-black text-rose-600 bg-white px-3 py-1.5 rounded-lg shadow-lg border border-rose-200 flex items-center gap-1.5"><Timer size={12}/> {formatTime(marketing.settings.flashDealEndTime)}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 🚨 HIGHLIGHTED CAMPAIGNS (Optimized Size to save space) */}
                  {!searchQuery && highlightedCampaigns.length > 0 && (
                    <div className="py-3 bg-white border-b border-slate-100 mb-3 shadow-sm">
                      <h2 className="px-4 md:px-6 text-[10px] md:text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-2.5">
                        <Flame size={12} className="text-orange-500"/> Featured Specials
                      </h2>
                      <div className="flex overflow-x-auto gap-2.5 px-4 md:px-6 pb-2 snap-x custom-scrollbar">
                        {highlightedCampaigns.map((item: any) => (
                          <div key={item.id} className="snap-start shrink-0 w-[120px] md:w-[140px] bg-white rounded-2xl border border-slate-200 shadow-[0_2px_8px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col relative hover:shadow-md transition-all active:scale-[0.98]">
                            {item.promotionLabel && <div className="absolute top-0 right-0 bg-gradient-to-l from-blue-500 to-indigo-600 text-white text-[6px] font-black uppercase tracking-widest px-2 py-0.5 rounded-bl-lg z-20 shadow-md">{item.promotionLabel}</div>}
                            {item.isHero && <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-400 to-orange-500 text-white text-[6px] font-black uppercase tracking-widest px-2 py-0.5 rounded-bl-lg z-20 shadow-md flex items-center gap-1"><Star size={6} className="fill-white"/> Hero</div>}

                            <div className="h-[70px] md:h-[90px] w-full bg-slate-50 relative">
                              {item.imageUrl ? <img src={item.imageUrl} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center opacity-10">🍽️</div>}
                              <div className="absolute top-1 left-1 z-10">{item.isVeg ? <VegMark /> : <NonVegMark />}</div>
                            </div>
                            <div className="p-2 flex flex-col flex-1 justify-between bg-slate-50/50">
                              <h3 className="text-[10px] md:text-xs font-black leading-tight text-slate-800 line-clamp-2 mb-2">{item.name}</h3>
                              <div className="flex justify-between items-end">
                                <div className="flex flex-col">
                                  {getOriginalCrossedOutPrice(item) && <span className="text-[8px] text-slate-400 line-through font-bold leading-none mb-[1px]">₹{getOriginalCrossedOutPrice(item)}</span>}
                                  <span className="text-xs font-black text-slate-900 leading-none">₹{getDisplayPrice(item)}</span>
                                </div>
                                <div className="w-[55px]"><CartControls item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} themePrimary={themePrimary} compact /></div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* --- DUAL PANE REGULAR MENU (Compact Square UI) --- */}
                  <div className="flex bg-[#fafafa] min-h-[500px]">
                    
                    {/* 🚨 LEFT SIDEBAR (Combos highly highlighted here!) */}
                    {!searchQuery && (
                      <div className="w-[70px] lg:w-[240px] bg-white border-r border-slate-200 overflow-y-auto shrink-0 custom-scrollbar sticky top-0 shadow-sm z-10">
                        
                        {/* 🚨 THE GLOWING COMBO BUTTON */}
                        {comboDeals.length > 0 && (
                          <button onClick={() => setActiveCategoryId("COMBOS")} className={`w-full p-2 lg:p-4 flex lg:flex-row flex-col items-center lg:justify-start justify-center gap-1.5 lg:gap-3 border-b border-purple-100/50 transition-colors relative group ${activeCategoryId === "COMBOS" ? 'bg-purple-50' : 'bg-gradient-to-b from-purple-50/50 to-white hover:bg-purple-50'}`}>
                            {activeCategoryId === "COMBOS" && <div className={`absolute left-0 top-0 bottom-0 w-1.5 bg-purple-500 rounded-r-lg shadow-[2px_0_10px_rgba(168,85,247,0.5)]`}></div>}
                            <div className={`w-8 h-8 lg:w-10 lg:h-10 rounded-full flex items-center justify-center text-sm lg:text-base shrink-0 shadow-sm border transition-all ${activeCategoryId === "COMBOS" ? 'bg-purple-600 border-purple-500 font-black scale-110 text-white' : 'bg-white border-purple-200 text-purple-600 font-bold group-hover:scale-105'}`}>
                              <Crown size={14} className="lg:w-5 lg:h-5"/>
                            </div>
                            <span className={`lg:hidden text-[8px] text-center leading-tight mt-1 ${activeCategoryId === "COMBOS" ? 'font-black text-purple-900' : 'font-bold text-purple-700'}`}>Combos</span>
                            <span className={`hidden lg:block text-left text-xs lg:text-sm flex-1 ${activeCategoryId === "COMBOS" ? 'font-black text-purple-900' : 'font-bold text-purple-700'}`}>Super Combos</span>
                            <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-rose-500 rounded-full animate-pulse lg:hidden"></span>
                          </button>
                        )}

                        {/* Normal Categories */}
                        {categories.map((c: any) => (
                          <button key={c.id} onClick={() => setActiveCategoryId(c.id)} className={`w-full p-2 lg:p-4 flex lg:flex-row flex-col items-center lg:justify-start justify-center gap-1.5 lg:gap-3 border-b border-slate-100 transition-colors relative ${activeCategoryId === c.id ? 'bg-slate-50' : 'hover:bg-slate-50/50'}`}>
                            {activeCategoryId === c.id && <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${themeBg} rounded-r-lg shadow-[2px_0_10px_rgba(0,0,0,0.1)]`}></div>}
                            <div className={`w-8 h-8 lg:w-10 lg:h-10 rounded-full flex items-center justify-center text-xs lg:text-sm shrink-0 shadow-sm border transition-all ${activeCategoryId === c.id ? 'bg-white border-slate-300 font-black scale-110' : 'bg-slate-50 border-transparent text-slate-400 font-bold'}`}>
                              {c.name.charAt(0).toUpperCase()}
                            </div>
                            <span className={`lg:hidden text-[8px] text-center leading-tight mt-1 ${activeCategoryId === c.id ? 'font-black text-slate-900' : 'font-bold text-slate-500'}`}>{c.name}</span>
                            <span className={`hidden lg:block text-left text-xs lg:text-sm flex-1 ${activeCategoryId === c.id ? 'font-black text-slate-900' : 'font-bold text-slate-500'}`}>{c.name}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Right Item Grid (Ultra-Compact 2-Col Mobile Square UI) */}
                    <div className="flex-1 p-2 sm:p-4">
                      {searchQuery ? (
                        <div className="space-y-4 w-full">
                          <h3 className="text-[10px] md:text-xs font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Search Results</h3>
                          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4">
                            {filteredActiveItems.length === 0 ? <p className="text-xs text-slate-400 font-bold col-span-full">No items found.</p> : 
                              filteredActiveItems.map((item: any) => <SquareItemCard key={item.id} item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} currentPrice={getDisplayPrice(item)} originalPrice={getOriginalCrossedOutPrice(item)} themePrimary={themePrimary} isCombo={item.promotionLabel === 'Combo Deal'} />)
                            }
                          </div>
                        </div>
                      ) : (
                        <div className="w-full animate-fade-in">
                          <h3 className={`text-base md:text-xl font-black mb-3 px-1 tracking-tight flex items-center gap-2 ${activeCategoryId === 'COMBOS' ? 'text-purple-900' : 'text-slate-900'}`}>
                             {activeCategoryId === 'COMBOS' && <Crown size={18} className="text-purple-500"/>} {activeCategoryData?.name}
                          </h3>
                          {(() => {
                            const isExpanded = expandedCategories[activeCategoryId || ""];
                            const visibleItems = isExpanded ? filteredActiveItems : filteredActiveItems.slice(0, visibleCount);
                            const hiddenCount = filteredActiveItems.length - visibleCount;

                            return (
                              <>
                                {visibleItems.length === 0 && <p className="text-[10px] text-slate-400 font-bold mt-4 px-2">No items available.</p>}
                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4 w-full">
                                  {visibleItems.map((item: any) => (
                                    <SquareItemCard key={item.id} item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} currentPrice={getDisplayPrice(item)} originalPrice={getOriginalCrossedOutPrice(item)} themePrimary={themePrimary} isCombo={activeCategoryId === 'COMBOS' || item.promotionLabel === 'Combo Deal'} />
                                  ))}
                                </div>
                                {!isExpanded && hiddenCount > 0 && (
                                  <button onClick={() => setVisibleCount(prev => prev + 12)} className="w-full md:max-w-xs mx-auto mt-5 py-3 bg-white border border-slate-200 text-slate-700 font-black text-[10px] uppercase tracking-widest rounded-xl flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-sm hover:shadow-md">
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
              /* ORDERS TAB */
              <div className="flex-1 overflow-y-auto p-4 lg:p-8 bg-[#fafafa] custom-scrollbar pb-[100px] lg:pb-8 w-full">
                <div className="max-w-2xl mx-auto w-full">
                  <h2 className="text-xl lg:text-2xl font-black text-slate-900 mb-6 flex items-center gap-2"><Receipt size={24}/> Past Orders</h2>
                  
                  {/* VIP STATUS CARD IN ORDERS */}
                  {marketing?.loyalty?.isActive && (
                    <div className="bg-gradient-to-r from-amber-100 to-orange-100 border border-amber-300/50 rounded-3xl p-6 mb-8 flex justify-between items-center shadow-md cursor-pointer hover:shadow-lg transition-all active:scale-[0.98]" onClick={() => setIsVipModalOpen(true)}>
                       <div>
                         <p className="text-[10px] font-black text-amber-900/60 uppercase tracking-widest mb-1.5 flex items-center gap-1.5"><Star size={14} className="fill-amber-500 text-amber-500"/> VIP Status</p>
                         <p className="text-xl font-black text-slate-900 tracking-tight">{customerStats.visits} / {marketing.loyalty.targetVisits} visits</p>
                       </div>
                       <div className="w-12 h-12 bg-white/80 backdrop-blur-sm rounded-full flex items-center justify-center shadow-sm border border-amber-200">
                         <ChevronRight size={20} className="text-amber-600"/>
                       </div>
                    </div>
                  )}

                  {pastOrders.length === 0 ? (
                    <p className="text-sm text-slate-400 font-bold text-center mt-12 bg-white py-12 rounded-3xl border border-slate-200 border-dashed">No orders yet.</p>
                  ) : (
                    <div className="space-y-4">
                      {pastOrders.map((order: any) => (
                        <div key={order.id} className="bg-white p-5 lg:p-6 rounded-[2rem] shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
                          <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-4">
                            <span className="text-[11px] lg:text-xs font-bold text-slate-500">{new Date(order.createdAt).toLocaleDateString('en-IN', {month:'short', day:'numeric', hour:'2-digit', minute:'2-digit'})}</span>
                            <span className="text-[9px] lg:text-[10px] font-black uppercase bg-slate-100 px-3 py-1 rounded-lg text-slate-600">{order.status}</span>
                          </div>
                          <div className="space-y-3 mb-5">
                            {order.items?.map((oi: any) => (
                              <div key={oi.id} className="flex justify-between text-xs lg:text-sm text-slate-800 font-bold">
                                <span><span className="text-amber-500 mr-2">{oi.quantity}x</span> {oi.menuItem?.name}</span>
                                <span>₹{(oi.menuItem?.price || 0) * oi.quantity}</span>
                              </div>
                            ))}
                          </div>
                          <div className="flex justify-between items-center pt-4 border-t border-slate-100">
                            <div className="flex flex-col">
                              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Total Paid</span>
                              <span className="text-base lg:text-lg font-black text-slate-900 tracking-tight">₹{order.totalAmount}</span>
                            </div>
                            <button onClick={() => {
                              const newCart = {...cart};
                              if (order.items) order.items.forEach((oi: any) => { if(oi.menuItem?.isAvailable) newCart[oi.menuItem.id] = { item: oi.menuItem, pricePaid: getDisplayPrice(oi.menuItem), quantity: (newCart[oi.menuItem.id]?.quantity || 0) + oi.quantity }; });
                              setCart(newCart); setActiveTab("MENU");
                            }} className="text-[10px] font-black bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl uppercase tracking-widest active:scale-95 transition-all shadow-md">Reorder</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* DESKTOP FIXED CART RIGHT SIDEBAR */}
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
                    <div key={c.item.id} className="flex justify-between items-center bg-slate-50 p-3 rounded-2xl border border-slate-100">
                      <div className="flex-1 pr-3 pl-1">
                        <p className="text-sm font-black text-slate-800 leading-tight mb-1 line-clamp-1">{c.item.name}</p>
                        <p className="text-xs font-bold text-slate-500">₹{c.pricePaid}</p>
                      </div>
                      <div className="w-[90px] shrink-0">
                        <CartControls item={c.item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} themePrimary={themePrimary} />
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
                  }} className="w-full bg-slate-900 hover:bg-slate-800 text-white font-black py-4.5 rounded-2xl shadow-lg active:scale-95 transition-all text-xs uppercase tracking-widest flex justify-between items-center px-6">
                    <div className="flex flex-col text-left">
                      <span className="text-lg tracking-tight">₹{cartSubtotal}</span>
                      <span className="text-[9px] text-emerald-400 uppercase tracking-widest">+Taxes</span>
                    </div>
                    <span className="flex items-center gap-1">Checkout <ChevronRight size={14}/></span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 🚨 PREMIUM MOBILE FLOATING CART */}
          {totalItems > 0 && activeTab === "MENU" && (
            <div className="lg:hidden fixed bottom-[70px] left-3 right-3 z-40 animate-slide-up">
              <div className="flex justify-between items-center bg-[#0f172a] text-white p-2 pl-4 rounded-[1.5rem] shadow-[0_10px_40px_rgba(0,0,0,0.3)] backdrop-blur-xl border border-white/10">
                <div className="flex flex-col">
                  <span className="text-[9px] font-bold uppercase tracking-widest text-emerald-400">{totalItems} Item{totalItems > 1 ? 's' : ''}</span>
                  <span className="text-sm font-black tracking-tight mt-0.5">₹{cartSubtotal} <span className="text-[8px] font-normal opacity-60 ml-0.5">+Taxes</span></span>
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

          {/* MOBILE BOTTOM NAV */}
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
        </div>
      )}

      {/* 🚨 VIP LOYALTY MODAL (Customer checks progress) */}
      {isVipModalOpen && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-lg z-[100] flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-sm overflow-hidden animate-slide-up relative">
            <button onClick={() => setIsVipModalOpen(false)} className="absolute top-4 right-4 w-8 h-8 bg-white/20 text-white rounded-full flex items-center justify-center hover:bg-white/40 transition-colors z-20 backdrop-blur-md"><X size={16}/></button>
            
            <div className="bg-gradient-to-br from-amber-400 to-orange-500 p-10 text-center text-white relative overflow-hidden">
               <Sparkles className="absolute top-4 left-4 text-white/20" size={48}/>
               <Gift className="absolute -bottom-6 -right-6 text-white/10" size={120}/>
               <div className="relative z-10">
                 <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center mx-auto mb-4 border border-white/30"><Crown size={32} className="text-white"/></div>
                 <h2 className="text-3xl font-black tracking-tight mb-1">VIP Rewards</h2>
                 <p className="text-[10px] font-bold uppercase tracking-widest text-amber-100">Unlock your special gift</p>
               </div>
            </div>

            <div className="p-8 text-center bg-slate-50">
               <div className="mb-6">
                 <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Your Monthly Progress</p>
                 <div className="flex items-center justify-center gap-2 text-4xl font-black text-slate-900 tracking-tighter">
                    {customerStats.visits} <span className="text-slate-300 text-2xl font-light">/</span> {marketing?.loyalty?.targetVisits || 0}
                 </div>
                 <p className="text-[9px] text-slate-500 font-bold mt-2 uppercase tracking-widest">Visits completed (Min spend ₹{marketing?.loyalty?.minSpendPerVisit || 0})</p>
               </div>

               <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden mb-6 shadow-inner border border-slate-300/50">
                 <div 
                   className="h-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-full transition-all duration-1000 ease-out relative overflow-hidden"
                   style={{ width: `${Math.min(100, (customerStats.visits / (marketing?.loyalty?.targetVisits || 1)) * 100)}%` }}
                 >
                   <div className="absolute inset-0 bg-white/20 w-full animate-pulse"></div>
                 </div>
               </div>

               {customerStats.visits >= (marketing?.loyalty?.targetVisits || 999) ? (
                 <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 animate-fade-in-up shadow-sm">
                   <p className="text-[10px] font-black text-emerald-800 uppercase tracking-widest mb-2">Reward Unlocked!</p>
                   {marketing.loyalty.rewardType === 'COUPON' ? (
                     <p className="text-xl font-black text-emerald-600 tracking-widest">{marketing.loyalty.couponCode}</p>
                   ) : (
                     <p className="text-xl font-black text-emerald-600">
                       {marketing.loyalty.rewardType === 'PERCENTAGE' ? `${marketing.loyalty.rewardValue}% OFF` : `₹${marketing.loyalty.rewardValue} OFF`}
                     </p>
                   )}
                   <p className="text-[9px] text-emerald-600/70 font-bold mt-2 uppercase tracking-widest">Apply this at checkout</p>
                 </div>
               ) : (
                 <p className="text-[10px] font-bold text-slate-500 bg-white border border-slate-200 p-4 rounded-xl uppercase tracking-widest shadow-sm">
                   Visit {(marketing?.loyalty?.targetVisits || 0) - customerStats.visits} more times to unlock!
                 </p>
               )}
            </div>
          </div>
        </div>
      )}

      {/* 🚨 CHECKOUT SCREEN */}
      {customer && checkoutPhase === "PAYMENT" && (
        <div className="flex-1 flex flex-col w-full h-[100dvh] bg-slate-50 relative z-50 animate-fade-in overflow-hidden">
          
          <div className="p-4 md:p-6 bg-white border-b border-slate-200 flex items-center justify-center relative shadow-sm shrink-0 w-full">
            <button onClick={() => setCheckoutPhase("IDLE")} className="absolute left-4 md:left-6 w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-800 font-black active:scale-95 transition-all"><ArrowLeft size={18}/></button>
            <div className="flex flex-col text-center">
              <h1 className="text-base md:text-lg font-black text-slate-900 tracking-tight leading-none">Checkout</h1>
              <span className="text-[10px] md:text-xs font-bold text-slate-500 mt-1">{hotelInfo?.name || "Restaurant"}</span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto w-full custom-scrollbar bg-slate-50/50">
            <div className="max-w-2xl mx-auto p-4 md:p-8 space-y-4 md:space-y-6 pb-[120px] md:pb-8">
              
              <div className="bg-white rounded-[2rem] shadow-sm border border-slate-200 p-5 md:p-6 animate-slide-up">
                <h2 className="text-[10px] md:text-xs font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2"><MapPin size={14}/> Dining Info</h2>
                <div className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <div>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-0.5">Table Number</p>
                    <p className="text-xl md:text-2xl font-black text-slate-900">{tableNumber}</p>
                  </div>
                  <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center shadow-sm border border-emerald-200"><CheckCircle2 size={24}/></div>
                </div>
              </div>

              {marketing?.loyalty?.isActive && marketing?.loyalty?.rewardType === 'COUPON' && (
                <div className="bg-white rounded-[2rem] shadow-sm border border-slate-200 p-5 animate-slide-up flex flex-col gap-3" style={{animationDelay: '0.05s'}}>
                   <h2 className="text-[10px] md:text-xs font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1.5"><Ticket size={14} className="text-amber-500"/> Apply VIP Offer</h2>
                   <div className="flex gap-2">
                     <input 
                       type="text" placeholder="Enter VIP Code..." value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                       className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3.5 text-xs font-black text-slate-800 tracking-widest outline-none focus:border-amber-500 uppercase transition-all shadow-inner"
                       disabled={appliedCoupon !== null}
                     />
                     {appliedCoupon ? (
                        <button onClick={() => { setAppliedCoupon(null); setCouponInput(""); }} className="bg-rose-100 text-rose-600 px-6 py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all shadow-sm">Remove</button>
                     ) : (
                        <button onClick={handleApplyCoupon} disabled={!couponInput} className="bg-slate-900 text-white px-6 py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest disabled:opacity-50 active:scale-95 transition-all shadow-lg">Apply</button>
                     )}
                   </div>
                </div>
              )}

              <div className="bg-white rounded-[2rem] shadow-sm border border-slate-200 p-5 md:p-6 animate-slide-up" style={{animationDelay: '0.1s'}}>
                <h2 className="text-[10px] md:text-xs font-black text-slate-400 uppercase tracking-widest mb-5 flex items-center gap-2"><Receipt size={14}/> Bill Details</h2>
                <div className="space-y-4 mb-6">
                  {cartArray.map((c: any) => (
                    <div key={c.item.id} className="flex justify-between items-start text-xs md:text-sm font-bold text-slate-800">
                      <span className="flex items-start gap-2">
                        <div className="mt-0.5">{c.item.isVeg ? <VegMark /> : <NonVegMark />}</div>
                        <span><span className="text-emerald-500 mr-2">{c.quantity}x</span> {c.item.name}</span>
                      </span>
                      <span className="font-black">₹{c.pricePaid * c.quantity}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-5 border-t border-dashed border-slate-200 space-y-3">
                  <div className="flex justify-between text-xs font-bold text-slate-500"><span>Item Total</span><span>₹{cartSubtotal}</span></div>
                  {taxBreakdown.map((tax: any, idx: number) => (
                    <div key={idx} className="flex justify-between text-xs font-bold text-slate-500"><span>{tax.name} ({tax.rate}%)</span><span>₹{tax.amount}</span></div>
                  ))}
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-xs font-black text-emerald-600 bg-emerald-50 p-2 rounded-lg border border-emerald-100"><span>Coupon Discount</span><span>-₹{discountAmount}</span></div>
                  )}
                </div>
                
                <div className="flex justify-between items-center pt-5 border-t border-slate-200 mt-5">
                  <span className="font-black text-slate-900 text-sm md:text-base uppercase tracking-widest">To Pay</span>
                  <span className="font-black text-slate-900 text-2xl md:text-3xl tracking-tight">₹{grandTotal}</span>
                </div>
              </div>

              <div className="space-y-3 animate-slide-up" style={{animationDelay: '0.15s'}}>
                <h2 className="text-[10px] md:text-xs font-black text-slate-400 uppercase tracking-widest pl-2">Select Payment Method</h2>
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => setPaymentMethod("UPI")} className={`p-4 md:p-5 rounded-[1.5rem] flex flex-col items-center gap-2 border-2 transition-all active:scale-95 ${paymentMethod === "UPI" ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-md' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                    <CreditCard size={24} className={paymentMethod === "UPI" ? 'text-blue-500' : 'text-slate-400'} />
                    <span className="text-[10px] font-black uppercase tracking-widest">UPI / QR</span>
                  </button>
                  <button onClick={() => setPaymentMethod("CASH")} className={`p-4 md:p-5 rounded-[1.5rem] flex flex-col items-center gap-2 border-2 transition-all active:scale-95 ${paymentMethod === "CASH" ? 'bg-emerald-50 border-emerald-500 text-emerald-700 shadow-md' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                    <Banknote size={24} className={paymentMethod === "CASH" ? 'text-emerald-500' : 'text-slate-400'} />
                    <span className="text-[10px] font-black uppercase tracking-widest">Pay Cash</span>
                  </button>
                </div>
              </div>

              {paymentMethod === "UPI" && (
                <div className="bg-white rounded-[1.5rem] shadow-sm border border-slate-200 p-6 flex flex-col items-center text-center animate-fade-in">
                  <div className="p-4 bg-white border border-slate-100 rounded-3xl mb-4 shadow-sm inline-block"><QRCodeSVG value={`upi://pay?pa=${hotelInfo?.upiId || 'test@ybl'}&pn=${encodeURIComponent(hotelInfo?.name || 'Restaurant')}&am=${grandTotal}&cu=INR`} size={160} /></div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest flex items-center gap-1"><ShieldCheck size={14}/> Secure UPI Payment</p>
                </div>
              )}
            </div>
          </div>

          <div className="absolute bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-slate-200 p-4 pb-safe z-50 w-full shadow-[0_-10px_30px_rgba(0,0,0,0.08)]">
            <div className="max-w-2xl mx-auto">
              <button onClick={processFinalOrder} disabled={isProcessingPayment} className="w-full bg-slate-900 text-white font-black py-4.5 rounded-[1.25rem] active:scale-95 transition-transform disabled:opacity-70 shadow-xl shadow-slate-900/20 flex justify-between items-center px-6 border border-slate-800">
                <div className="flex flex-col text-left">
                  <span className="text-base md:text-lg tracking-tight">₹{grandTotal}</span>
                  <span className="text-[9px] md:text-[10px] uppercase tracking-widest text-slate-400">Total Amount</span>
                </div>
                <span className="text-[11px] md:text-xs uppercase tracking-widest flex items-center gap-1">{isProcessingPayment ? "Processing..." : "Place Order"} <ChevronRight size={16}/></span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUCCESS SCREEN */}
      {customer && checkoutPhase === "SUCCESS" && (
        <div className="h-[100dvh] w-full bg-slate-50 flex flex-col items-center justify-center p-6 text-center animate-fade-in relative z-50 overflow-hidden">
          <div className="w-full max-w-2xl mx-auto relative z-10 flex flex-col items-center">
            <div className="w-24 h-24 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center mb-6 border border-emerald-200 shadow-inner"><CheckCircle2 size={48} /></div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">Order Placed!</h1>
            <p className="text-slate-500 font-bold text-xs mt-4 bg-white px-6 py-3 rounded-xl border border-slate-200 shadow-sm uppercase tracking-widest">Table {tableNumber} • Kitchen Notified</p>
            
            <div className="w-full max-w-sm bg-gradient-to-br from-indigo-500 to-teal-600 rounded-[2.5rem] p-10 mt-12 shadow-2xl relative overflow-hidden text-left border border-white/20">
              <Camera className="absolute -right-6 -top-6 text-white/10" size={160}/>
              <h2 className="text-2xl font-black text-white mb-2 relative z-10 leading-tight">Flex your food!</h2>
              <p className="text-white/80 text-[11px] font-medium mb-8 relative z-10">Snap a pic with our filter.</p>
              <button onClick={() => fileInputRef.current?.click()} className="w-full bg-white text-indigo-600 py-4 rounded-2xl font-black active:scale-95 transition-transform text-[11px] uppercase tracking-widest shadow-xl flex justify-center items-center gap-2 relative z-10">
                <Camera size={18}/> Take Selfie
              </button>
              <input type="file" accept="image/*" capture="user" ref={fileInputRef} className="hidden" onChange={handleSelfieCapture} />
            </div>

            <button onClick={() => setCheckoutPhase("IDLE")} className="mt-12 text-slate-400 font-black text-[11px] uppercase tracking-widest border-b-2 border-transparent hover:border-slate-400 pb-1 transition-all">Return to Menu</button>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { display: none; } 
        .pb-safe { padding-bottom: env(safe-area-inset-bottom, 20px); }
        .animate-fade-in { animation: fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; } 
        .animate-fade-in-up { animation: fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-slide-up { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; } 
        .animate-slide-down { animation: slideDown 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; } 
        .animate-marquee { display: inline-block; animation: marquee 15s linear infinite; }
        .animate-gradient { animation: gradientBG 4s ease infinite; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } } 
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideUp { from { transform: translateY(30px); opacity: 0; } to { transform: translateY(0); opacity: 1; } } 
        @keyframes slideDown { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } } 
        @keyframes marquee { 0% { transform: translateX(100%); } 100% { transform: translateX(-100%); } }
        @keyframes gradientBG { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
      `}} />
    </div>
  );
}

// --- SUB COMPONENTS ---
const VegMark = () => (
  <div className="w-3 h-3 md:w-3.5 md:h-3.5 border-[1.5px] border-emerald-500 flex items-center justify-center p-[1px] md:p-[2px] rounded-[3px] bg-white shadow-sm shrink-0"><div className="w-full h-full bg-emerald-500 rounded-[1px]"></div></div>
);

const NonVegMark = () => (
  <div className="w-3 h-3 md:w-3.5 md:h-3.5 border-[1.5px] border-rose-500 flex items-center justify-center p-[1px] md:p-[2px] rounded-[3px] bg-white shadow-sm shrink-0"><div className="w-full h-full bg-rose-500 rounded-[1px]"></div></div>
);

function SquareItemCard({ item, cart, addToCart, removeFromCart, currentPrice, originalPrice, themePrimary, isCombo = false }: any) {
  if (!item.isAvailable) return null;

  return (
    <div className={`bg-white p-2 rounded-[1rem] flex flex-col gap-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-lg w-full overflow-hidden transition-all active:scale-[0.98] ${isCombo ? 'border-2 border-purple-300 bg-gradient-to-b from-purple-50/50 to-white' : 'border border-slate-100 hover:border-slate-200'}`}>
      
      {/* Badges */}
      {item.promotionLabel && item.promotionLabel !== 'Combo Deal' && <div className="absolute top-0 right-0 bg-gradient-to-l from-blue-600 to-indigo-600 text-white text-[6px] md:text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-bl-lg z-20 shadow-md">{item.promotionLabel}</div>}
      {isCombo && <div className="absolute top-0 right-0 bg-gradient-to-l from-purple-600 to-rose-500 text-white text-[6px] md:text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-bl-lg z-20 shadow-md">Combo</div>}
      {item.isHero && <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-500 to-orange-500 text-white text-[6px] md:text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-bl-lg z-20 shadow-md flex items-center gap-1"><Star size={6} className="fill-white"/> Hero</div>}

      <div className={`w-full h-16 md:h-20 rounded-[0.8rem] overflow-hidden shrink-0 relative ${isCombo ? 'bg-purple-100/50 border border-purple-100' : 'bg-slate-50 border border-slate-50'}`}>
        {item.imageUrl ? <img src={item.imageUrl} loading="lazy" className="w-full h-full object-cover" alt={item.name} /> : <div className="w-full h-full flex items-center justify-center text-xl opacity-10">🍽️</div>}
        <div className="absolute top-1 left-1 bg-white/80 p-0.5 rounded backdrop-blur-sm">{item.isVeg ? <VegMark /> : <NonVegMark />}</div>
      </div>
      
      <div className="flex-1 flex flex-col justify-between">
        <div>
          <h3 className={`font-black text-[10px] md:text-[12px] leading-tight line-clamp-2 ${isCombo ? 'text-purple-950' : 'text-slate-800'}`}>{item.name}</h3>
          
          {/* 🚨 VISUAL COMBO TAGS */}
          {isCombo && item.promotionText && (
            <div className="mt-1 flex flex-wrap gap-0.5">
               {item.promotionText.replace("Includes: ", "").split(" + ").map((add: string, idx: number) => {
                 if (!add.trim()) return null;
                 return (
                    <span key={idx} className="bg-purple-100/80 border border-purple-200 text-purple-800 text-[7px] md:text-[8px] font-black uppercase tracking-widest px-1 py-0.5 rounded leading-none whitespace-nowrap">
                       {add.trim()}
                    </span>
                 );
               })}
            </div>
          )}
        </div>
        
        <div className={`flex flex-col gap-1.5 mt-2 pt-1.5 ${isCombo ? 'border-t border-purple-100/50' : 'border-t border-slate-50'}`}>
          <div className="flex items-end gap-1">
            <span className={`font-black text-[13px] md:text-[15px] leading-none ${isCombo ? 'text-purple-700' : 'text-slate-900'}`}>₹{currentPrice}</span>
            {/* 🚨 MASSIVE RED CROSSED PRICE FOR COMBOS */}
            {originalPrice && <span className={`text-[8px] md:text-[9px] line-through font-black leading-none mb-[1px] ${isCombo ? 'text-rose-500' : 'text-slate-400'}`}>₹{originalPrice}</span>}
          </div>
          <div className="w-full"><CartControls item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} themePrimary={isCombo ? 'text-purple-600' : themePrimary} isDark={false} /></div>
        </div>
      </div>
    </div>
  );
}

function CartControls({ item, cart, addToCart, removeFromCart, themePrimary, isDark = false }: any) {
  const safeCart = cart || {};
  return safeCart[item.id] ? (
    <div className={`flex items-center rounded-lg overflow-hidden h-[24px] md:h-[28px] w-full ${isDark ? 'bg-white/10 border border-white/20 text-white' : 'bg-slate-50 border border-slate-200 text-slate-700 shadow-inner'}`}>
      <button onClick={() => removeFromCart(item.id)} className={`flex-1 h-full flex items-center justify-center font-black text-sm transition-colors ${isDark ? 'hover:bg-white/20 active:bg-white/30' : 'hover:bg-slate-200 active:bg-slate-300'}`}>-</button>
      <span className={`w-6 text-center font-black text-[10px] md:text-[11px] ${isDark ? 'text-white' : themePrimary}`}>{safeCart[item.id].quantity}</span>
      <button onClick={() => addToCart(item)} className={`flex-1 h-full flex items-center justify-center font-black text-sm transition-colors ${isDark ? 'hover:bg-white/20 active:bg-white/30' : 'hover:bg-slate-200 active:bg-slate-300'}`}>+</button>
    </div>
  ) : (
    <button onClick={() => addToCart(item)} className={`w-full h-[24px] md:h-[28px] font-black text-[9px] md:text-[10px] rounded-lg active:scale-95 transition-all uppercase tracking-widest ${isDark ? 'bg-white text-slate-900 shadow-md' : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300 shadow-sm'}`}>
      ADD
    </button>
  );
}