"use client";

import React, { useState, useEffect, useRef } from "react";
import { useSearchParams, useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";

import LoginScreen from "./LoginScreen";
import MenuScreen from "./MenuScreen";
import CheckoutScreen from "./CheckoutScreen";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function CustomerApp() {
  const params = useParams();
  const router = useRouter();
  const hotelId = params?.hotelId;
  const searchParams = useSearchParams();
  const tableNumber = searchParams.get("table");

  const [customer, setCustomer] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<string>("MENU");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [dietaryMode, setDietaryMode] = useState<string>("ALL");
  const [isVipModalOpen, setIsVipModalOpen] = useState<boolean>(false);
  const [hotelInfo, setHotelInfo] = useState<any>(null);
  const [marketing, setMarketing] = useState<any>(null);

  const [categories, setCategories] = useState<any[]>([]);
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>("COMBOS");
  const [itemsCache, setItemsCache] = useState<Record<string, any[]>>({});
  const [isFetchingItems, setIsFetchingItems] = useState<boolean>(false);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [visibleCount, setVisibleCount] = useState<number>(12);

  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [upsellCampaigns, setUpsellCampaigns] = useState<any[]>([]);

  const [pastOrders, setPastOrders] = useState<any[]>([]);
  const [ordersPage, setOrdersPage] = useState<number>(1);
  const [hasMoreOrders, setHasMoreOrders] = useState<boolean>(false);
  const [isFetchingMore, setIsFetchingMore] = useState<boolean>(false);

  const [customerStats, setCustomerStats] = useState<{ visits: number; spent: number; streakVisits: number; streakSpent: number }>({ visits: 0, spent: 0, streakVisits: 0, streakSpent: 0 });

  const [cart, setCart] = useState<any>({});
  const [checkoutPhase, setCheckoutPhase] = useState<string>("IDLE");
  const [paymentMethod, setPaymentMethod] = useState<string>("UPI");
  const [isProcessingPayment, setIsProcessingPayment] = useState<boolean>(false);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selfieUrl, setSelfieUrl] = useState<string | null>(null);
  const [authStep, setAuthStep] = useState<string>("PHONE");
  const [phone, setPhone] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [otp, setOtp] = useState<string>("");
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [globalSearchResults, setGlobalSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  useEffect(() => {
    if (!hotelId) return;
    const storedCustomer = localStorage.getItem(`customer_session_${hotelId}`);
    if (storedCustomer) setCustomer(JSON.parse(storedCustomer));

    const fetchAppConfig = async () => {
      try {
        const now = Date.now();
        const [catRes, mktRes, hotelRes, campRes, upsellRes] = await Promise.all([
          fetch(`${BACKEND_URL}/api/admin/categories?hotelId=${hotelId}&_t=${now}`),
          fetch(`${BACKEND_URL}/api/marketing?hotelId=${hotelId}&_t=${now}`),
          fetch(`${BACKEND_URL}/api/hotel?hotelId=${hotelId}&_t=${now}`),
          fetch(`${BACKEND_URL}/api/marketing/campaigns?hotelId=${hotelId}&_t=${now}`),
          fetch(`${BACKEND_URL}/api/upsells/active?hotelId=${hotelId}&_t=${now}`)
        ]);

        let fetchedCategories = [];
        if (catRes.ok) {
          fetchedCategories = await catRes.json() || [];
          setCategories(fetchedCategories);
        }
        if (mktRes.ok) setMarketing(await mktRes.json());
        if (hotelRes.ok) setHotelInfo(await hotelRes.json());
        if (upsellRes.ok) setUpsellCampaigns(await upsellRes.json());

        if (campRes.ok) {
          const campData = await campRes.json();
          const activeCamps = campData.campaigns || [];
          setCampaigns(activeCamps);

          const hasCombos = activeCamps.filter((c: any) => c.promotionLabel === 'Combo Deal').length > 0;
          if (hasCombos) setActiveCategoryId("COMBOS");
          else if (fetchedCategories.length > 0) setActiveCategoryId(fetchedCategories[0].id);
        }
      } catch (error) { } finally { setIsLoading(false); }
    };
    fetchAppConfig();
  }, [hotelId]);

  useEffect(() => {
    if (!activeCategoryId || activeCategoryId === "COMBOS" || itemsCache[activeCategoryId]) return;

    const isUpsellCat = upsellCampaigns.some(c => c.id === activeCategoryId);
    if (isUpsellCat) return;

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
  }, [activeCategoryId, upsellCampaigns]);

  useEffect(() => { setVisibleCount(12); }, [activeCategoryId, searchQuery, dietaryMode]);

  useEffect(() => {
    const query = searchQuery.trim();
    if (!query) {
      setGlobalSearchResults([]);
      setIsSearching(false);
      return;
    }
    if (query.length < 3) return;

    setIsSearching(true);
    const delayDebounceFn = setTimeout(async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/menu/search?hotelId=${hotelId}&q=${encodeURIComponent(query)}`);
        if (res.ok) setGlobalSearchResults(await res.json() || []);
      } catch (e) { } finally { setIsSearching(false); }
    }, 800);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, hotelId]);

  const fetchMyOrders = async (pageNum = 1) => {
    if (!customer?.id || !hotelId) return;
    try {
      const res = await fetch(`${BACKEND_URL}/api/orders?customerId=${customer.id}&hotelId=${hotelId}&page=${pageNum}&limit=5`, { cache: 'no-store' });
      const data = await res.json();
      if (data && data.orders) {
        if (pageNum === 1) setPastOrders(data.orders);
        else {
          setPastOrders(prev => {
            const existingIds = new Set(prev.map(o => o.id));
            const newOrders = data.orders.filter((o: any) => !existingIds.has(o.id));
            return [...prev, ...newOrders];
          });
        }
        setHasMoreOrders(data.hasMore || false);
        setCustomerStats({ visits: data.totalVisits || 0, spent: data.totalSpent || 0, streakVisits: data.streakVisits || 0, streakSpent: data.streakSpent || 0 });
      }
    } catch (err) { }
  };

  const loadMoreOrders = async () => {
    setIsFetchingMore(true);
    const nextPage = ordersPage + 1;
    setOrdersPage(nextPage);
    await fetchMyOrders(nextPage);
    setIsFetchingMore(false);
  };

  const refreshOrders = async () => {
    setIsFetchingMore(true);
    setOrdersPage(1);
    await fetchMyOrders(1);
    setIsFetchingMore(false);
    toast.success("Order status refreshed!");
  };

  useEffect(() => {
    if (customer?.id && hotelId) {
      setOrdersPage(1);
      fetchMyOrders(1);
    }
  }, [customer?.id, hotelId]);

  const handleSendOTP = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (phone.length < 10 || !name) return toast.error("Please enter a valid Name and Phone Number.");

    setIsAuthenticating(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/customer/auth`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "SEND_OTP", phone, name }) });
      const data = await res.json();
      if (data.success) {
        setAuthStep("OTP");
        if (data.testOtp) toast.success(`TEST OTP: ${data.testOtp}`, { icon: '🛠️', duration: 8000, style: { borderRadius: '12px', background: '#f59e0b', color: '#fff', fontWeight: '900', letterSpacing: '2px' } });
        else toast.success(`OTP sent to +91 ${phone}`, { icon: '📱', style: { borderRadius: '10px', background: '#333', color: '#fff' } });
      } else toast.error(data.error || "Failed to send OTP.");
    } catch (err) { toast.error("Network Error."); }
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
        setTimeout(() => { setOrdersPage(1); fetchMyOrders(1); }, 500);
      } else alert("Invalid OTP.");
    } catch (err) { }
    setIsAuthenticating(false);
  };

  const formatTime = (time24: string) => {
    if (!time24) return "";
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
    return startMins <= endMins ? (currentMins >= startMins && currentMins <= endMins) : (currentMins >= startMins || currentMins <= endMins);
  };

  const getDisplayPrice = (item: any, isComboContext: boolean = false): number => {
    if (!item) return 0;
    if (isComboContext) return item.discountPrice && !isNaN(parseFloat(item.discountPrice)) ? parseFloat(item.discountPrice) : (item.comboBasePrice || item.price);
    if (isFlashDealLive() && marketing?.settings?.flashDealDiscount) {
      if (marketing.settings.flashDealType === 'ENTIRE_MENU' || (marketing.settings.flashDealType === 'SPECIFIC_ITEMS' && marketing.settings.flashDealItemIds?.includes(item.id))) {
        return Math.floor(item.price - (item.price * (marketing.settings.flashDealDiscount / 100)));
      }
    }
    if (item.promotionLabel !== 'Combo Deal' && item.discountPrice && !isNaN(parseFloat(item.discountPrice))) return parseFloat(item.discountPrice);
    return item.price || 0;
  };

  const getOriginalCrossedOutPrice = (item: any, isComboContext: boolean = false): number | null => {
    if (isComboContext) return item.comboBasePrice && item.comboBasePrice > getDisplayPrice(item, true) ? item.comboBasePrice : null;
    if (item.price > getDisplayPrice(item, false)) return item.price;
    return null;
  };

  const safeCart = cart || {};
  const cartArray = Object.values(safeCart);
  const totalItems: number = cartArray.reduce((sum: number, item: any) => sum + (item?.quantity || 0), 0);
  const cartSubtotal: number = cartArray.reduce(
    (sum: number, item: any) => {

      const actualPrice =
        item?.item?.specialCartDropPrice ??
        item?.pricePaid ??
        0;

      return (
        sum +
        (actualPrice * (item?.quantity || 0))
      );
    },
    0
  );
  // 🚨 FIXED: addToCart now specifically isolates Cart Drop Offers
  const addToCart = (item: any, isComboContext: boolean = false, overridePrice?: number, isCartDropOffer: boolean = false) => {
    if (!item || !item.id) return;

    // Separate key for drop offers to prevent price bleed
    const cartKey = isCartDropOffer ? `${item.id}_cartdrop` : (isComboContext ? `${item.id}_combo` : item.id);
    const priceToCharge = overridePrice !== undefined ? overridePrice : getDisplayPrice(item, isComboContext);

    setCart((prev: any) => {
      const currentQty = prev[cartKey]?.quantity || 0;

      // Strict 1-item limit for heavily discounted cart drop items
      if (isCartDropOffer && currentQty >= 1) {
        toast.error("Max 1 allowed at discount price.");
        return prev;
      }

      return {
        ...prev,
        [cartKey]: {
          item,
          isComboContext,
          isCartDropOffer,
          pricePaid: priceToCharge,
          quantity: currentQty + 1
        }
      };
    });
  };

  const removeFromCart = (itemId: string, isComboContext: boolean = false, isCartDropOffer: boolean = false) => {
    const cartKey = isCartDropOffer ? `${itemId}_cartdrop` : (isComboContext ? `${itemId}_combo` : itemId);
    setCart((prev: any) => {
      const newCart = { ...prev };
      if (!newCart[cartKey]) return newCart;
      if (newCart[cartKey].quantity > 1) newCart[cartKey].quantity -= 1;
      else delete newCart[cartKey];
      return newCart;
    });
  };

  let flashDiscountAmount = 0;
  if (isFlashDealLive() && marketing?.settings?.flashDealDiscount && marketing.settings.flashDealType === 'ENTIRE_MENU') {
    flashDiscountAmount = Math.floor(cartSubtotal * (marketing.settings.flashDealDiscount / 100));
  }
  const cartDropCampaign = upsellCampaigns.find(c => c.type === 'CART_VALUE' && cartSubtotal >= c.cartThreshold);
  let advancedCartDiscount = 0;
  if (cartDropCampaign && cartDropCampaign.cartDiscountPercent > 0) {
    advancedCartDiscount = Math.floor(cartSubtotal * (cartDropCampaign.cartDiscountPercent / 100));
  }
  const finalGlobalDiscount = Math.max(flashDiscountAmount, advancedCartDiscount);

  const taxableAmount = Math.max(0, cartSubtotal - finalGlobalDiscount);

  let activeTaxes: any[] = [{ name: "GST", rate: "5" }];
  if (hotelInfo) {
    if (Array.isArray(hotelInfo.customTaxes) && hotelInfo.customTaxes.length > 0) activeTaxes = hotelInfo.customTaxes;
    else if (typeof hotelInfo.customTaxes === 'string') {
      try { const parsed = JSON.parse(hotelInfo.customTaxes); if (Array.isArray(parsed) && parsed.length > 0) activeTaxes = parsed; } catch (e) { }
    } else if (hotelInfo.taxName) activeTaxes = [{ name: hotelInfo.taxName, rate: hotelInfo.taxPercentage?.toString() || "5" }];
  }

  let totalTaxAmount: number = 0;
  const taxBreakdown = activeTaxes.map((tax: any) => {
    const amount = Math.round((taxableAmount * parseFloat(tax.rate || "0")) / 100);
    totalTaxAmount += amount;
    return { name: tax.name, rate: tax.rate, amount };
  });

  const handleApplyCoupon = () => {
    if (!couponInput) return;
    if (marketing?.loyalty?.isActive && marketing?.loyalty?.couponCode === couponInput) {
      setAppliedCoupon({ type: marketing?.loyalty?.rewardDiscountType || (marketing?.loyalty?.rewardType === 'PERCENTAGE' ? 'PERCENTAGE' : 'FLAT'), value: marketing.loyalty.rewardValue || 0, code: couponInput });
      toast.success("Coupon Applied!");
    } else { toast.error("Invalid or expired coupon."); setAppliedCoupon(null); }
  };

  let discountAmount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.type === 'FLAT') discountAmount = appliedCoupon.value;
    else if (appliedCoupon.type === 'PERCENTAGE') discountAmount = (taxableAmount * appliedCoupon.value) / 100;
  }

  const grandTotal: number = Math.max(0, taxableAmount + totalTaxAmount - discountAmount);

  const processFinalOrder = async (options: { pendingPayment?: boolean; finalizeOnly?: boolean; amount?: number } = {}) => {
    if (options.finalizeOnly) {
      setOrdersPage(1);
      await fetchMyOrders(1);
      setCart({}); setAppliedCoupon(null); setCouponInput(""); setIsProcessingPayment(false); setCheckoutPhase("SUCCESS");
      return { verified: true };
    }
    setIsProcessingPayment(true);
    const orderItems = Object.entries(safeCart).map(
      ([cartKey, cartItem]: [string, any]) => ({

        // 🚨 FIX FOR VIP REWARD ITEMS
        menuItemId:
          cartItem.item?.originalItemId ||
          cartItem.item?.id,

        quantity: cartItem.quantity,
      })
    ); const isVipUsed = appliedCoupon && appliedCoupon.code === (marketing?.loyalty?.couponCode || 'VIP_REWARD');

    try {
      const res = await fetch(`${BACKEND_URL}/api/orders`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hotelId, tableNumber, items: orderItems, totalAmount: options.amount ?? grandTotal, customerId: customer.id, paymentMethod,
          paymentStatus: (paymentMethod === "CASH" || options.pendingPayment) ? "PENDING" : "COMPLETED", vipRewardUsed: !!isVipUsed
        })
      });

      if (!res.ok) {
        const err = await res.json();
        toast.error("Order Failed: " + (err.details || err.error || "Please try again."));
        setIsProcessingPayment(false); return;
      }
      if (options.pendingPayment) {
        setIsProcessingPayment(false);
        return await res.json();
      }
      setOrdersPage(1);
      await fetchMyOrders(1);
      setCart({}); setAppliedCoupon(null); setCouponInput(""); setIsProcessingPayment(false); setCheckoutPhase("SUCCESS");
      return await res.json();
    } catch (error) { toast.error("Network Error! Could not reach the server."); setIsProcessingPayment(false); return null; }
  };

  const comboDeals = campaigns.filter(i => i.promotionLabel === 'Combo Deal' && i.isAvailable);
  const highlightedCampaigns = campaigns.filter(i => i.promotionLabel !== 'Combo Deal' && i.isAvailable && !marketing?.settings?.flashDealItemIds?.includes(i.id));
  const flashDealItems = isFlashDealLive() && marketing?.settings?.flashDealType === 'SPECIFIC_ITEMS' ? campaigns.filter(i => marketing.settings.flashDealItemIds?.includes(i.id) && i.isAvailable) : [];

  const activeCategoryData = activeCategoryId === "COMBOS" ? { name: "Special Combos" } : categories.find(c => c.id === activeCategoryId);
  const activeCategoryItems = activeCategoryId === "COMBOS" ? comboDeals : (itemsCache[activeCategoryId || ""] || []);

  const toggleCategoryExpand = () => { if (!activeCategoryId) return; setExpandedCategories(prev => ({ ...prev, [activeCategoryId]: !prev[activeCategoryId] })); };
  const handleSelfieCapture = (e: React.ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if (file) setSelfieUrl(URL.createObjectURL(file)); };

  const themePrimary = dietaryMode === "NON_VEG" ? "text-rose-600" : dietaryMode === "VEG" ? "text-emerald-600" : "text-amber-600";
  const themeBg = dietaryMode === "NON_VEG" ? "bg-rose-600" : dietaryMode === "VEG" ? "bg-emerald-600" : "bg-amber-600";

  if (isLoading) return <div className="h-[100dvh] w-full flex flex-col items-center justify-center bg-[#fafafa] print:hidden"><div className="w-12 h-12 border-4 border-slate-200 border-t-emerald-500 rounded-full animate-spin"></div></div>;

  return (
    <div className="print:hidden h-[100dvh] w-full bg-[#fafafa] text-slate-800 font-sans relative overflow-hidden flex flex-col selection:bg-amber-200">
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-400/10 rounded-full blur-[100px] pointer-events-none mix-blend-multiply"></div>

      {!customer && (
        <LoginScreen hotelInfo={hotelInfo} authStep={authStep} name={name} setName={setName} phone={phone} setPhone={setPhone} otp={otp} setOtp={setOtp} isAuthenticating={isAuthenticating} handleSendOTP={handleSendOTP} handleVerifyOTP={handleVerifyOTP} />
      )}

      {customer && checkoutPhase === "IDLE" && (
        <MenuScreen
          hotelInfo={hotelInfo} marketing={marketing} tableNumber={tableNumber} activeTab={activeTab} setActiveTab={setActiveTab}
          isSearchOpen={isSearchOpen} setIsSearchOpen={setIsSearchOpen} searchQuery={searchQuery} setSearchQuery={setSearchQuery}
          dietaryMode={dietaryMode} setDietaryMode={setDietaryMode} isVipModalOpen={isVipModalOpen} setIsVipModalOpen={setIsVipModalOpen}
          isFlashDealLive={isFlashDealLive} formatTime={formatTime} comboDeals={comboDeals} highlightedCampaigns={highlightedCampaigns} flashDealItems={flashDealItems}
          categories={categories} activeCategoryId={activeCategoryId} setActiveCategoryId={setActiveCategoryId} activeCategoryData={activeCategoryData}
          activeCategoryItems={activeCategoryItems} visibleCount={visibleCount} setVisibleCount={setVisibleCount} expandedCategories={expandedCategories} toggleCategoryExpand={toggleCategoryExpand}
          cart={cart} setCart={setCart} cartArray={cartArray} totalItems={totalItems} cartSubtotal={cartSubtotal} flashDiscountAmount={finalGlobalDiscount}
          addToCart={addToCart} removeFromCart={removeFromCart} setCheckoutPhase={setCheckoutPhase} customerStats={customerStats} pastOrders={pastOrders}
          getDisplayPrice={getDisplayPrice} getOriginalCrossedOutPrice={getOriginalCrossedOutPrice} themePrimary={themePrimary} themeBg={themeBg} itemsCache={itemsCache}
          customer={customer} hasMoreOrders={hasMoreOrders} loadMoreOrders={loadMoreOrders} isFetchingMore={isFetchingMore} appliedCoupon={appliedCoupon} setAppliedCoupon={setAppliedCoupon}
          globalSearchResults={globalSearchResults} isSearching={isSearching} refreshOrders={refreshOrders}
          upsellCampaigns={upsellCampaigns}
        />
      )}

      {customer && checkoutPhase !== "IDLE" && (
        <CheckoutScreen
          checkoutPhase={checkoutPhase} setCheckoutPhase={setCheckoutPhase} hotelInfo={hotelInfo} tableNumber={tableNumber}
          marketing={marketing} couponInput={couponInput} setCouponInput={setCouponInput} appliedCoupon={appliedCoupon} setAppliedCoupon={setAppliedCoupon} handleApplyCoupon={handleApplyCoupon}
          cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} cartArray={cartArray} cartSubtotal={cartSubtotal} taxBreakdown={taxBreakdown} flashDiscountAmount={finalGlobalDiscount} discountAmount={discountAmount} grandTotal={grandTotal} formatTime={formatTime}
          paymentMethod={paymentMethod} setPaymentMethod={setPaymentMethod} processFinalOrder={processFinalOrder} isProcessingPayment={isProcessingPayment}
          fileInputRef={fileInputRef} handleSelfieCapture={handleSelfieCapture} customerStats={customerStats} customer={customer}
          upsellCampaigns={upsellCampaigns} itemsCache={itemsCache}
        />
      )}

      <style dangerouslySetInnerHTML={{
        __html: `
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
