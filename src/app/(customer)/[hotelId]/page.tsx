"use client";

import React, { useState, useEffect, useRef } from "react";
import { useSearchParams, useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { Search, ShoppingCart, User, ArrowLeft, CheckCircle2, Camera, X, Sparkles, ChefHat, Clock, CreditCard, Banknote, MapPin, Receipt, ChevronDown, ChevronUp, Flame, ChevronRight, Ticket, ShieldCheck } from "lucide-react";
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
  
  // LAZY LOAD STATE
  const [categories, setCategories] = useState<any[]>([]);
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [itemsCache, setItemsCache] = useState<Record<string, any[]>>({});
  const [isFetchingItems, setIsFetchingItems] = useState<boolean>(false);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  // Pagination & Orders
  const [pastOrders, setPastOrders] = useState<any[]>([]);
  const [orderPage, setOrderPage] = useState<number>(1);
  const [hasMoreOrders, setHasMoreOrders] = useState<boolean>(false);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [customerStats, setCustomerStats] = useState<{ visits: number; spent: number }>({ visits: 0, spent: 0 });
  
  // Cart & Checkout
  const [cart, setCart] = useState<any>({});
  const [checkoutPhase, setCheckoutPhase] = useState<string>("IDLE");
  const [paymentMethod, setPaymentMethod] = useState<string>("UPI"); 
  const [isProcessingPayment, setIsProcessingPayment] = useState<boolean>(false);
  const [receiptData, setReceiptData] = useState<any>(null);
  
  // Snap & Auth
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selfieUrl, setSelfieUrl] = useState<string | null>(null);
  const [isGeneratingSnap, setIsGeneratingSnap] = useState<boolean>(false);
  const [authStep, setAuthStep] = useState<string>("PHONE"); 
  const [phone, setPhone] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [otp, setOtp] = useState<string>("");
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);

  // 1. Initial Boot: Fetch Categories ONLY
  useEffect(() => {
    if (!hotelId) return;
    const storedCustomer = localStorage.getItem(`customer_session_${hotelId}`);
    if (storedCustomer) setCustomer(JSON.parse(storedCustomer));

    const fetchAppConfig = async () => {
      try {
        const cCat = sessionStorage.getItem(`cat_cache_${hotelId}`);
        const cMkt = sessionStorage.getItem(`mkt_cache_${hotelId}`);
        const cHotel = sessionStorage.getItem(`hotel_cache_${hotelId}`);

        if (cCat && cMkt && cHotel) {
          const parsedCats = JSON.parse(cCat);
          setCategories(parsedCats);
          if (parsedCats.length > 0) setActiveCategoryId(parsedCats[0].id);
          setMarketing(JSON.parse(cMkt));
          setHotelInfo(JSON.parse(cHotel));
          setIsLoading(false); 
        }

        const now = Date.now();
        const [catRes, mktRes, hotelRes] = await Promise.all([
          fetch(`${BACKEND_URL}/api/admin/categories?hotelId=${hotelId}&_t=${now}`, { cache: 'no-store' }),
          fetch(`${BACKEND_URL}/api/marketing?hotelId=${hotelId}&_t=${now}`, { cache: 'no-store' }),
          fetch(`${BACKEND_URL}/api/hotel?hotelId=${hotelId}&_t=${now}`, { cache: 'no-store' })
        ]);
        
        if (catRes.ok) {
          const freshCategories = await catRes.json();
          setCategories(freshCategories || []);
          if (!activeCategoryId && freshCategories.length > 0) setActiveCategoryId(freshCategories[0].id);
          sessionStorage.setItem(`cat_cache_${hotelId}`, JSON.stringify(freshCategories || [])); 
        }
        if (mktRes.ok) {
          const freshMkt = await mktRes.json();
          setMarketing(freshMkt);
          sessionStorage.setItem(`mkt_cache_${hotelId}`, JSON.stringify(freshMkt));
        }
        if (hotelRes.ok) {
          const freshHotel = await hotelRes.json();
          setHotelInfo(freshHotel);
          sessionStorage.setItem(`hotel_cache_${hotelId}`, JSON.stringify(freshHotel));
        }
      } catch (error) { } finally { setIsLoading(false); }
    };
    fetchAppConfig();
  }, [hotelId]);

  // 2. LAZY LOAD ITEMS WHEN CATEGORY IS CLICKED
  useEffect(() => {
    if (!activeCategoryId) return;
    if (itemsCache[activeCategoryId]) return; 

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

  // Background Menu Sync (Prevents adding sold out items)
  useEffect(() => {
    const silentCartSync = async () => {
      if (!hotelId || Object.keys(cart).length === 0) return;
      try {
        const res = await fetch(`${BACKEND_URL}/api/menu?hotelId=${hotelId}&_t=${Date.now()}`);
        if (res.ok) {
          const allData = await res.json();
          const allFreshItems = allData.flatMap((c: any) => c.items);
          
          setCart((prevCart: any) => {
            const newCart = { ...prevCart };
            let cartModified = false;
            let soldOutNames: string[] = [];
            
            Object.keys(newCart).forEach(itemId => {
              const freshItem = allFreshItems.find((i: any) => i.id === itemId);
              if (!freshItem || freshItem.isAvailable === false) {
                soldOutNames.push(newCart[itemId].item.name);
                delete newCart[itemId];
                cartModified = true;
              }
            });

            if (cartModified) alert(`Oops! The following items just sold out: \n\n${soldOutNames.join(", ")}`);
            return cartModified ? newCart : prevCart;
          });
        }
      } catch (e) {}
    };

    const handleVisibilityChange = () => { if (document.visibilityState === 'visible') silentCartSync(); };
    window.addEventListener("visibilitychange", handleVisibilityChange);
    return () => window.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [hotelId, cart]);

  // Fetch Orders
  const fetchMyOrders = async (pageToLoad: number = 1, isAppending: boolean = false) => {
    if (!customer?.id || !hotelId) return;
    if (isAppending) setIsLoadingMore(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/orders?customerId=${customer.id}&hotelId=${hotelId}&page=${pageToLoad}&limit=5`, { cache: 'no-store' });
      const data = await res.json();
      if (data && data.orders) {
        if (isAppending) setPastOrders(prev => [...prev, ...data.orders]);
        else setPastOrders(data.orders);
        setHasMoreOrders(data.hasMore);
        setCustomerStats({ visits: data.totalVisits || 0, spent: data.totalSpent || 0 });
        setOrderPage(pageToLoad);
      }
    } catch (err) {}
    setIsLoadingMore(false);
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
        setTimeout(() => fetchMyOrders(1, false), 500); 
      } else alert("Invalid OTP.");
    } catch(err) {}
    setIsAuthenticating(false);
  };

  // --- CART MATH ---
  const safeCart = cart || {};
  const cartArray = Object.values(safeCart);
  const totalItems: number = cartArray.reduce((sum: number, item: any) => sum + (item?.quantity || 0), 0);
  const cartSubtotal: number = cartArray.reduce((sum: number, item: any) => sum + ((item?.pricePaid || 0) * (item?.quantity || 0)), 0);
  
  const isFlashDealLive = (): boolean => {
    if (!marketing?.settings?.flashDealActive || !marketing?.settings?.flashDealStartTime) return false;
    const now = new Date();
    const currentMins = now.getHours() * 60 + now.getMinutes();
    const [sH, sM] = marketing.settings.flashDealStartTime.split(':').map(Number);
    const [eH, eM] = marketing.settings.flashDealEndTime.split(':').map(Number);
    return currentMins >= (sH * 60 + sM) && currentMins <= (eH * 60 + eM);
  };

  const getDisplayPrice = (item: any): number => {
    if (!item) return 0;
    if (item.discountPrice) return parseFloat(item.discountPrice);
    if (isFlashDealLive() && marketing?.settings?.flashDealDiscount) return Math.floor(item.price - (item.price * (marketing.settings.flashDealDiscount / 100)));
    return item.price || 0;
  };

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

  const grandTotal: number = cartSubtotal + totalTaxAmount;

  // --- FINAL PAYMENT ---
  const processFinalOrder = async () => {
    setIsProcessingPayment(true);
    try {
       const res = await fetch(`${BACKEND_URL}/api/menu?hotelId=${hotelId}&_t=${Date.now()}`);
       if (res.ok) {
         const fullMenu = await res.json();
         const allFreshItems = fullMenu.flatMap((c: any) => c.items);
         let hasSoldOutItem = false;
         Object.keys(safeCart).forEach(itemId => {
            const freshItem = allFreshItems.find((i: any) => i.id === itemId);
            if (!freshItem || freshItem.isAvailable === false) hasSoldOutItem = true;
         });
         if (hasSoldOutItem) {
            alert("Order failed! An item in your cart just sold out.");
            setIsProcessingPayment(false); setCheckoutPhase("IDLE"); window.dispatchEvent(new Event("visibilitychange"));
            return;
         }
       }
    } catch(e) {}

    const orderItems = Object.entries(safeCart).map(([menuItemId, cartItem]: [string, any]) => ({ menuItemId, quantity: cartItem.quantity }));
    await fetch(`${BACKEND_URL}/api/orders`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hotelId, tableNumber, items: orderItems, totalAmount: grandTotal, customerId: customer.id, paymentMethod })
    });

    await fetchMyOrders(1, false);
    setReceiptData({ items: cartArray, subtotal: cartSubtotal, taxBreakdown, total: grandTotal, date: new Date(), paymentMethod });
    setCart({}); setIsProcessingPayment(false); setCheckoutPhase("SUCCESS");
  };

  // --- FILTER ENGINE ---
  const activeCategoryItems = itemsCache[activeCategoryId || ""] || [];
  
  const filteredActiveItems = activeCategoryItems.filter((item: any) => {
    if (!item || !item.isAvailable) return false;
    if (dietaryMode === "VEG" && !item.isVeg) return false;
    if (dietaryMode === "NON_VEG" && item.isVeg) return false;
    if (searchQuery && !item?.name?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const activeCategoryData = categories.find(c => c.id === activeCategoryId);
  const allLoadedItems = Object.values(itemsCache).flat();
  const topPicks = allLoadedItems.filter(i => (i.isHero || i.promotionLabel) && i.isAvailable);

  const toggleCategoryExpand = () => {
    if (!activeCategoryId) return;
    setExpandedCategories(prev => ({ ...prev, [activeCategoryId]: !prev[activeCategoryId] }));
  };

  const handleSelfieCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setSelfieUrl(URL.createObjectURL(file));
  };
  const shareSnap = async () => {
    if (navigator.share) { try { await navigator.share({ title: 'My Meal', text: 'Eating good!', url: selfieUrl || '' }); } catch (err) {} }
  };

  const themePrimary = dietaryMode === "NON_VEG" ? "text-rose-600" : dietaryMode === "VEG" ? "text-emerald-600" : "text-amber-600";
  const themeBg = dietaryMode === "NON_VEG" ? "bg-rose-600" : dietaryMode === "VEG" ? "bg-emerald-600" : "bg-amber-600";

  if (isLoading) return (
    <div className="h-[100dvh] w-full flex flex-col items-center justify-center bg-slate-50 print:hidden overflow-hidden">
      <div className="w-10 h-10 border-4 border-slate-200 border-t-amber-500 rounded-full animate-spin"></div>
    </div>
  );

  return (
    // 🚨 ROOT WRAPPER: Fully stretches to any screen, strict hidden overflow to prevent gaps
    <div className="print:hidden h-[100dvh] w-full bg-slate-50 text-slate-800 font-sans relative overflow-hidden flex flex-col selection:bg-amber-200">
      
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-400/10 rounded-full blur-[100px] pointer-events-none mix-blend-multiply"></div>
      
      {/* LOGIN SCREEN */}
      {!customer && (
        <div className="flex-1 flex flex-col items-center justify-center p-4 relative z-10 w-full">
          <div className="bg-white p-6 rounded-[2rem] shadow-xl w-full max-w-sm border border-slate-100 animate-fade-in-up">
            <div className="text-center mb-6">
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">{hotelInfo?.name || "Welcome"}</h1>
              <p className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1 mt-1"><MapPin size={10}/> {hotelInfo?.address || "Dine-In App"}</p>
            </div>
            {authStep === "PHONE" ? (
              <form onSubmit={handleSendOTP} className="space-y-4">
                <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 font-bold text-slate-800 text-xs focus:border-amber-500 outline-none transition-all" placeholder="Your Name" />
                <div className="flex rounded-xl overflow-hidden border border-slate-100 bg-slate-50 focus-within:border-amber-500 transition-all">
                  <span className="bg-slate-100 px-3 py-3 font-black text-slate-400 text-xs flex items-center">+91</span>
                  <input type="tel" maxLength={10} required value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} className="w-full bg-transparent px-3 py-3 font-black text-slate-800 outline-none tracking-widest text-xs" placeholder="Mobile Number"/>
                </div>
                <button type="submit" disabled={isAuthenticating} className="w-full mt-2 bg-slate-900 text-white font-black py-3.5 rounded-xl text-[10px] uppercase tracking-widest active:scale-95 transition-transform disabled:opacity-70">
                  {isAuthenticating ? "Sending..." : "Enter Menu ➔"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOTP} className="space-y-4 animate-fade-in">
                <p className="text-[10px] font-bold text-slate-500 text-center mb-2">OTP sent to <span className="text-amber-600">+91 {phone}</span></p>
                <input type="text" maxLength={4} required value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-center text-xl font-black tracking-[0.5em] outline-none focus:border-amber-500 transition-all" placeholder="0000" />
                <button type="submit" disabled={isAuthenticating} className="w-full bg-amber-500 text-white font-black py-3.5 rounded-xl text-[10px] uppercase tracking-widest active:scale-95 transition-transform disabled:opacity-70">
                  {isAuthenticating ? "Verifying..." : "Unlock Menu"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MAIN APP SHELL */}
      {customer && checkoutPhase === "IDLE" && (
        <div className="flex flex-col flex-1 overflow-hidden w-full relative animate-fade-in z-10">
          
          {/* Universal Top Header */}
          <div className="bg-white px-4 md:px-6 py-3 flex justify-between items-center z-20 border-b border-slate-100 shadow-sm shrink-0 w-full">
            <div className="flex flex-col">
              <h1 className="text-base md:text-xl font-black tracking-tight text-slate-900 leading-none truncate max-w-[200px] md:max-w-md">{hotelInfo?.name || "Menu"}</h1>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <p className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-400">Table {tableNumber || "Scan QR"}</p>
              </div>
            </div>
            <div className="flex gap-2 md:gap-4 items-center">
              <div className="hidden lg:flex bg-slate-100 p-1 rounded-full border border-slate-200 mr-2">
                <button onClick={() => setActiveTab("MENU")} className={`px-5 py-1.5 rounded-full text-xs font-black transition-all ${activeTab === "MENU" ? "bg-white shadow-sm text-slate-900" : "text-slate-500"}`}>Menu</button>
                <button onClick={() => setActiveTab("PAST_ORDERS")} className={`px-5 py-1.5 rounded-full text-xs font-black transition-all ${activeTab === "PAST_ORDERS" ? "bg-white shadow-sm text-slate-900" : "text-slate-500"}`}>Orders</button>
              </div>
              <button onClick={() => setIsSearchOpen(!isSearchOpen)} className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-100 transition-colors"><Search size={16} /></button>
              <button onClick={() => setActiveTab(activeTab === "PAST_ORDERS" ? "MENU" : "PAST_ORDERS")} className="w-8 h-8 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-600 lg:hidden"><User size={14} /></button>
            </div>
          </div>

          {/* Search Dropdown */}
          {isSearchOpen && (
            <div className="px-4 py-3 bg-white border-b border-slate-100 shrink-0 z-10 animate-fade-in w-full flex justify-center">
              <input type="text" placeholder={`Search in ${activeCategoryData?.name || 'menu'}...`} autoFocus value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full max-w-[1600px] bg-slate-50 border border-slate-200 rounded-lg py-2 px-4 text-xs font-bold focus:outline-none focus:border-amber-500 transition-all shadow-inner" />
            </div>
          )}

          {/* 🚨 THE RESPONSIVE WORKSPACE WRAPPER */}
          <div className="flex flex-1 overflow-hidden w-full max-w-[1600px] mx-auto relative bg-white lg:shadow-xl lg:border-x border-slate-200">
            
            {activeTab === "MENU" ? (
              <div className="flex flex-col flex-1 overflow-hidden w-full">
                
                {/* Horizontal Toggles */}
                <div className="flex items-center justify-between px-3 md:px-5 py-2 bg-white border-b border-slate-100 shrink-0">
                  <div className="flex bg-slate-50 p-1 rounded-md border border-slate-100">
                    <button onClick={() => setDietaryMode("ALL")} className={`px-3 md:px-5 py-1 rounded text-[9px] md:text-[10px] font-black transition-all ${dietaryMode === "ALL" ? 'bg-white shadow-sm text-slate-800' : 'text-slate-400'}`}>ALL</button>
                    <button onClick={() => setDietaryMode("VEG")} className={`px-3 md:px-5 py-1 rounded text-[9px] md:text-[10px] font-black transition-all ${dietaryMode === "VEG" ? 'bg-emerald-50 text-emerald-700' : 'text-slate-400'}`}>VEG</button>
                    <button onClick={() => setDietaryMode("NON_VEG")} className={`px-3 md:px-5 py-1 rounded text-[9px] md:text-[10px] font-black transition-all ${dietaryMode === "NON_VEG" ? 'bg-rose-50 text-rose-700' : 'text-slate-400'}`}>NON-VEG</button>
                  </div>
                  {marketing?.loyalty?.isActive && (
                    <button onClick={() => setIsVipModalOpen(true)} className="flex items-center gap-1 bg-amber-50 text-amber-700 text-[9px] font-black uppercase px-2 py-1 rounded border border-amber-200"><Sparkles size={10}/> <span className="hidden md:inline">VIP</span></button>
                  )}
                </div>

                {/* Trending (Mobile & Desktop) */}
                {!searchQuery && topPicks.length > 0 && (
                  <div className="bg-slate-50/50 py-3 md:py-4 border-b border-slate-100 shrink-0">
                    <h2 className="px-3 md:px-5 text-[10px] md:text-xs font-black text-slate-500 uppercase tracking-widest flex items-center gap-1.5 mb-2"><Flame size={14} className="text-amber-500"/> Trending Now</h2>
                    <div className="flex overflow-x-auto gap-3 md:gap-4 px-3 md:px-5 pb-1 snap-x custom-scrollbar">
                      {topPicks.map((item: any) => (
                        <div key={item.id} className="snap-start shrink-0 w-32 md:w-40 bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition-all">
                          <div className="h-20 md:h-24 bg-slate-100 relative">
                            {item.imageUrl ? <img src={item.imageUrl} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center opacity-10">🍽️</div>}
                            <div className="absolute top-1 left-1 md:top-2 md:left-2">{item.isVeg ? <VegMark /> : <NonVegMark />}</div>
                          </div>
                          <div className="p-2 md:p-3 flex flex-col flex-1 justify-between">
                            <h3 className="text-[10px] md:text-xs font-black leading-tight text-slate-800 line-clamp-1 mb-1">{item.name}</h3>
                            <div className="flex justify-between items-center">
                              <span className="text-[11px] md:text-sm font-black text-slate-900">₹{getDisplayPrice(item)}</span>
                              <div className="w-12 md:w-16"><CartControls item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} themePrimary={themePrimary} compact /></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* DUAL PANE MOBILE + DESKTOP LAYOUT */}
                <div className="flex flex-1 overflow-hidden bg-white relative w-full">
                  
                  {/* Left Side: Category Sidebar (Responsive Width) */}
                  {!searchQuery && (
                    <div className="w-[75px] lg:w-[240px] bg-slate-50/50 border-r border-slate-100 overflow-y-auto shrink-0 pb-24 lg:pb-8 custom-scrollbar relative z-10">
                      {categories.map((c: any) => (
                        <button 
                          key={c.id} 
                          onClick={() => setActiveCategoryId(c.id)}
                          className={`w-full p-2.5 lg:p-4 flex lg:flex-row flex-col items-center lg:justify-start justify-center gap-2 lg:gap-3 border-b border-slate-100/50 transition-colors relative ${activeCategoryId === c.id ? 'bg-white' : 'hover:bg-slate-100'}`}
                        >
                          {activeCategoryId === c.id && <div className={`absolute left-0 top-0 bottom-0 w-1 lg:w-1.5 ${themeBg} rounded-r-md`}></div>}
                          
                          <div className={`w-8 h-8 lg:w-10 lg:h-10 rounded-full flex items-center justify-center text-xs lg:text-sm shrink-0 shadow-sm border ${activeCategoryId === c.id ? 'bg-white border-slate-200 font-black' : 'bg-slate-100 border-transparent text-slate-400 font-bold'}`}>
                            {c.name.charAt(0).toUpperCase()}
                          </div>
                          
                          {/* Mobile Text */}
                          <span className={`lg:hidden text-[9px] text-center leading-tight ${activeCategoryId === c.id ? 'font-black text-slate-900' : 'font-bold text-slate-500'}`}>{c.name}</span>
                          
                          {/* Desktop Text */}
                          <span className={`hidden lg:block text-left text-sm flex-1 ${activeCategoryId === c.id ? 'font-black text-slate-900' : 'font-bold text-slate-500'}`}>{c.name}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Right Side: Items List (Responsive Grid) */}
                  <div className="flex-1 overflow-y-auto p-3 lg:p-6 pb-28 lg:pb-8 custom-scrollbar bg-white w-full">
                    {isFetchingItems ? (
                      <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2">
                         <div className="w-6 h-6 border-2 border-slate-200 border-t-amber-500 rounded-full animate-spin"></div>
                         <span className="text-[10px] font-black uppercase tracking-widest">Loading...</span>
                      </div>
                    ) : searchQuery ? (
                      <div className="space-y-3 w-full">
                        <h3 className="text-[10px] md:text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Search Results</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-3 md:gap-4">
                          {filteredActiveItems.length === 0 ? <p className="text-xs text-slate-400 font-bold text-center mt-10 col-span-full">No items found.</p> : 
                            filteredActiveItems.map((item: any) => <CompactItemCard key={item.id} item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} currentPrice={getDisplayPrice(item)} themePrimary={themePrimary} />)
                          }
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3 animate-fade-in w-full">
                        <h3 className="text-[11px] md:text-sm font-black text-slate-900 mb-2 lg:mb-4">{activeCategoryData?.name}</h3>
                        
                        {(() => {
                          const isExpanded = expandedCategories[activeCategoryId || ""];
                          const INITIAL_LIMIT = 15;
                          const visibleItems = isExpanded ? filteredActiveItems : filteredActiveItems.slice(0, INITIAL_LIMIT);
                          const hiddenCount = filteredActiveItems.length - INITIAL_LIMIT;

                          return (
                            <>
                              {visibleItems.length === 0 && <p className="text-xs text-slate-400 font-bold text-center mt-6">Empty category.</p>}
                              
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3 md:gap-4 w-full">
                                {visibleItems.map((item: any) => (
                                  <CompactItemCard key={item.id} item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} currentPrice={getDisplayPrice(item)} themePrimary={themePrimary} />
                                ))}
                              </div>

                              {hiddenCount > 0 && (
                                <button 
                                  onClick={toggleCategoryExpand} 
                                  className="w-full md:max-w-md mx-auto mt-4 py-3 bg-slate-50 border border-slate-200 text-slate-600 font-black text-[10px] md:text-xs uppercase tracking-widest rounded-xl flex items-center justify-center gap-1 active:scale-95 transition-all"
                                >
                                  {isExpanded ? <><ChevronUp size={14}/> Show Less</> : <><ChevronDown size={14}/> Show {hiddenCount} More</>}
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
            ) : (
              /* ORDERS TAB */
              <div className="flex-1 overflow-y-auto p-4 lg:p-8 bg-slate-50 custom-scrollbar pb-[100px] lg:pb-8 w-full">
                <div className="max-w-2xl mx-auto w-full">
                  <h2 className="text-sm lg:text-lg font-black text-slate-900 mb-4 flex items-center gap-2"><Receipt size={18}/> Past Orders</h2>
                  {pastOrders.length === 0 ? (
                    <p className="text-xs text-slate-400 font-bold text-center mt-10">No orders yet.</p>
                  ) : (
                    <div className="space-y-4">
                      {pastOrders.map((order: any) => (
                        <div key={order.id} className="bg-white p-4 lg:p-6 rounded-2xl shadow-sm border border-slate-100">
                          <div className="flex justify-between mb-3 border-b border-slate-50 pb-3">
                            <span className="text-[10px] lg:text-xs font-bold text-slate-400">{new Date(order.createdAt).toLocaleDateString('en-IN', {month:'short', day:'numeric', hour:'2-digit', minute:'2-digit'})}</span>
                            <span className="text-[9px] lg:text-[10px] font-black uppercase bg-slate-100 px-2 py-0.5 rounded text-slate-600">{order.status}</span>
                          </div>
                          <div className="space-y-2 mb-4">
                            {order.items?.map((oi: any) => (
                              <div key={oi.id} className="flex justify-between text-xs lg:text-sm text-slate-700 font-bold">
                                <span><span className="text-slate-400 mr-2">{oi.quantity}x</span> {oi.menuItem?.name}</span>
                                <span>₹{(oi.menuItem?.price || 0) * oi.quantity}</span>
                              </div>
                            ))}
                          </div>
                          <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                            <div className="flex flex-col">
                              <span className="text-[9px] lg:text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Paid</span>
                              <span className="text-sm lg:text-base font-black text-slate-900">₹{order.totalAmount}</span>
                            </div>
                            <button onClick={() => {
                              const newCart = {...cart};
                              if (order.items) order.items.forEach((oi: any) => { if(oi.menuItem?.isAvailable) newCart[oi.menuItem.id] = { item: oi.menuItem, pricePaid: oi.menuItem.price, quantity: (newCart[oi.menuItem.id]?.quantity || 0) + oi.quantity }; });
                              setCart(newCart); setActiveTab("MENU");
                            }} className="text-[9px] lg:text-[10px] font-black bg-amber-50 hover:bg-amber-100 text-amber-700 px-4 py-2 rounded-lg border border-amber-200 uppercase tracking-widest active:scale-95 transition-all">Reorder</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* DESKTOP FIXED CART RIGHT SIDEBAR */}
            <div className="hidden lg:flex w-[380px] shrink-0 bg-white border-l border-slate-200 flex-col h-full relative z-20">
              <div className="p-6 border-b border-slate-100 bg-slate-50/50">
                <h2 className="text-xl font-black text-slate-900 flex items-center gap-2"><ShoppingCart size={20}/> Your Table</h2>
                {tableNumber ? <p className="text-xs font-bold text-emerald-600 mt-1 uppercase tracking-widest">Table {tableNumber}</p> : <p className="text-xs font-bold text-rose-500 mt-1 uppercase tracking-widest">Please Scan QR</p>}
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
                {totalItems === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                    <ShoppingCart size={48} className="mb-4 text-slate-400" />
                    <p className="text-sm font-black text-slate-500">Your cart is empty</p>
                  </div>
                ) : (
                  cartArray.map((c: any) => (
                    <div key={c.item.id} className="flex justify-between items-start">
                      <div className="flex-1 pr-3">
                        <p className="text-sm font-black text-slate-800 leading-tight mb-1">{c.item.name}</p>
                        <p className="text-xs font-bold text-slate-500">₹{c.pricePaid}</p>
                      </div>
                      <div className="w-[85px] shrink-0">
                        <CartControls item={c.item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} themePrimary={themePrimary} />
                      </div>
                    </div>
                  ))
                )}
              </div>

              {totalItems > 0 && (
                <div className="p-6 bg-slate-50 border-t border-slate-200">
                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between text-xs font-bold text-slate-500">
                      <span>Subtotal</span><span>₹{cartSubtotal}</span>
                    </div>
                    {taxBreakdown.map((tax: any, idx: number) => (
                      <div key={idx} className="flex justify-between text-xs font-bold text-slate-500">
                        <span>{tax.name} ({tax.rate}%)</span><span>₹{tax.amount}</span>
                      </div>
                    ))}
                    <div className="flex justify-between text-base font-black text-slate-900 pt-2 border-t border-slate-200 mt-2">
                      <span>Total</span><span>₹{grandTotal}</span>
                    </div>
                  </div>
                  <button onClick={() => {
                    if (!tableNumber) return alert("Please scan QR on table to order.");
                    setCheckoutPhase("PAYMENT");
                  }} className="w-full bg-slate-900 hover:bg-slate-800 text-white font-black py-4 rounded-xl shadow-lg active:scale-95 transition-all text-xs uppercase tracking-widest flex justify-center items-center gap-2">
                    Checkout ➔
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* MOBILE FLOATING CART BAR */}
          {totalItems > 0 && activeTab === "MENU" && (
            <div className="lg:hidden fixed bottom-[70px] left-4 right-4 z-40 animate-slide-up max-w-[calc(448px-32px)] mx-auto">
              <div className={`flex justify-between items-center ${themeBg} text-white p-3 rounded-2xl shadow-xl backdrop-blur-md border border-white/20`}>
                <div className="flex flex-col pl-2">
                  <span className="text-[10px] font-bold uppercase tracking-widest opacity-90">{totalItems} Item{totalItems > 1 ? 's' : ''}</span>
                  <span className="text-sm font-black tracking-tight">₹{grandTotal}</span>
                </div>
                <button onClick={() => {
                  if (!tableNumber) return alert("Please scan QR on table to order.");
                  setCheckoutPhase("PAYMENT");
                }} className="bg-white/20 hover:bg-white/30 text-white px-5 py-2.5 rounded-xl font-black text-[10px] active:scale-95 transition-all tracking-widest uppercase flex items-center gap-1 shadow-sm">
                  View Cart <ChevronRight size={14}/>
                </button>
              </div>
            </div>
          )}

          {/* MOBILE BOTTOM NAV */}
          <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-xl border-t border-slate-200 pb-safe pt-1 z-50 w-full shadow-[0_-5px_20px_rgba(0,0,0,0.03)]">
            <div className="flex justify-around px-2 pb-1 max-w-md mx-auto">
              <button onClick={() => setActiveTab("MENU")} className={`flex flex-col items-center gap-1 p-2 w-1/2 rounded-xl transition-all ${activeTab === "MENU" ? themePrimary : "text-slate-400 hover:bg-slate-50"}`}>
                <span className={`text-xl transition-transform ${activeTab === "MENU" && "scale-110 -translate-y-1"}`}>🍽️</span><span className="text-[9px] font-black uppercase tracking-widest">Menu</span>
              </button>
              <button onClick={() => setActiveTab("PAST_ORDERS")} className={`flex flex-col items-center gap-1 p-2 w-1/2 rounded-xl transition-all ${activeTab === "PAST_ORDERS" ? "text-slate-900" : "text-slate-400 hover:bg-slate-50"}`}>
                <span className={`text-xl transition-transform ${activeTab === "PAST_ORDERS" && "scale-110 -translate-y-1"}`}>🧾</span><span className="text-[9px] font-black uppercase tracking-widest">Orders</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 🚨 RESPONSIVE PREMIUM PAYMENT CHECKOUT SCREEN */}
      {customer && checkoutPhase === "PAYMENT" && (
        <div className="flex-1 flex flex-col w-full h-[100dvh] bg-slate-50 relative z-50 animate-fade-in overflow-hidden">
          
          <div className="p-4 md:p-6 bg-white border-b border-slate-200 flex items-center justify-center relative shadow-sm shrink-0 w-full">
            <button onClick={() => setCheckoutPhase("IDLE")} className="absolute left-4 md:left-6 w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-800 font-black active:scale-95 transition-all"><ArrowLeft size={18}/></button>
            <div className="flex flex-col text-center">
              <h1 className="text-base md:text-lg font-black text-slate-900 tracking-tight leading-none">Checkout</h1>
              <span className="text-[10px] md:text-xs font-bold text-slate-500 mt-1">{hotelInfo?.name || "Restaurant"}</span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto w-full custom-scrollbar">
            <div className="max-w-2xl mx-auto p-4 md:p-8 space-y-4 md:space-y-6 pb-[120px] md:pb-8">
              
              <div className="bg-white rounded-[1.5rem] shadow-sm border border-slate-200 p-5 md:p-6 animate-slide-up">
                <h2 className="text-[10px] md:text-xs font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2"><MapPin size={14}/> Dining Info</h2>
                <div className="flex justify-between items-center bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <div>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Table Number</p>
                    <p className="text-lg md:text-xl font-black text-slate-900">{tableNumber}</p>
                  </div>
                  <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center"><CheckCircle2 size={20}/></div>
                </div>
              </div>

              <div className="bg-white rounded-[1.5rem] shadow-sm border border-slate-200 p-5 md:p-6 animate-slide-up" style={{animationDelay: '0.05s'}}>
                <h2 className="text-[10px] md:text-xs font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2"><Receipt size={14}/> Bill Details</h2>
                <div className="space-y-3 mb-5">
                  {cartArray.map((c: any) => (
                    <div key={c.item.id} className="flex justify-between items-start text-xs md:text-sm font-bold text-slate-800">
                      <span className="flex items-start gap-2">
                        <div className="mt-0.5">{c.item.isVeg ? <VegMark /> : <NonVegMark />}</div>
                        <span><span className="text-amber-500 mr-1">{c.quantity}x</span> {c.item.name}</span>
                      </span>
                      <span>₹{c.pricePaid * c.quantity}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-dashed border-slate-200 space-y-2.5">
                  <div className="flex justify-between text-[11px] md:text-xs font-bold text-slate-500"><span>Item Total</span><span>₹{cartSubtotal}</span></div>
                  {taxBreakdown.map((tax: any, idx: number) => (
                    <div key={idx} className="flex justify-between text-[11px] md:text-xs font-bold text-slate-500"><span>{tax.name} ({tax.rate}%)</span><span>₹{tax.amount}</span></div>
                  ))}
                </div>
                
                <div className="flex justify-between items-center pt-4 border-t border-slate-200 mt-4">
                  <span className="font-black text-slate-900 text-sm md:text-base uppercase tracking-widest">To Pay</span>
                  <span className="font-black text-slate-900 text-xl md:text-2xl tracking-tight">₹{grandTotal}</span>
                </div>
              </div>

              <div className="bg-white rounded-[1.5rem] shadow-sm border border-slate-200 p-4 md:p-5 animate-slide-up flex items-center gap-3 cursor-not-allowed opacity-80" style={{animationDelay: '0.1s'}}>
                 <div className="w-10 h-10 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center shrink-0"><Ticket size={18}/></div>
                 <div className="flex-1">
                   <p className="text-xs md:text-sm font-black text-slate-800">Apply Coupon</p>
                   <p className="text-[9px] md:text-[10px] font-bold text-slate-500">No offers available currently</p>
                 </div>
                 <ChevronRight size={16} className="text-slate-300"/>
              </div>

              <div className="space-y-3 animate-slide-up" style={{animationDelay: '0.15s'}}>
                <h2 className="text-[10px] md:text-xs font-black text-slate-400 uppercase tracking-widest pl-2">Select Payment Method</h2>
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => setPaymentMethod("UPI")} className={`p-4 md:p-5 rounded-[1.25rem] flex flex-col items-center gap-2 border-2 transition-all active:scale-95 ${paymentMethod === "UPI" ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-sm' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                    <CreditCard size={24} className={paymentMethod === "UPI" ? 'text-blue-500' : 'text-slate-400'} />
                    <span className="text-[10px] font-black uppercase tracking-widest">UPI / QR</span>
                  </button>
                  <button onClick={() => setPaymentMethod("CASH")} className={`p-4 md:p-5 rounded-[1.25rem] flex flex-col items-center gap-2 border-2 transition-all active:scale-95 ${paymentMethod === "CASH" ? 'bg-emerald-50 border-emerald-500 text-emerald-700 shadow-sm' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                    <Banknote size={24} className={paymentMethod === "CASH" ? 'text-emerald-500' : 'text-slate-400'} />
                    <span className="text-[10px] font-black uppercase tracking-widest">Pay Cash</span>
                  </button>
                </div>
              </div>

              {paymentMethod === "UPI" && (
                <div className="bg-white rounded-[1.5rem] shadow-sm border border-slate-200 p-6 flex flex-col items-center text-center animate-fade-in">
                  <div className="p-3 bg-white border border-slate-100 rounded-2xl mb-3 shadow-sm inline-block"><QRCodeSVG value={`upi://pay?pa=${hotelInfo?.upiId || 'test@ybl'}&pn=${encodeURIComponent(hotelInfo?.name || 'Restaurant')}&am=${grandTotal}&cu=INR`} size={140} /></div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest flex items-center gap-1"><ShieldCheck size={12}/> Secure UPI Payment</p>
                </div>
              )}
            </div>
          </div>

          <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 pb-safe z-50 w-full shadow-[0_-10px_20px_rgba(0,0,0,0.05)]">
            <div className="max-w-2xl mx-auto">
              <button onClick={processFinalOrder} disabled={isProcessingPayment} className="w-full bg-slate-900 text-white font-black py-4 rounded-xl active:scale-95 transition-transform disabled:opacity-70 shadow-lg shadow-slate-900/20 flex justify-between items-center px-6">
                <div className="flex flex-col text-left">
                  <span className="text-sm md:text-base tracking-tight">₹{grandTotal}</span>
                  <span className="text-[9px] md:text-[10px] uppercase tracking-widest text-slate-300">Total</span>
                </div>
                <span className="text-xs md:text-sm uppercase tracking-widest flex items-center gap-1">{isProcessingPayment ? "Processing..." : "Place Order"} <ChevronRight size={14}/></span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUCCESS SCREEN */}
      {customer && checkoutPhase === "SUCCESS" && (
        <div className="h-[100dvh] w-full bg-slate-50 flex flex-col items-center justify-center p-6 text-center animate-fade-in relative z-50 overflow-hidden">
          <div className="w-full max-w-2xl mx-auto relative z-10 flex flex-col items-center">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center mb-4 border border-emerald-200"><CheckCircle2 size={40} /></div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Order Placed!</h1>
            <p className="text-slate-500 font-bold text-xs mt-3 bg-white px-5 py-2.5 rounded-lg border border-slate-200 shadow-sm uppercase tracking-widest">Table {tableNumber} • Kitchen Notified</p>
            
            <div className="w-full max-w-sm bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl p-8 mt-12 shadow-2xl relative overflow-hidden text-left border border-white/20">
              <Camera className="absolute -right-6 -top-6 text-white/10" size={140}/>
              <h2 className="text-2xl font-black text-white mb-2 relative z-10 leading-tight">Flex your food!</h2>
              <p className="text-white/80 text-[11px] font-medium mb-8 relative z-10">Snap a pic with our filter.</p>
              <button onClick={() => fileInputRef.current?.click()} className="w-full bg-white text-indigo-600 py-3.5 rounded-xl font-black active:scale-95 transition-transform text-[11px] uppercase tracking-widest shadow-lg flex justify-center items-center gap-2 relative z-10">
                <Camera size={16}/> Take Selfie
              </button>
              <input type="file" accept="image/*" capture="user" ref={fileInputRef} className="hidden" onChange={handleSelfieCapture} />
            </div>

            <button onClick={() => setCheckoutPhase("IDLE")} className="mt-10 text-slate-400 font-black text-[11px] uppercase tracking-widest border-b border-transparent hover:border-slate-400 pb-1">Return to Menu</button>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { display: none; } 
        .pb-safe { padding-bottom: env(safe-area-inset-bottom, 20px); }
        .animate-fade-in { animation: fadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; } 
        .animate-fade-in-up { animation: fadeInUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-slide-up { animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; } 
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } } 
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } } 
      `}} />
    </div>
  );
}

// --- SUB COMPONENTS ---
const VegMark = () => (
  <div className="w-3.5 h-3.5 border-2 border-emerald-500 flex items-center justify-center p-[2px] rounded-[3px] bg-white shadow-sm shrink-0"><div className="w-full h-full bg-emerald-500 rounded-full"></div></div>
);

const NonVegMark = () => (
  <div className="w-3.5 h-3.5 border-2 border-rose-500 flex items-center justify-center p-[2px] rounded-[3px] bg-white shadow-sm shrink-0"><div className="w-full h-full bg-rose-500 rounded-full"></div></div>
);

function CompactItemCard({ item, cart, addToCart, removeFromCart, currentPrice, themePrimary }: any) {
  if (!item.isAvailable) return null;
  const isDiscounted = item.discountPrice && item.discountPrice < item.price;

  return (
    <div className="bg-white p-2.5 rounded-[1.25rem] flex gap-3 shadow-sm border border-slate-200 relative w-full h-[105px] overflow-hidden hover:shadow-md transition-all active:scale-[0.98]">
      <div className="w-[85px] h-full rounded-xl bg-slate-50 border border-slate-100 overflow-hidden shrink-0 relative">
        {item.imageUrl ? <img src={item.imageUrl} loading="lazy" className="w-full h-full object-cover" alt={item.name} /> : <div className="w-full h-full flex items-center justify-center text-xl opacity-10">🍽️</div>}
        <div className="absolute top-1.5 left-1.5">{item.isVeg ? <VegMark /> : <NonVegMark />}</div>
      </div>
      
      <div className="flex-1 flex flex-col justify-between min-w-0 py-0.5 pr-1">
        <div>
          <h3 className="font-black text-[13px] text-slate-800 leading-tight truncate">{item.name}</h3>
          <p className="text-[10px] font-medium text-slate-400 line-clamp-1 mt-0.5">{item.description || "Freshly prepared"}</p>
        </div>
        <div className="flex justify-between items-end mt-1">
          <div className="flex flex-col">
            {isDiscounted && <span className="text-[10px] text-slate-400 line-through font-bold">₹{item.price}</span>}
            <span className="font-black text-[15px] text-slate-900 leading-none">₹{currentPrice}</span>
          </div>
          <div className="w-[75px]"><CartControls item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} themePrimary={themePrimary} compact /></div>
        </div>
      </div>
    </div>
  );
}

function CartControls({ item, cart, addToCart, removeFromCart, themePrimary, compact }: any) {
  const safeCart = cart || {};
  return safeCart[item.id] ? (
    <div className={`flex items-center bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden h-[30px] w-full`}>
      <button onClick={() => removeFromCart(item.id)} className={`flex-1 h-full flex items-center justify-center text-slate-500 font-black text-sm hover:bg-slate-50 active:bg-slate-100 transition-colors`}>-</button>
      <span className={`w-6 text-center font-black ${themePrimary} text-[11px]`}>{safeCart[item.id].quantity}</span>
      <button onClick={() => addToCart(item)} className={`flex-1 h-full flex items-center justify-center text-slate-500 font-black text-sm hover:bg-slate-50 active:bg-slate-100 transition-colors`}>+</button>
    </div>
  ) : (
    <button onClick={() => addToCart(item)} className={`w-full h-[30px] font-black text-[10px] rounded-lg active:scale-95 transition-transform bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 uppercase tracking-widest`}>
      ADD
    </button>
  );
}