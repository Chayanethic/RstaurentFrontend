"use client";

import React, { useState, useEffect, useRef } from "react";
import { useSearchParams, useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { Search, ShoppingCart, User, ArrowLeft, CheckCircle2, Camera, X, Sparkles, ChefHat, Clock, CreditCard, Banknote, MapPin, Receipt, ChevronDown } from "lucide-react";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function CustomerApp() {
  const params = useParams() as { hotelId: string };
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
  const [categories, setCategories] = useState<any[]>([]);
  const [marketing, setMarketing] = useState<any>(null);
  
  // Pagination State
  const [pastOrders, setPastOrders] = useState<any[]>([]);
  const [orderPage, setOrderPage] = useState<number>(1);
  const [hasMoreOrders, setHasMoreOrders] = useState<boolean>(false);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  
  const [customerStats, setCustomerStats] = useState<{ visits: number; spent: number }>({ visits: 0, spent: 0 });
  const [cart, setCart] = useState<any>({});
  const [checkoutPhase, setCheckoutPhase] = useState<string>("IDLE");
  const [paymentMethod, setPaymentMethod] = useState<string>("UPI"); 
  const [isProcessingPayment, setIsProcessingPayment] = useState<boolean>(false);
  const [receiptData, setReceiptData] = useState<any>(null);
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

  // 1. Initial Boot (THE ULTIMATE CACHE)
  useEffect(() => {
    if (!hotelId) return;
    const storedCustomer = localStorage.getItem(`customer_session_${hotelId}`);
    if (storedCustomer) setCustomer(JSON.parse(storedCustomer));

    const fetchAppConfig = async () => {
      try {
        const cMenu = sessionStorage.getItem(`menu_cache_${hotelId}`);
        const cMkt = sessionStorage.getItem(`mkt_cache_${hotelId}`);
        const cHotel = sessionStorage.getItem(`hotel_cache_${hotelId}`);

        // If phone has data, load instantly. Zero Server Requests.
        if (cMenu && cMkt && cHotel) {
          setCategories(JSON.parse(cMenu));
          setMarketing(JSON.parse(cMkt));
          setHotelInfo(JSON.parse(cHotel));
          setIsLoading(false);
          return; 
        }

        // First time load. Fetch from Go Backend.
        const now = Date.now();
        const [catRes, mktRes, hotelRes] = await Promise.all([
          fetch(`${BACKEND_URL}/api/menu?hotelId=${hotelId}&_t=${now}`),
          fetch(`${BACKEND_URL}/api/marketing?hotelId=${hotelId}&_t=${now}`),
          fetch(`${BACKEND_URL}/api/hotel?hotelId=${hotelId}&_t=${now}`)
        ]);
        
        if (catRes.ok) {
          const freshCategories = await catRes.json();
          setCategories(freshCategories || []);
          sessionStorage.setItem(`menu_cache_${hotelId}`, JSON.stringify(freshCategories || [])); 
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

      } catch (error) { 
        console.error("Load failed", error); 
      } finally { 
        setIsLoading(false); 
      }
    };
    fetchAppConfig();
  }, [hotelId]);

  // 🚨 CTO FIX: THE SWIGGY/ZOMATO WAKE-UP TRICK! 🚨
  useEffect(() => {
    const silentMenuSync = async () => {
      if (!hotelId) return;
      try {
        const res = await fetch(`${BACKEND_URL}/api/menu?hotelId=${hotelId}&_t=${Date.now()}`, { 
          cache: 'no-store', headers: { "Pragma": "no-cache", "Cache-Control": "no-cache" } 
        });
        if (res.ok) {
          const freshCategories = await res.json();
          setCategories(freshCategories || []);
          sessionStorage.setItem(`menu_cache_${hotelId}`, JSON.stringify(freshCategories || []));
          
          // AUTO-CART CLEANUP: If manager marked an item "Sold Out" while it was in their cart!
          setCart((prevCart: any) => {
            const newCart = { ...prevCart };
            let cartModified = false;
            let soldOutNames: string[] = [];
            const allFreshItems = (freshCategories || []).flatMap((c: any) => c.items);
            
            Object.keys(newCart).forEach(itemId => {
              const freshItem = allFreshItems.find((i: any) => i.id === itemId);
              // If item no longer exists OR is marked strictly as isAvailable == false
              if (!freshItem || freshItem.isAvailable === false) {
                soldOutNames.push(newCart[itemId].item.name);
                delete newCart[itemId];
                cartModified = true;
              }
            });

            if (cartModified) {
              alert(`Oops! The following items just sold out and were removed from your cart: \n\n${soldOutNames.join(", ")}`);
            }
            return cartModified ? newCart : prevCart;
          });
        }
      } catch (e) {}
    };

    // This event fires exactly when the user unlocks their phone or switches back to Chrome/Safari
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        console.log("👀 Customer looked at phone! Silently syncing menu...");
        silentMenuSync();
      }
    };

    window.addEventListener("visibilitychange", handleVisibilityChange);
    return () => window.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [hotelId]);


  // 2. Fetch Orders 
  const fetchMyOrders = async (pageToLoad: number = 1, isAppending: boolean = false) => {
    if (!customer?.id || !hotelId) return;
    if (isAppending) setIsLoadingMore(true);

    try {
      const res = await fetch(`${BACKEND_URL}/api/orders?customerId=${customer.id}&hotelId=${hotelId}&page=${pageToLoad}&limit=5&_t=${Date.now()}`, { 
        cache: 'no-store',
        headers: { "Pragma": "no-cache", "Cache-Control": "no-cache" }
      });
      const data = await res.json();
      
      if (data && data.orders) {
        if (isAppending) {
          setPastOrders(prev => [...prev, ...data.orders]);
        } else {
          setPastOrders(data.orders);
        }
        setHasMoreOrders(data.hasMore);
        setCustomerStats({ visits: data.totalVisits || 0, spent: data.totalSpent || 0 });
        setOrderPage(pageToLoad);
      }
    } catch (err) { console.error("Failed to fetch orders", err); }
    
    setIsLoadingMore(false);
  };

  useEffect(() => { fetchMyOrders(); }, [customer?.id, hotelId]); 

  // --- AUTH FLOW ---
  const handleSendOTP = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (phone.length < 10 || !name) return alert("Enter valid name and 10-digit number.");
    setIsAuthenticating(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/customer/auth`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "SEND_OTP", phone }) });
      const data = await res.json();
      if (data.success) { setAuthStep("OTP"); alert(`TEST MODE OTP: ${data.testOtp}`); }
    } catch(err) { alert("Network Error"); }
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
      } else { alert("Invalid OTP."); }
    } catch(err) { alert("Network Error"); }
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
    if (Array.isArray(hotelInfo.customTaxes) && hotelInfo.customTaxes.length > 0) {
      activeTaxes = hotelInfo.customTaxes;
    } else if (typeof hotelInfo.customTaxes === 'string') {
      try {
        const parsed = JSON.parse(hotelInfo.customTaxes);
        if (Array.isArray(parsed) && parsed.length > 0) activeTaxes = parsed;
      } catch(e) {}
    } else if (hotelInfo.taxName) {
      activeTaxes = [{ name: hotelInfo.taxName, rate: hotelInfo.taxPercentage?.toString() || "5" }];
    }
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
    
    // Safety check just before sending order
    try {
       const res = await fetch(`${BACKEND_URL}/api/menu?hotelId=${hotelId}&_t=${Date.now()}`, { cache: 'no-store' });
       if (res.ok) {
         const freshCategories = await res.json();
         const allFreshItems = freshCategories.flatMap((c: any) => c.items);
         let hasSoldOutItem = false;
         
         Object.keys(safeCart).forEach(itemId => {
            const freshItem = allFreshItems.find((i: any) => i.id === itemId);
            if (!freshItem || freshItem.isAvailable === false) hasSoldOutItem = true;
         });
         
         if (hasSoldOutItem) {
            alert("Order failed! An item in your cart just sold out. Please review your cart.");
            setIsProcessingPayment(false);
            setCheckoutPhase("IDLE");
            // Trigger a silent sync to fix the UI
            window.dispatchEvent(new Event("visibilitychange"));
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
    setCart({});
    setIsProcessingPayment(false);
    setCheckoutPhase("SUCCESS");
  };

  // --- FILTER ENGINE ---
  const dietaryFilteredCategories = (categories || []).map((c: any) => ({
    ...c,
    items: (c.items || []).filter((item: any) => {
      if (!item) return false;
      if (dietaryMode === "VEG" && !item.isVeg) return false;
      if (dietaryMode === "NON_VEG" && item.isVeg) return false;
      if (searchQuery && !item?.name?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    })
  })).filter((c: any) => c.items.length > 0);

  const allFilteredItems = dietaryFilteredCategories.flatMap(c => c.items);
  const topPicks = allFilteredItems.filter(i => (i.isHero || i.promotionLabel) && i.isAvailable);

  const scrollToCategory = (id: string) => {
    const element = document.getElementById(`cat-${id}`);
    if (element) {
      const y = element.getBoundingClientRect().top + window.scrollY - 160; 
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  const handleSelfieCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setSelfieUrl(URL.createObjectURL(file));
  };

  const shareSnap = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: 'My Meal', text: 'Eating good!', url: selfieUrl || '' }); } 
      catch (err) {}
    }
  };

  // Theming
  const themePrimary = dietaryMode === "NON_VEG" ? "text-rose-500" : dietaryMode === "VEG" ? "text-emerald-600" : "text-blue-600";
  const themeBg = dietaryMode === "NON_VEG" ? "bg-rose-500" : dietaryMode === "VEG" ? "bg-emerald-600" : "bg-blue-600";
  const themeBorder = dietaryMode === "NON_VEG" ? "border-rose-200" : dietaryMode === "VEG" ? "border-emerald-200" : "border-blue-200";
  const themeLight = dietaryMode === "NON_VEG" ? "bg-rose-50" : dietaryMode === "VEG" ? "bg-emerald-50" : "bg-blue-50";

  if (isLoading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 print:hidden">
      <div className="relative flex justify-center items-center">
        <div className="absolute animate-ping w-24 h-24 rounded-full bg-emerald-400/20"></div>
        <div className="w-12 h-12 border-4 border-slate-200 border-t-emerald-600 rounded-full animate-spin relative z-10 shadow-lg"></div>
      </div>
      <p className="mt-8 text-[10px] font-black tracking-widest text-slate-400 uppercase animate-pulse">Loading Menu</p>
    </div>
  );

  return (
    <div className="print:hidden min-h-screen bg-[#f8fafc] text-slate-800 font-sans relative selection:bg-emerald-200 selection:text-emerald-900">
      
      {/* Global Ambient Glows */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-400/10 rounded-full blur-[100px] pointer-events-none mix-blend-multiply"></div>
      
      {/* LOGIN SCREEN */}
      {!customer && (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 relative z-10">
          <div className="bg-white/80 backdrop-blur-2xl p-8 rounded-[2.5rem] shadow-2xl w-full max-w-md border border-white animate-fade-in-up">
            <div className="text-center mb-8">
              <div className="w-24 h-24 bg-gradient-to-br from-emerald-100 to-teal-50 rounded-[2rem] flex items-center justify-center mx-auto mb-6 shadow-sm border border-emerald-100 rotate-3 transition-transform duration-500">
                <span className="text-5xl drop-shadow-sm">🍽️</span>
              </div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight leading-tight mb-2">{hotelInfo?.name || "Welcome"}</h1>
              <p className="text-xs font-bold text-slate-500 max-w-[250px] mx-auto line-clamp-2 leading-relaxed flex items-center justify-center gap-1"><MapPin size={12}/> {hotelInfo?.address || "Dine-In App"}</p>
            </div>

            {authStep === "PHONE" ? (
              <form onSubmit={handleSendOTP} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Your Name</label>
                  <input type="text" required value={name} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value)} className="w-full bg-white border border-slate-200 rounded-2xl px-5 py-4 font-bold text-slate-800 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all shadow-sm text-sm" placeholder="e.g., Rahul" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Mobile Number</label>
                  <div className="flex rounded-2xl overflow-hidden border border-slate-200 bg-white focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10 transition-all shadow-sm">
                    <span className="bg-slate-50 border-r border-slate-200 px-5 py-4 font-black text-slate-400 text-sm flex items-center">+91</span>
                    <input type="tel" inputMode="numeric" maxLength={10} required value={phone} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPhone(e.target.value.replace(/\D/g, ''))} className="w-full bg-transparent px-5 py-4 font-black text-slate-800 outline-none tracking-widest text-sm" placeholder="00000 00000"/>
                  </div>
                </div>
                <button type="submit" disabled={isAuthenticating} className="w-full mt-8 bg-slate-900 hover:bg-slate-800 text-white font-black py-4 rounded-2xl active:scale-95 transition-all disabled:opacity-70 shadow-xl shadow-slate-900/20 tracking-widest uppercase text-xs flex justify-center items-center gap-2">
                  {isAuthenticating ? "Sending OTP..." : "Enter Menu ➔"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOTP} className="space-y-5 animate-fade-in">
                <p className="text-xs font-bold text-slate-500 text-center mb-4">OTP sent to <span className="text-emerald-600">+91 {phone}</span></p>
                <input type="text" inputMode="numeric" placeholder="4-Digit Code" required value={otp} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOtp(e.target.value.replace(/\D/g, ''))} className="w-full bg-white border border-slate-200 rounded-2xl px-5 py-5 text-center text-3xl font-black text-slate-800 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all shadow-sm tracking-[0.5em]" />
                <button type="submit" disabled={isAuthenticating} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 rounded-2xl active:scale-95 transition-all disabled:opacity-70 shadow-xl shadow-emerald-600/30 tracking-widest uppercase text-xs">
                  {isAuthenticating ? "Verifying..." : "Unlock Menu"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* RESPONSIVE LAYOUT */}
      {customer && checkoutPhase === "IDLE" && (
        <div className="max-w-7xl mx-auto w-full min-h-screen flex flex-col lg:flex-row gap-6 p-0 lg:p-6 pb-32 lg:pb-6 relative animate-fade-in">
          
          <div className="flex-1 w-full bg-white lg:rounded-[2.5rem] lg:shadow-xl lg:border border-slate-200 overflow-hidden relative">
            <div className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-slate-200/60 supports-[backdrop-filter]:bg-white/60">
              <div className="px-5 pt-4 pb-3 flex justify-between items-center">
                <div className="flex-1 pr-4">
                  <h1 className="text-2xl font-black tracking-tight text-slate-900 leading-none mb-1.5 truncate">{hotelInfo?.name || "Menu"}</h1>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Live Ordering</p>
                  </div>
                </div>
                <div className="flex gap-2 items-center">
                  <button onClick={() => setIsSearchOpen(!isSearchOpen)} className="w-10 h-10 flex items-center justify-center bg-slate-50 border border-slate-200 rounded-full hover:bg-slate-100 active:scale-95 transition-all shadow-sm text-slate-700"><Search size={18} /></button>
                  <div className="hidden lg:flex bg-slate-100 p-1 rounded-full border border-slate-200">
                    <button onClick={() => setActiveTab("MENU")} className={`px-4 py-2 rounded-full text-xs font-black transition-all ${activeTab === "MENU" ? "bg-white shadow-sm text-slate-900" : "text-slate-500"}`}>Menu</button>
                    <button onClick={() => setActiveTab("PAST_ORDERS")} className={`px-4 py-2 rounded-full text-xs font-black transition-all ${activeTab === "PAST_ORDERS" ? "bg-white shadow-sm text-slate-900" : "text-slate-500"}`}>Orders</button>
                  </div>
                  <div className="relative w-10 h-10 flex items-center justify-center bg-slate-50 border border-slate-200 rounded-full shadow-sm text-slate-700 lg:hidden">
                    <User size={18} />
                    {tableNumber && <span className="absolute -bottom-1 -right-1 bg-slate-900 text-white w-5 h-5 flex items-center justify-center rounded-full border-2 border-white text-[9px] font-black shadow-sm">{tableNumber}</span>}
                  </div>
                </div>
              </div>

              {isSearchOpen && (
                <div className="px-5 py-3 animate-fade-in border-t border-slate-100">
                  <input 
                    type="text" placeholder="Craving something specific?" autoFocus
                    value={searchQuery} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 shadow-inner rounded-xl py-3.5 px-5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                  />
                </div>
              )}

              {activeTab === "MENU" && (
                <div className="px-5 py-3 flex gap-3 items-center overflow-x-auto custom-scrollbar border-t border-slate-100 bg-slate-50/50">
                  <div className="flex bg-white p-1 rounded-xl shrink-0 border border-slate-200 shadow-sm">
                    <button onClick={() => setDietaryMode("ALL")} className={`px-4 py-1.5 rounded-lg text-[10px] font-black transition-all ${dietaryMode === "ALL" ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-700'}`}>ALL</button>
                    <button onClick={() => setDietaryMode("VEG")} className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all flex items-center gap-1.5 ${dietaryMode === "VEG" ? 'bg-emerald-600 text-white' : 'text-slate-500 hover:text-emerald-600'}`}>
                      <div className={`w-1.5 h-1.5 rounded-full ${dietaryMode === "VEG" ? 'bg-white' : 'bg-emerald-500'}`}></div> VEG
                    </button>
                    <button onClick={() => setDietaryMode("NON_VEG")} className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all flex items-center gap-1.5 ${dietaryMode === "NON_VEG" ? 'bg-rose-500 text-white' : 'text-slate-500 hover:text-rose-600'}`}>
                      <div className={`w-1.5 h-1.5 rounded-full ${dietaryMode === "NON_VEG" ? 'bg-white' : 'bg-rose-500'}`}></div> NON-VEG
                    </button>
                  </div>
                  
                  {marketing?.loyalty?.isActive && (
                    <button onClick={() => setIsVipModalOpen(true)} className="shrink-0 bg-gradient-to-tr from-amber-100 to-amber-200 text-amber-900 text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-xl shadow-sm flex items-center gap-1.5 active:scale-95 transition-transform border border-amber-300">
                      <Sparkles size={12} className="text-amber-700" /> VIP
                    </button>
                  )}
                </div>
              )}

              {activeTab === "MENU" && !searchQuery && dietaryFilteredCategories.length > 0 && (
                <div className="flex overflow-x-auto gap-2 px-5 py-2.5 custom-scrollbar border-t border-slate-200/50 bg-white">
                  {dietaryFilteredCategories.map((cat: any) => (
                    <button 
                      key={cat.id} onClick={() => scrollToCategory(cat.id)}
                      className="shrink-0 text-[10px] bg-slate-50 border border-slate-200 font-black uppercase tracking-widest text-slate-600 px-3 py-1.5 rounded-lg hover:bg-slate-100 active:scale-95 transition-all shadow-sm"
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {activeTab === "MENU" && (
              <div className="pb-6 bg-slate-50/50">
                {isVipModalOpen && (
                  <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[60] flex items-center justify-center p-5 animate-fade-in">
                    <div className="bg-white rounded-[2rem] p-8 w-full max-w-[320px] shadow-2xl relative animate-slide-up text-center border border-slate-100">
                      <button onClick={() => setIsVipModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-800 bg-slate-100 p-2 rounded-full transition-colors"><X size={16}/></button>
                      <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-5 border border-amber-100">
                        <span className="text-4xl drop-shadow-sm">🎁</span>
                      </div>
                      <h2 className="text-2xl font-black text-slate-900 mb-2 tracking-tight">VIP Rewards</h2>
                      <p className="text-xs text-slate-500 font-medium mb-8 leading-relaxed px-2">
                        Order <strong className="text-amber-500 font-black">₹{marketing.loyalty.minSpendPerVisit}+</strong> today.<br/>
                        Visit {marketing.loyalty.targetVisits} times to unlock <strong className="text-emerald-600 font-black text-sm">{marketing.loyalty.rewardType === 'PERCENTAGE' ? `${marketing.loyalty.rewardValue}% OFF` : `₹${marketing.loyalty.rewardValue} OFF`}</strong>!
                      </p>
                      <button onClick={() => setIsVipModalOpen(false)} className="w-full bg-slate-900 text-white font-black py-4 rounded-xl text-xs uppercase tracking-widest active:scale-95 transition-transform shadow-lg">Got it!</button>
                    </div>
                  </div>
                )}

                {topPicks.length > 0 && !searchQuery && (
                  <div className="pt-6 pb-2 mb-2 bg-white border-b border-slate-200">
                    <h2 className="px-5 text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-5">
                      <ChefHat size={16} className="text-slate-400" /> Chef's Recommendations
                    </h2>
                    <div className="flex overflow-x-auto gap-4 px-5 pb-6 snap-x custom-scrollbar">
                      {topPicks.map((item: any) => (
                        <div key={item.id} className="snap-start shrink-0 w-56 bg-white rounded-[1.5rem] shadow-sm border border-slate-200 relative flex flex-col hover:shadow-md transition-all">
                          <div className="h-40 w-full relative bg-slate-100 rounded-t-[1.5rem] overflow-hidden">
                            {item.imageUrl ? <img src={item.imageUrl} loading="lazy" className="w-full h-full object-cover" alt={item.name} /> : <div className="w-full h-full flex items-center justify-center text-3xl opacity-10">🍽️</div>}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none"></div>
                            <div className="absolute top-2 left-2 flex gap-2">{item.isVeg ? <VegMark /> : <NonVegMark />}</div>
                            {item.promotionLabel && <div className="absolute top-2 right-2"><span className={`bg-white/90 backdrop-blur-sm ${themePrimary} text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded shadow-sm`}>{item.promotionLabel}</span></div>}
                          </div>
                          <div className="p-4 flex flex-col flex-1 bg-white rounded-b-[1.5rem]">
                            <h3 className="text-sm font-black text-slate-900 leading-tight mb-2 truncate">{item.name}</h3>
                            <div className="flex justify-between items-end mt-1">
                              <div>
                                {getDisplayPrice(item) < item.price && <p className="text-[10px] text-slate-400 line-through font-bold">₹{item.price}</p>}
                                <p className="text-base font-black text-slate-900 tracking-tight">₹{getDisplayPrice(item)}</p>
                              </div>
                              <div className="w-[85px]"><CartControls item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} themePrimary={themePrimary} /></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="px-4 py-4 space-y-6">
                  {searchQuery ? (
                    <div>
                       <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pl-1">Search Results</h2>
                       <div className="space-y-3">
                         {dietaryFilteredCategories.flatMap(c => c.items).length === 0 ? (
                           <div className="text-center py-10 bg-white rounded-[1.5rem] border border-slate-200">
                             <span className="text-3xl mb-2 block opacity-20">🔍</span>
                             <p className="text-xs font-bold text-slate-400">No items found.</p>
                           </div>
                         ) : dietaryFilteredCategories.flatMap(c => c.items).map(item => <MenuItemCard key={item.id} item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} currentPrice={getDisplayPrice(item)} themePrimary={themePrimary} themeLight={themeLight} themeBorder={themeBorder} />)}
                       </div>
                    </div>
                  ) : (
                    dietaryFilteredCategories.map((category: any) => (
                      <div key={category.id} id={`cat-${category.id}`} className="scroll-mt-[180px]">
                        <h2 className="text-lg font-black text-slate-900 mb-4 tracking-tight pl-1 flex items-center gap-2">
                          {category.name} <span className="text-[9px] text-slate-500 bg-slate-200 px-2 py-0.5 rounded-md font-bold">{category.items.length} items</span>
                        </h2>
                        <div className="space-y-3">
                          {category.items.map((item: any) => (
                            <MenuItemCard key={item.id} item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} currentPrice={getDisplayPrice(item)} themePrimary={themePrimary} themeLight={themeLight} themeBorder={themeBorder} />
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === "PAST_ORDERS" && (
              <div className="min-h-screen pt-4 pb-24 px-4 bg-slate-50/50">
                <div className="bg-white p-5 flex items-center gap-4 rounded-[1.5rem] shadow-sm border border-slate-200 mb-6">
                  <div className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center border border-slate-200">
                    <User size={24} className="text-slate-400" />
                  </div>
                  <div>
                    <p className="text-base font-black text-slate-900 tracking-tight">{customer.name}</p>
                    <p className="text-[11px] text-slate-500 font-bold tracking-widest mt-0.5">+91 {phone || customer.phone}</p>
                  </div>
                </div>

                <div className="space-y-5">
                  <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2 pl-1"><Clock size={14} /> Order History</h2>
                  {pastOrders.length === 0 ? (
                    <div className="text-center py-16 bg-white rounded-[1.5rem] shadow-sm border border-slate-200"><span className="text-4xl mb-3 block opacity-20">🧾</span><p className="text-slate-400 font-bold text-xs">No orders yet.</p></div>
                  ) : (
                    <>
                      {pastOrders.map((order: any, idx: number) => (
                        <div key={order.id} className="bg-white rounded-[1.5rem] shadow-sm border border-slate-200 p-5 animate-fade-in-up" style={{ animationDelay: `${(idx % 5) * 0.05}s` }}>
                          <div className="flex justify-between items-start border-b border-slate-100 pb-3 mb-3">
                            <div>
                              <p className="text-[10px] font-bold text-slate-400 tracking-widest uppercase mb-0.5">Receipt</p>
                              <p className="text-xs font-black text-slate-800">{new Date(order.createdAt).toLocaleString('en-IN', {day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'})}</p>
                            </div>
                            <span className={`text-[8px] font-black px-2.5 py-1 rounded uppercase tracking-widest ${
                              order.status === "PREPARING" ? 'text-amber-700 bg-amber-50 border border-amber-200' :
                              order.status === "READY" ? 'text-blue-700 bg-blue-50 border border-blue-200' :
                              'text-emerald-700 bg-emerald-50 border border-emerald-200'
                            }`}>
                              {order.status === "COMPLETED" ? "SERVED" : order.status}
                            </span>
                          </div>
                          
                          <div className="space-y-2 mb-4">
                            {order.items?.map((oi: any) => (
                              <div key={oi.id} className="flex justify-between text-[11px] font-bold text-slate-600">
                                <span className="truncate pr-2"><span className="text-slate-400 mr-1.5">{oi.quantity}x</span> {oi.menuItem?.name || 'Item'}</span>
                                <span className="text-slate-800">₹{(oi.menuItem?.price || 0) * oi.quantity}</span>
                              </div>
                            ))}
                          </div>
                          <div className="bg-slate-50 p-3 rounded-lg flex justify-between items-center mb-4 border border-slate-100">
                             <span className="font-black text-slate-500 text-[9px] uppercase tracking-widest">Total Paid</span>
                             <span className="font-black text-slate-900 text-sm">₹{order.totalAmount}</span>
                          </div>
                          <button onClick={() => {
                            const newCart = {...cart};
                            if (order.items) {
                              order.items.forEach((oi: any) => { if(oi.menuItem?.isAvailable) newCart[oi.menuItem.id] = { item: oi.menuItem, pricePaid: oi.menuItem.price, quantity: (newCart[oi.menuItem.id]?.quantity || 0) + oi.quantity }; });
                            }
                            setCart(newCart); setActiveTab("MENU");
                          }} className="w-full text-[10px] font-black text-slate-700 bg-white border border-slate-300 py-2.5 rounded-lg hover:bg-slate-50 transition-all uppercase tracking-widest shadow-sm flex items-center justify-center gap-1">
                            <ShoppingCart size={12}/> Reorder
                          </button>
                        </div>
                      ))}

                      {hasMoreOrders && (
                        <button 
                          onClick={() => fetchMyOrders(orderPage + 1, true)} 
                          disabled={isLoadingMore}
                          className="w-full py-4 text-xs font-black text-slate-500 hover:text-slate-800 uppercase tracking-widest flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                        >
                          {isLoadingMore ? "Loading..." : <><ChevronDown size={16}/> See More Orders</>}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Desktop Cart & Order Summary */}
          <div className="hidden lg:flex flex-col w-[380px] shrink-0 sticky top-6 h-[calc(100vh-3rem)]">
            <div className="bg-white rounded-[2.5rem] shadow-xl border border-slate-200 flex flex-col h-full overflow-hidden relative">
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

          {/* MOBILE FROSTED GLASS CHECKOUT BAR */}
          {totalItems > 0 && activeTab === "MENU" && (
            <div className="lg:hidden fixed bottom-[75px] left-0 right-0 px-4 z-40 animate-slide-up pointer-events-none">
              <div className="max-w-[460px] mx-auto flex justify-between items-center bg-white/90 backdrop-blur-2xl border border-emerald-100 p-2.5 rounded-[1.75rem] shadow-[0_10px_40px_rgba(16,185,129,0.15)] pointer-events-auto relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-50/50 to-teal-50/50 pointer-events-none"></div>
                <div className="flex flex-col pl-3 relative z-10">
                  <span className="text-[10px] font-black text-emerald-600/80 uppercase tracking-widest">{totalItems} ITEM{totalItems > 1 ? 'S' : ''}</span>
                  <span className="text-xl font-black text-slate-900 tracking-tight">₹{grandTotal}</span>
                </div>
                <button onClick={() => {
                  if (!tableNumber) return alert("Please scan QR on table to order.");
                  setCheckoutPhase("PAYMENT");
                }} className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-7 py-3.5 rounded-[1.25rem] font-black text-[10px] active:scale-95 transition-transform tracking-widest uppercase flex items-center gap-2 shadow-md relative z-10">
                  View Cart ➔
                </button>
              </div>
            </div>
          )}

          {/* MOBILE BOTTOM NAV */}
          <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-slate-200 pb-safe pt-1.5 z-50">
            <div className="flex justify-around px-2 pb-1.5">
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

      {/* PAYMENT SCREEN */}
      {customer && checkoutPhase === "PAYMENT" && (
        <div className="min-h-screen bg-slate-50 font-sans pb-24 animate-fade-in max-w-2xl mx-auto relative z-10 lg:pt-10">
          <div className="p-4 sticky lg:static top-0 z-40 flex items-center gap-4 border-b border-slate-200/50 bg-white/80 backdrop-blur-xl lg:bg-transparent lg:border-none lg:mb-4">
            <button onClick={() => setCheckoutPhase("IDLE")} className="bg-white border border-slate-200 w-10 h-10 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-50 active:scale-95 transition-all font-black shadow-sm">
              <ArrowLeft size={20} />
            </button>
            <h1 className="text-xl font-black text-slate-900 tracking-tight">Checkout</h1>
          </div>

          <div className="p-4 space-y-6">
            <div className="bg-white rounded-[2rem] shadow-sm border border-slate-200 p-6 relative overflow-hidden animate-slide-up">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMCIgaGVpZ2h0PSIxMCI+PHBvbHlnb24gcG9pbnRzPSIwLDEwIDEwLDAgMjAsMTAiIGZpbGw9IiNmOGZhZmMiLz48L3N2Zz4=')] opacity-70"></div>
              <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-5 mt-2 flex items-center gap-2"><Receipt size={14}/> Thermal Receipt</h2>
              
              <div className="space-y-4 mb-6">
                {cartArray.map((c: any) => (
                  <div key={c.item.id} className="flex justify-between items-start text-sm font-bold text-slate-800 font-mono">
                    <span className="flex gap-3"><span className="text-emerald-500">{c.quantity}x</span> {c.item.name}</span>
                    <span>₹{c.pricePaid * c.quantity}</span>
                  </div>
                ))}
              </div>
              
              <div className="bg-slate-50 rounded-xl p-4 space-y-3 mb-2 font-mono border border-slate-100">
                <div className="flex justify-between items-center text-xs text-slate-500 font-bold">
                  <span>Subtotal</span><span>₹{cartSubtotal}</span>
                </div>
                {taxBreakdown.map((tax: any, idx: number) => (
                  <div key={idx} className="flex justify-between items-center text-xs text-slate-500 font-bold">
                    <span>{tax.name} ({tax.rate}%)</span><span>₹{tax.amount}</span>
                  </div>
                ))}
                <div className="border-t border-slate-200 pt-3 flex justify-between items-center mt-1 font-sans">
                  <span className="font-black text-slate-900 text-sm uppercase tracking-widest">Grand Total</span>
                  <span className={`font-black ${themePrimary} text-2xl tracking-tight`}>₹{grandTotal}</span>
                </div>
              </div>
            </div>

            <div className="space-y-4 animate-slide-up" style={{animationDelay: '0.1s'}}>
              <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-2">Select Payment</h2>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setPaymentMethod("UPI")} className={`p-5 rounded-[1.5rem] flex flex-col items-center justify-center gap-3 transition-all border-2 active:scale-95 ${paymentMethod === "UPI" ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-md ring-4 ring-blue-500/10' : 'bg-white border-slate-100 text-slate-500 hover:border-slate-300'}`}>
                  <CreditCard size={28} className={paymentMethod === "UPI" ? 'text-blue-500' : 'text-slate-400'} />
                  <span className="text-[10px] font-black uppercase tracking-widest">Pay via UPI</span>
                </button>
                <button onClick={() => setPaymentMethod("CASH")} className={`p-5 rounded-[1.5rem] flex flex-col items-center justify-center gap-3 transition-all border-2 active:scale-95 ${paymentMethod === "CASH" ? 'bg-emerald-50 border-emerald-500 text-emerald-700 shadow-md ring-4 ring-emerald-500/10' : 'bg-white border-slate-100 text-slate-500 hover:border-slate-300'}`}>
                  <Banknote size={28} className={paymentMethod === "CASH" ? 'text-emerald-500' : 'text-slate-400'} />
                  <span className="text-[10px] font-black uppercase tracking-widest">Cash at Desk</span>
                </button>
              </div>
            </div>

            <div className="bg-white rounded-[2rem] shadow-sm border border-slate-200 p-6 flex flex-col items-center justify-center animate-slide-up" style={{animationDelay: '0.2s'}}>
              {paymentMethod === "UPI" ? (
                <>
                  <div className="relative">
                    <div className="absolute inset-0 bg-blue-400 rounded-3xl blur-xl opacity-20 animate-pulse"></div>
                    <div className="p-4 bg-white border border-slate-100 rounded-3xl shadow-sm mb-4 relative z-10">
                      <QRCodeSVG value={`upi://pay?pa=${hotelInfo?.upiId || 'test@ybl'}&pn=${encodeURIComponent(hotelInfo?.name || 'Restaurant')}&am=${grandTotal}&cu=INR`} size={160} />
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-2">Scan with GPay / PhonePe</p>
                </>
              ) : (
                <>
                  <div className="relative">
                    <div className="absolute inset-0 bg-emerald-400 rounded-full blur-xl opacity-20 animate-pulse"></div>
                    <div className="w-24 h-24 bg-emerald-50 border border-emerald-100 rounded-full flex items-center justify-center mb-5 text-4xl shadow-sm relative z-10">💵</div>
                  </div>
                  <h2 className="font-black text-slate-800 text-lg mb-2">Pay at Table</h2>
                  <p className="text-xs text-slate-500 font-medium text-center max-w-[240px] mb-4">Confirm order to send to kitchen. Pay the waiter directly.</p>
                </>
              )}

              <button onClick={processFinalOrder} disabled={isProcessingPayment} className={`w-full mt-2 bg-slate-900 text-white font-black py-4.5 rounded-2xl active:scale-95 transition-all disabled:opacity-70 shadow-xl shadow-slate-900/20 flex justify-center items-center gap-2 text-xs uppercase tracking-widest`}>
                {isProcessingPayment ? <span className="animate-pulse">Processing...</span> : "Confirm Order ✓"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUCCESS SCREEN */}
      {customer && checkoutPhase === "SUCCESS" && (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-start pt-16 p-6 text-center animate-fade-in relative max-w-2xl mx-auto z-10 lg:pt-24 overflow-hidden">
          <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-40">
             <div className="absolute top-10 left-10 text-3xl animate-bounce">✨</div>
             <div className="absolute top-20 right-20 text-4xl animate-pulse delay-100">🎉</div>
             <div className="absolute top-40 left-1/4 text-2xl animate-bounce delay-300">🔥</div>
          </div>

          <div className="w-full flex flex-col items-center relative z-10 space-y-6 pb-20">
            {!selfieUrl ? (
              <div className="animate-slide-up">
                <div className="w-24 h-24 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center mb-4 mx-auto shadow-inner border border-emerald-200">
                  <CheckCircle2 size={50} />
                </div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tight">Order Placed!</h1>
                <div className="mt-4 flex justify-center">
                  <p className="text-slate-600 font-bold text-xs bg-white px-6 py-3 rounded-full border border-slate-200 shadow-sm flex items-center gap-2 uppercase tracking-widest">
                    Table {tableNumber} • Kitchen Notified 🧑‍🍳
                  </p>
                </div>

                <div className="w-full max-w-[320px] bg-gradient-to-br from-indigo-500 to-purple-600 rounded-[2.5rem] p-8 mt-12 shadow-2xl shadow-purple-500/20 relative overflow-hidden text-left border border-white/20 mx-auto">
                  <div className="absolute -right-6 -top-6 text-white/10"><Camera size={120} /></div>
                  <h2 className="text-2xl font-black text-white mb-2 relative z-10 leading-tight">Flex your food!</h2>
                  <p className="text-white/80 text-xs font-medium mb-8 relative z-10 leading-relaxed">Take a aesthetic selfie with our custom filter and drop it on your story.</p>
                  <button onClick={() => fileInputRef.current?.click()} disabled={isGeneratingSnap} className={`w-full bg-white text-indigo-600 py-4 rounded-2xl font-black active:scale-95 transition-transform text-xs uppercase tracking-widest shadow-lg relative z-10 flex justify-center items-center gap-2`}>
                    {isGeneratingSnap ? "Opening Camera..." : <><Camera size={16}/> Take Selfie</>}
                  </button>
                  <input type="file" accept="image/*" capture="user" ref={fileInputRef} className="hidden" onChange={handleSelfieCapture} />
                </div>
              </div>
            ) : (
              <div className="animate-fade-in-up">
                <h1 className="text-2xl font-black text-slate-900 tracking-tight mb-6">Looking Good! ✨</h1>
                <div className="relative w-full max-w-[280px] aspect-[9/16] rounded-[2rem] overflow-hidden border-8 border-white shadow-2xl mx-auto">
                  <img src={selfieUrl} alt="Snap" className="w-full h-full object-cover" />
                </div>
                <div className="flex gap-4 w-full max-w-[280px] mx-auto mt-8">
                  <button onClick={() => setSelfieUrl(null)} className="flex-1 bg-white text-slate-700 py-4 rounded-xl font-black active:scale-95 transition-transform text-xs uppercase tracking-widest border border-slate-200 shadow-sm">Retake</button>
                  <button onClick={shareSnap} className={`flex-[2] bg-slate-900 text-white py-4 rounded-xl font-black shadow-xl shadow-slate-900/20 active:scale-95 transition-transform flex justify-center items-center gap-2 text-xs uppercase tracking-widest`}>
                    <span className="text-lg">📱</span> Share Story
                  </button>
                </div>
              </div>
            )}
            
            <button onClick={() => setCheckoutPhase("IDLE")} className="mt-8 text-slate-400 hover:text-slate-800 font-black active:scale-95 transition-colors text-[10px] uppercase tracking-widest border-b border-transparent hover:border-slate-800 pb-1">← Return to Menu</button>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { display: none; } 
        .mask-image-fade { -webkit-mask-image: linear-gradient(to right, black 85%, transparent 100%); mask-image: linear-gradient(to right, black 85%, transparent 100%); }
        .pb-safe { padding-bottom: env(safe-area-inset-bottom, 20px); }
        .animate-fade-in { animation: fadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; } 
        .animate-fade-in-up { animation: fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-slide-up { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; } 
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } } 
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideUp { from { transform: translateY(30px); opacity: 0; } to { transform: translateY(0); opacity: 1; } } 
      `}} />
    </div>
  );
}

// --- COMPONENTS ---
const VegMark = () => (
  <div className="w-3.5 h-3.5 border-2 border-emerald-500 flex items-center justify-center p-[2px] rounded-[3px] bg-white shadow-sm">
    <div className="w-full h-full bg-emerald-500 rounded-full"></div>
  </div>
);

const NonVegMark = () => (
  <div className="w-3.5 h-3.5 border-2 border-rose-500 flex items-center justify-center p-[2px] rounded-[3px] bg-white shadow-sm">
    <div className="w-full h-full bg-rose-500 rounded-full"></div>
  </div>
);

function MenuItemCard({ item, cart, addToCart, removeFromCart, themePrimary, themeLight, themeBorder }: any) {
  const isDiscounted = item.discountPrice && item.discountPrice < item.price;
  const currentPrice = isDiscounted ? item.discountPrice : item.price;
  if (!item.isAvailable) return null;

  return (
    <div className="bg-white p-3.5 rounded-[1.5rem] flex justify-between gap-4 relative shadow-sm border border-slate-200 h-[125px] overflow-hidden hover:shadow-md transition-all active:scale-[0.98]">
      <div className="flex-1 flex flex-col justify-between h-full overflow-hidden">
        <div>
          <div className="flex items-center gap-2 mb-1.5 shrink-0">
            {item.isVeg ? <VegMark /> : <NonVegMark />}
            {item.promotionLabel && <span className={`${themeLight} ${themePrimary} border ${themeBorder} text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded shadow-sm whitespace-nowrap`}>{item.promotionLabel}</span>}
          </div>
          <h3 className="font-black text-sm text-slate-800 leading-tight mb-1 line-clamp-2">{item.name}</h3>
          <p className="text-[10px] font-medium text-slate-500 line-clamp-1 leading-snug">{item.description}</p>
        </div>
        
        <div className="flex items-baseline gap-1.5 shrink-0 mt-1">
          <p className="font-black text-base text-slate-900 tracking-tight">₹{currentPrice}</p>
          {isDiscounted && <p className="text-[10px] font-bold text-slate-400 line-through">₹{item.price}</p>}
        </div>
      </div>
      
      <div className="relative w-[100px] flex-shrink-0 flex flex-col items-center h-full">
        <div className="w-[100px] h-[90px] rounded-xl bg-slate-100 border border-slate-200/50 overflow-hidden shadow-inner">
          {item.imageUrl ? (
            <img src={item.imageUrl} loading="lazy" className="w-full h-full object-cover" alt={item.name} />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-3xl opacity-10">🍽️</div>
          )}
        </div>
        
        <div className="absolute -bottom-2 z-10 w-[85px]">
          <CartControls item={item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} themePrimary={themePrimary} />
        </div>
      </div>
    </div>
  );
}

function CartControls({ item, cart, addToCart, removeFromCart, themePrimary }: any) {
  const safeCart = cart || {};
  return safeCart[item.id] ? (
    <div className={`flex items-center bg-white rounded-xl shadow-md border border-slate-100 overflow-hidden h-[34px] w-full`}>
      <button onClick={() => removeFromCart(item.id)} className={`flex-1 h-full flex items-center justify-center text-slate-500 hover:${themePrimary} hover:bg-slate-50 font-black text-lg transition-colors`}>-</button>
      <span className={`w-8 text-center font-black ${themePrimary} text-xs`}>{safeCart[item.id].quantity}</span>
      <button onClick={() => addToCart(item)} className={`flex-1 h-full flex items-center justify-center text-slate-500 hover:${themePrimary} hover:bg-slate-50 font-black text-lg transition-colors`}>+</button>
    </div>
  ) : (
    <button onClick={() => addToCart(item)} className={`w-full h-[34px] font-black text-[11px] rounded-xl active:scale-95 transition-transform bg-white border border-slate-200 text-slate-700 shadow-md hover:border-slate-300 uppercase tracking-widest`}>
      ADD
    </button>
  );
}