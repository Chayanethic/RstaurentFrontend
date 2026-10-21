"use client";
import React, { useEffect, useState, } from "react";
import {
  ArrowLeft,
  Ticket,
  Receipt,
  CreditCard,
  Banknote,
  MapPin,
  ChevronRight,
  Zap,
  Sparkles,
  CheckCircle2,
  Flame,
  Plus,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { VegMark, NonVegMark, CartControls } from "./components/ItemCards";
import OrderSuccessView from "./OrderSuccessView";

declare global { interface Window { Youpi?: { pay: (options: any) => void } } }

export default function CheckoutScreen({
  checkoutPhase, setCheckoutPhase, hotelInfo, tableNumber, marketing, couponInput, setCouponInput, appliedCoupon, setAppliedCoupon, handleApplyCoupon,
  cartArray, cart, addToCart, removeFromCart,
  cartSubtotal, taxBreakdown, flashDiscountAmount, discountAmount, grandTotal, formatTime, paymentMethod, setPaymentMethod, processFinalOrder, isProcessingPayment,
  customerStats, customer, upsellCampaigns, itemsCache
}: any) {

  const isSpentBased = marketing?.loyalty?.conditionType === 'SPENT' || marketing?.loyalty?.minSpent > 0;
  const safeGoal = isSpentBased ? (marketing?.loyalty?.minSpent || marketing?.loyalty?.targetSpent || 5000) : (marketing?.loyalty?.minVisits || marketing?.loyalty?.targetVisits || 5);
  const currentValue = isSpentBased ? (customerStats?.streakSpent || 0) : (customerStats?.streakVisits || 0);
  const isGoalMet = currentValue >= safeGoal && currentValue > 0;
  const [secondaryPairingSuggestion, setSecondaryPairingSuggestion] =
    useState<any>(null);

  const [hasDismissedSecondarySuggestion, setHasDismissedSecondarySuggestion] =
    useState(false);
  useEffect(() => {
    if (cartArray.length === 0 && checkoutPhase !== "SUCCESS") {
      setCheckoutPhase("IDLE");
    }
  }, [cartArray.length, checkoutPhase, setCheckoutPhase]);
  useEffect(() => {
    if (
      !upsellCampaigns ||
      !cartArray?.length ||
      hasDismissedSecondarySuggestion
    ) {
      setSecondaryPairingSuggestion(null);
      return;
    }

    const cartIds = cartArray.map(
      (c: any) => String(c.item.id)
    );

    console.log("CART IDS", cartIds);

    const pairingCampaign = upsellCampaigns.find(
      (campaign: any) => {
        if (campaign.type !== "PAIRING") {
          return false;
        }

        try {
          // SAME LOGIC AS SmartPairingModal
          const triggerItemId =
            campaign.triggerItemId;

          console.log(
            "TRIGGER ITEM ID",
            triggerItemId
          );

          return cartIds.includes(
            String(triggerItemId)
          );
        } catch (e) {
          console.log(e);

          return false;
        }
      }
    );

    console.log(
      "PAIRING CAMPAIGN",
      pairingCampaign
    );

    if (!pairingCampaign) {
      setSecondaryPairingSuggestion(null);
      return;
    }

    try {
      const parsedBundle = JSON.parse(
        pairingCampaign.bundleItems || "[]"
      );

      console.log(
        "PARSED BUNDLE",
        parsedBundle
      );

      // CHECK IF OFFER ITEM ALREADY EXISTS
      const alreadyHasOfferItem =
        parsedBundle.some((bundle: any) =>
          cartIds.includes(
            String(bundle.itemId)
          )
        );

      console.log(
        "alreadyHasOfferItem",
        alreadyHasOfferItem
      );

      if (!alreadyHasOfferItem) {
        setSecondaryPairingSuggestion({
          campaign: pairingCampaign,
          items: parsedBundle,
        });

        console.log(
          "SECOND SUGGESTION SET"
        );
      } else {
        setSecondaryPairingSuggestion(null);
      }
    } catch (e) {
      console.log(e);

      setSecondaryPairingSuggestion(null);
    }
  }, [
    cartArray,
    upsellCampaigns,
    hasDismissedSecondarySuggestion,
  ]);

  const loadYoupiScript = () => new Promise<boolean>((resolve) => {
    const src = `${process.env.NEXT_PUBLIC_YOUPI_CHECKOUT_URL || ""}/youpi.js`;
    if (!process.env.NEXT_PUBLIC_YOUPI_CHECKOUT_URL || !process.env.NEXT_PUBLIC_YOUPI_MERCHANT_KEY) {
      toast.error("Online payment is not configured yet. Please contact the restaurant.");
      resolve(false); return;
    }
    const existing = document.querySelector(`script[data-youpi-sdk="true"]`) as HTMLScriptElement | null;
    if ((window as any).Youpi?.pay) { resolve(true); return; }
    if (existing) { existing.addEventListener("load", () => resolve(!!(window as any).Youpi?.pay), { once: true }); existing.addEventListener("error", () => resolve(false), { once: true }); return; }
    const script = document.createElement("script");
    script.src = `${process.env.NEXT_PUBLIC_YOUPI_CHECKOUT_URL!.replace(/\/$/, "")}/youpi.js`;
    script.dataset.youpiSdk = "true";
    script.setAttribute("data-youpi-key", process.env.NEXT_PUBLIC_YOUPI_MERCHANT_KEY!);
    script.setAttribute("data-currency", "INR");
    script.onload = () => resolve(!!(window as any).Youpi?.pay);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

  const handlePaymentAndOrder = async () => {
    if (paymentMethod === "CASH") {
      await processFinalOrder();
      return;
    }
    const sdkReady = await loadYoupiScript();
    if (!sdkReady) {
      toast.error("Could not load YOUPI checkout. Check the gateway URL and try again.");
      return;
    }
    // Create an order as PENDING before opening checkout. Only the signed server webhook
    // is allowed to mark it paid; the browser callback is not proof of payment.
    const pendingOrder = await processFinalOrder({ pendingPayment: true, amount: finalPayable });
    if (!pendingOrder?.id) return;
    try {
      (window as any).Youpi.pay({
        order_id: pendingOrder.id,
        amount: Number(finalPayable.toFixed(2)),
        currency: "INR",
        name: hotelInfo?.name || "Restaurant",
        description: "Restaurant order payment",
        handler: async () => {
          toast.success("Payment submitted. Verifying with the payment server…");
          const backend = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";
          // Poll backend state, which is changed only by the signature-verified webhook.
          for (let attempt = 0; attempt < 24; attempt++) {
            await new Promise((resolve) => setTimeout(resolve, 2500));
            try {
              const response = await fetch(`${backend}/api/orders?hotelId=${encodeURIComponent(String(hotelInfo?.id || ""))}&customerId=${encodeURIComponent(String(customer?.id || ""))}`);
              if (!response.ok) continue;
              const data = await response.json();
              const orders = Array.isArray(data) ? data : (data.orders || []);
              const order = orders.find((item: any) => String(item.id) === String(pendingOrder.id));
              if (order?.paymentStatus === "COMPLETED") {
                await processFinalOrder({ finalizeOnly: true });
                return;
              }
              if (order?.paymentStatus === "FAILED") {
                toast.error("Payment was not confirmed. Please contact the restaurant before retrying.");
                return;
              }
            } catch { /* retry until verification timeout */ }
          }
          toast("Payment is still being verified. Do not pay again; check your order history shortly.", { icon: "⏳" });
        },
        onClose: () => toast("Checkout closed. Your order remains pending until payment is verified.", { icon: "ℹ️" })
      });
    } catch (error) {
      console.error("YOUPI checkout error", error);
      toast.error("Could not start YOUPI checkout. Your order has not been marked paid.");
    }
  };

  // 🚨 ADVANCED CART DISCOUNT MATH
  const cartDropCampaign = upsellCampaigns?.find((c: any) => c.type === 'CART_VALUE' && cartSubtotal >= c.cartThreshold);
  let advancedCartDiscount = 0;
  if (cartDropCampaign && cartDropCampaign.cartDiscountPercent > 0) {
    advancedCartDiscount = Math.floor(cartSubtotal * (cartDropCampaign.cartDiscountPercent / 100));
  }
  // Choose the bigger discount between Flash Deal and Cart Drop
  const finalGlobalDiscount = Math.max(flashDiscountAmount || 0, advancedCartDiscount);

  // 🚨 REAL CART SUBTOTAL WITH VIP ITEMS
  const recalculatedSubtotal = cartArray.reduce(
    (total: number, c: any) => {

      const actualPrice =
        c.item?.specialCartDropPrice ??
        c.pricePaid ??
        0;

      return (
        total + actualPrice * c.quantity
      );
    },
    0
  );

  // 🚨 VIP COUPON DISCOUNT
  const vipCouponDiscount =
    appliedCoupon?.code === "CART_DROP"
      ? Math.floor(
        recalculatedSubtotal *
        (
          (appliedCoupon?.value || 0) /
          100
        )
      )
      : 0;

  // 🚨 FINAL TOTAL
  const finalPayable =
    Math.max(
      0,
      grandTotal -
      cartSubtotal +
      recalculatedSubtotal -
      vipCouponDiscount
    );


  if (checkoutPhase === "SUCCESS") {
    return (
      <OrderSuccessView
        tableNumber={tableNumber}
        paymentMethod={paymentMethod}
        setCheckoutPhase={setCheckoutPhase}
        cartArray={cartArray}
        hotelName={hotelInfo?.name}
      />
    );
  }

  return (
    <div className="flex-1 flex flex-col w-full h-[100dvh] bg-[#f8faf9] relative z-50 animate-fade-in overflow-hidden">

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-50/60 via-[#f8faf9] to-[#f8faf9] pointer-events-none -z-10"></div>

      {isProcessingPayment && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white/90 backdrop-blur-2xl animate-fade-in px-6">
          <div className="bg-white border border-slate-100 p-10 rounded-[2.5rem] shadow-2xl shadow-emerald-900/5 flex flex-col items-center w-full max-w-xs relative overflow-hidden animate-slide-up">

            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-emerald-50/50 to-transparent translate-x-[-150%] animate-[shineSlow_2.5s_infinite_ease-in-out]"></div>

            <div className="relative w-28 h-28 mb-8 flex items-center justify-center">

              <div className="absolute inset-0 bg-emerald-400 rounded-full animate-ping opacity-10"></div>
              <div className="absolute inset-2 bg-emerald-100 rounded-full animate-pulse opacity-50"></div>

              <svg className="absolute w-full h-full text-emerald-500 animate-[spin_1.5s_linear_infinite] drop-shadow-md" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="46" stroke="currentColor" strokeWidth="4" fill="none" className="opacity-10" />
                <path d="M 50 4 A 46 46 0 0 1 96 50" stroke="url(#spinner-grad)" strokeWidth="5" strokeLinecap="round" fill="none" />
                <defs>
                  <linearGradient id="spinner-grad" x1="50" y1="4" x2="96" y2="50" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#10b981" />
                    <stop offset="1" stopColor="#0ea5e9" />
                  </linearGradient>
                </defs>
              </svg>

              <div className="relative z-10 w-16 h-16 bg-white rounded-full flex flex-col items-center justify-center shadow-lg border border-slate-50 overflow-hidden bg-gradient-to-b from-white to-slate-50">
                <div className="absolute top-1.5 text-2xl animate-[bounce_1s_infinite_ease-in-out] drop-shadow-sm">🧑‍🍳</div>
                <div className="absolute bottom-1 text-xl animate-[wiggle_0.5s_infinite_ease-in-out] drop-shadow-md">🥘</div>
                <div className="absolute top-3 right-2 text-amber-400 animate-[ping_1.5s_infinite]">✨</div>
                <div className="absolute top-2 left-2 text-emerald-400 animate-[ping_2s_infinite]">✨</div>
              </div>
            </div>

            <h3 className="text-xl font-black text-slate-900 tracking-tight mb-1 text-center relative z-10">
              Cooking Magic...
            </h3>
            <p className="text-emerald-500 text-[10px] uppercase tracking-widest font-black mb-6 text-center animate-pulse relative z-10">
              {paymentMethod === "CASH" ? "Confirming Order" : "Securing Payment"}
            </p>

            <div className="w-full bg-slate-50 rounded-2xl p-4 border border-slate-100 text-center relative z-10 shadow-inner">
              <p className="text-[8px] text-slate-400 uppercase tracking-widest font-black mb-1">Paying To</p>
              <p className="text-sm font-black text-slate-800 truncate px-2">{hotelInfo?.name || "Our Restaurant"}</p>
            </div>
          </div>

          <div className="absolute bottom-10 flex flex-col items-center gap-1.5 animate-fade-in-up">
            <p className="text-slate-400 text-[8px] uppercase tracking-widest font-black">Powered By</p>
            <div className="flex items-center gap-1.5 opacity-70">
              <span className="w-3.5 h-3.5 bg-gradient-to-br from-emerald-400 to-teal-600 rounded-full flex items-center justify-center shadow-sm">
                <Zap size={8} className="text-white" fill="currentColor" />
              </span>
              <p className="text-slate-600 text-sm font-semibold tracking-wide" style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic' }}>
                Fastnorder
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="p-3 md:p-4 bg-white/80 backdrop-blur-xl border-b border-slate-100 flex items-center justify-between relative shadow-sm shrink-0 w-full z-20">
        <button onClick={() => setCheckoutPhase("IDLE")} className="w-8 h-8 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-800 font-black active:scale-95 transition-all"><ArrowLeft size={18} /></button>
        <div className="flex flex-col text-center">
          <h1 className="text-sm md:text-base font-black text-slate-900 tracking-tight leading-none">Checkout</h1>
          <span className="text-[9px] font-bold text-slate-500 mt-1 uppercase tracking-widest">{hotelInfo?.name || "Restaurant"}</span>
        </div>
        <div className="w-8"></div>
      </div>

      <div className="flex-1 overflow-y-auto w-full custom-scrollbar pb-[120px]">
        <div className="max-w-xl mx-auto p-3 space-y-3">

          <div className="bg-white/80 backdrop-blur-sm rounded-[1.25rem] shadow-sm border border-slate-100 p-4 flex justify-between items-center animate-slide-up">

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 border border-emerald-100"><MapPin size={18} /></div>
              <div className="flex flex-col">
                <span className="text-[9px] text-slate-400 font-black uppercase tracking-widest mb-0.5">Dining In At</span>
                <span className="text-sm font-black text-slate-900 leading-tight">{hotelInfo?.name || "Restaurant"}</span>
              </div>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-[8px] text-slate-400 font-black uppercase tracking-widest mb-0.5">Table</span>
              <span className="text-xl font-black text-emerald-600 leading-none bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">{tableNumber}</span>
            </div>
          </div>

          {marketing?.loyalty?.isActive && (
            <div
              className={`rounded-[1.25rem] shadow-sm border p-4 animate-slide-up flex flex-col gap-3 backdrop-blur-sm relative overflow-hidden transition-all ${isGoalMet && !appliedCoupon
                ? "bg-gradient-to-br from-emerald-50 via-teal-50 to-emerald-100 border-emerald-300 shadow-[0_0_30px_rgba(16,185,129,0.18)]"
                : "bg-white/80 border-slate-100"
                }`}
              style={{ animationDelay: "0.05s" }}
            >

              {/* GLOW */}
              {isGoalMet && !appliedCoupon && (
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-400/10 via-teal-300/10 to-emerald-400/10 animate-pulse"></div>
              )}

              <div className="relative z-10">

                <h2
                  className={`text-[9px] font-black uppercase tracking-widest ml-1 flex items-center gap-1.5 ${isGoalMet && !appliedCoupon
                    ? "text-emerald-800"
                    : "text-slate-400"
                    }`}
                >
                  {isGoalMet && !appliedCoupon ? (
                    <Sparkles
                      size={12}
                      className="text-emerald-500 animate-pulse"
                    />
                  ) : (
                    <Ticket
                      size={12}
                      className="text-amber-500"
                    />
                  )}

                  {isGoalMet && !appliedCoupon
                    ? "VIP Reward Ready!"
                    : "Apply VIP Offer"}
                </h2>

                {/* PROGRESS */}
                <div className="mt-3 bg-white/70 border border-white rounded-2xl p-3 shadow-sm">

                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">
                      Progress
                    </span>

                    <span className="text-[10px] font-black text-emerald-600">
                      {currentValue}/{safeGoal}
                    </span>
                  </div>

                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-700"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(
                            0,
                            (currentValue / safeGoal) * 100
                          )
                        )}%`,
                      }}
                    />
                  </div>

                  <div className="mt-3 flex items-center gap-2">

                    <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                      <Sparkles
                        size={16}
                        className="text-emerald-500"
                      />
                    </div>

                    <div className="flex flex-col">
                      <span className="text-[10px] font-black text-slate-800">
                        {marketing?.loyalty?.rewardDiscount > 0
                          ? `${marketing.loyalty.rewardDiscount}% OFF Reward`
                          : marketing?.loyalty?.rewardItemName
                            ? `Free ${marketing.loyalty.rewardItemName}`
                            : "Exclusive VIP Reward"}
                      </span>

                      <span className="text-[8px] font-bold text-slate-500 mt-0.5">
                        {isGoalMet
                          ? "Reward ready to apply"
                          : isSpentBased
                            ? `Spend ₹${safeGoal} to unlock`
                            : `Complete ${safeGoal} visits`}
                      </span>
                    </div>
                  </div>
                </div>

                {/* APPLY */}
                {isGoalMet && !appliedCoupon ? (
                  <button
                    onClick={() => {
                      setAppliedCoupon({
                        type:
                          marketing?.loyalty?.rewardDiscountType ||
                          (marketing?.loyalty?.rewardType ===
                            "PERCENTAGE"
                            ? "PERCENTAGE"
                            : "FLAT"),

                        value:
                          marketing?.loyalty?.rewardValue || 0,

                        code:
                          marketing?.loyalty?.couponCode ||
                          "VIP_REWARD",
                      });

                      toast.success("VIP Reward Applied!");
                    }}
                    className="w-full mt-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 size={14} />
                    Apply Reward
                  </button>
                ) : (
                  <div className="flex gap-2 mt-3">
                    <input
                      type="text"
                      placeholder="Enter Code..."
                      value={couponInput}
                      onChange={(e) =>
                        setCouponInput(
                          e.target.value.toUpperCase()
                        )
                      }
                      className="flex-1 bg-white border border-slate-100 rounded-xl px-3 py-2.5 text-[11px] font-black text-slate-800 tracking-widest outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 uppercase transition-all shadow-inner"
                      disabled={appliedCoupon !== null}
                    />

                    {appliedCoupon ? (
                      <button
                        onClick={() => {
                          setAppliedCoupon(null);
                          setCouponInput("");
                        }}
                        className="bg-rose-50 text-rose-600 px-4 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest active:scale-95 transition-all shadow-sm border border-rose-100"
                      >
                        Remove
                      </button>
                    ) : (
                      <button
                        onClick={handleApplyCoupon}
                        disabled={!couponInput}
                        className="bg-slate-900 text-white px-4 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest disabled:opacity-50 active:scale-95 transition-all shadow-md"
                      >
                        Apply
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

          )}


          {/* SECOND PAIRING SUGGESTION */}
          {secondaryPairingSuggestion && (
            <div className="bg-gradient-to-br from-orange-50 to-amber-50 border border-orange-100 rounded-[1.5rem] p-4 shadow-sm animate-slide-up relative overflow-hidden">

              <div className="absolute top-0 right-0 w-28 h-28 bg-orange-200/20 rounded-full blur-3xl"></div>

              <div className="relative z-10">

                <div className="flex items-start justify-between gap-3">

                  <div className="flex gap-3">

                    <div className="w-11 h-11 rounded-2xl bg-white border border-orange-100 flex items-center justify-center shadow-sm shrink-0">
                      <Flame
                        size={20}
                        className="text-orange-500"
                      />
                    </div>

                    <div>
                      <h3 className="text-[12px] font-black text-slate-900 leading-tight">
                        Perfect Match Available ✨
                      </h3>

                      <p className="text-[9px] font-bold text-slate-500 mt-1 leading-relaxed max-w-[220px]">
                        Add recommended items frequently paired with your order.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setHasDismissedSecondarySuggestion(
                        true
                      )
                    }
                    className="text-slate-400 hover:text-slate-600 active:scale-95 transition-all"
                  >
                    <X size={14} />
                  </button>
                </div>

                {/* ITEMS */}
                <div className="mt-4 flex flex-col gap-2">

                  {/* MINI SUGGESTION ROW */}
                  <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar">

                    {secondaryPairingSuggestion.items.map(
                      (bundle: any, index: number) => {

                        const allItems = (
                          Object.values(itemsCache || {}).flat() as any[]
                        );

                        const item: any = allItems.find(
                          (i: any) =>
                            String(i.id) === String(bundle.itemId)
                        );

                        if (!item || typeof item !== "object") {
                          return null;
                        }

                        return (
                          <div
                            key={item.id}
                            className="group relative min-w-[132px] max-w-[132px] bg-white/95 backdrop-blur border border-orange-100/70 rounded-[1.35rem] overflow-hidden shadow-sm hover:shadow-lg hover:shadow-orange-100/50 transition-all duration-300 shrink-0"
                            style={{
                              animationDelay: `${index * 0.05}s`,
                            }}
                          >

                            {/* IMAGE */}
                            <div className="relative h-[82px] bg-[#f8f8f8] overflow-hidden flex items-center justify-center">

                              <img
                                src={
                                  item.imageUrl ||
                                  item.image ||
                                  "/placeholder-food.jpg"
                                }
                                alt={item.name}
                                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                              />

                              {/* SOFT TOP FADE */}
                              <div className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-white/30 to-transparent pointer-events-none"></div>

                              {/* MINI BADGE */}
                              <div className="absolute top-1.5 left-1.5 px-2 py-[4px] rounded-full bg-white/95 backdrop-blur-md border border-white shadow-sm flex items-center gap-1">

                                <div className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse"></div>

                                <span className="text-[6px] font-black uppercase tracking-widest text-orange-500">
                                  Popular
                                </span>
                              </div>
                            </div>

                            {/* CONTENT */}
                            <div className="p-2 pt-2.5">

                              <h4 className="text-[9px] font-black text-slate-900 leading-tight line-clamp-1">
                                {item.name}
                              </h4>

                              <div className="flex items-center justify-between mt-2">

                                <span className="text-[10px] font-black text-slate-800">
                                  ₹
                                  {bundle.overridePrice ||
                                    item.price ||
                                    item.basePrice ||
                                    0}
                                </span>

                                <button
                                  type="button"
                                  onClick={() => {
                                    addToCart(item);

                                    toast.success(
                                      `${item.name} added`
                                    );
                                  }}
                                  className="h-7 px-2.5 rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-100 text-orange-600 text-[8px] font-black uppercase tracking-widest active:scale-95 transition-all flex items-center gap-1"
                                >
                                  <Plus size={10} />
                                  Add
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
          <div className="bg-white/80 backdrop-blur-sm rounded-[1.25rem] shadow-sm border border-slate-100 overflow-hidden relative animate-slide-up" style={{ animationDelay: '0.1s' }}>
            <div className="p-3 bg-slate-50/50 border-b border-slate-100 flex items-center gap-1.5">
              <Receipt size={14} className="text-slate-400" />
              <h2 className="text-[10px] font-black text-slate-800 uppercase tracking-widest">Bill Summary</h2>
            </div>

            <div className="p-4 space-y-3.5">
              {cartArray.map((c: any) => (
                <div key={c.isComboContext ? `${c.item.id}_combo` : c.item.id} className="flex justify-between items-start text-[11px] md:text-xs font-bold text-slate-700 mb-1">
                  <span className="flex items-start gap-2.5 flex-1">
                    <div className="mt-0.5">{c.item.isVeg ? <VegMark /> : <NonVegMark />}</div>
                    <div className="flex flex-col leading-tight">
                      <span>{c.item.name} {c.isComboContext && <span className="ml-1 text-[7px] bg-purple-100 text-purple-700 px-1 py-[2px] rounded uppercase tracking-widest align-middle">Combo</span>}</span>

                      {c.isComboContext && c.item.promotionText && (
                        <span className="text-[9px] text-slate-400 font-bold mt-1 leading-snug">
                          + {c.item.promotionText.replace("Includes: ", "")}
                        </span>
                      )}

                      <div className="text-[9px] font-black text-slate-400 mt-1">

                        ₹{
                          c.item?.specialCartDropPrice ??
                          c.pricePaid
                        }

                        {c.isComboContext
                          ? ' per combo'
                          : ' each'}

                        {c.item?.isCartDropOffer && (
                          <span className="ml-1 text-[7px] bg-emerald-100 text-emerald-700 px-1.5 py-[2px] rounded-full uppercase tracking-widest align-middle">
                            VIP
                          </span>
                        )}
                      </div>
                    </div>
                  </span>

                  <div className="flex flex-col items-end gap-1.5">
                    <div className="w-[70px]">

                      <div
                        className={
                          c.item?.isCartDropOffer
                            ? "pointer-events-auto [&_.plus-btn]:hidden"
                            : ""
                        }
                      >
                        <CartControls
                          item={c.item}
                          cart={cart}
                          addToCart={addToCart}
                          removeFromCart={removeFromCart}
                          themePrimary="text-emerald-600"
                          isComboContext={c.isComboContext}

                          // 🚨 DISABLE + FOR VIP ITEMS
                          disableIncrease={
                            c.item?.isCartDropOffer
                          }
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="w-full border-t border-dashed border-slate-200 my-0.5 relative">
              <div className="absolute -left-2.5 -top-2.5 w-5 h-5 bg-[#f8faf9] rounded-full shadow-inner border-r border-slate-100"></div>
              <div className="absolute -right-2.5 -top-2.5 w-5 h-5 bg-[#f8faf9] rounded-full shadow-inner border-l border-slate-100"></div>
            </div>

            <div className="p-4 space-y-2.5 bg-slate-50/30">
              <div className="flex justify-between text-[11px] font-bold text-slate-500"><span>Item Total</span><span>₹{recalculatedSubtotal}</span></div>

              {/* 🚨 DYNAMIC DISCOUNT LABEL */}
              {finalGlobalDiscount > 0 && (
                <div className="flex justify-between items-center text-[10px] font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded shadow-sm border border-emerald-100">
                  <span className="flex items-center gap-1"><Zap size={10} className="fill-emerald-500" />
                    {advancedCartDiscount > (flashDiscountAmount || 0) ? 'Cart Drop Offer' : 'Special Discount'}
                  </span>
                  <span>-₹{finalGlobalDiscount}</span>
                </div>
              )}

              {taxBreakdown.map((tax: any, idx: number) => (
                <div key={idx} className="flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest"><span>{tax.name} ({tax.rate}%)</span><span>₹{tax.amount}</span></div>
              ))}
              {discountAmount > 0 && (
                <div className="flex justify-between text-[10px] font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded shadow-sm border border-emerald-100"><span>Coupon Discount</span><span>-₹{discountAmount}</span></div>
              )}
              {vipCouponDiscount > 0 && (
                <div className="flex justify-between items-center text-[10px] font-black text-emerald-600 bg-gradient-to-r from-emerald-50 to-teal-50 px-2 py-1 rounded shadow-sm border border-emerald-100 animate-fade-in-up">

                  <span className="flex items-center gap-1">
                    <Sparkles
                      size={10}
                      className="fill-emerald-500"
                    />
                    VIP Unlock Reward
                  </span>

                  <span>
                    -₹{vipCouponDiscount}
                  </span>
                </div>
              )}
            </div>

            <div className="p-4 flex justify-between items-center bg-white border-t border-slate-100">
              <span className="font-black text-slate-900 text-[11px] uppercase tracking-widest">To Pay</span>
              <span className="font-black text-emerald-600 text-2xl tracking-tight bg-emerald-50 px-3 py-1 rounded-xl border border-emerald-100">₹{finalPayable}</span>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-[1.25rem] shadow-sm border border-slate-100 p-4 animate-slide-up" style={{ animationDelay: '0.15s' }}>
            <h2 className="text-[9px] font-black text-slate-400 tracking-widest uppercase mb-3">Pay Using</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <button onClick={() => setPaymentMethod("UPI")} className={`p-3 rounded-xl flex items-center gap-2.5 border transition-all active:scale-95 ${paymentMethod === "UPI" ? 'bg-emerald-50 border-emerald-400 shadow-sm' : 'bg-white border-slate-100 text-slate-500 hover:border-slate-200'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${paymentMethod === "UPI" ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-50 text-slate-400 border border-slate-100'}`}><CreditCard size={14} /></div>
                <span className={`text-[10px] font-black uppercase tracking-widest text-left leading-tight ${paymentMethod === "UPI" ? 'text-emerald-700' : 'text-slate-600'}`}>Pay Online<br /><span className={`text-[7px] ${paymentMethod === "UPI" ? 'text-emerald-600/70' : 'text-slate-400'}`}>UPI / Cards</span></span>
              </button>
              <button onClick={() => setPaymentMethod("CASH")} className={`p-3 rounded-xl flex items-center gap-2.5 border transition-all active:scale-95 ${paymentMethod === "CASH" ? 'bg-emerald-50 border-emerald-400 shadow-sm' : 'bg-white border-slate-100 text-slate-500 hover:border-slate-200'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${paymentMethod === "CASH" ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-50 text-slate-400 border border-slate-100'}`}><Banknote size={14} /></div>
                <span className={`text-[10px] font-black uppercase tracking-widest text-left leading-tight ${paymentMethod === "CASH" ? 'text-emerald-700' : 'text-slate-600'}`}>Pay Cash<br /><span className={`text-[7px] ${paymentMethod === "CASH" ? 'text-emerald-600/70' : 'text-slate-400'}`}>At Table</span></span>
              </button>
            </div>
          </div>

        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-slate-100 p-3 pb-safe z-50 shadow-[0_-5px_15px_rgba(0,0,0,0.03)]">
        <div className="max-w-xl mx-auto flex items-center gap-3">
          <div className="flex flex-col pl-1.5 w-[100px]">
            <span className="text-[9px] uppercase tracking-widest text-emerald-600 font-bold mb-0.5">Total Amount</span>
            <span className="text-xl font-black text-slate-900 tracking-tight leading-none"></span>
          </div>₹{finalPayable}
          <button
            onClick={handlePaymentAndOrder}
            disabled={isProcessingPayment || cartArray.length === 0}
            className="flex-1 bg-emerald-600 text-white font-black py-3.5 rounded-xl active:scale-[0.98] transition-transform shadow-[0_5px_15px_rgba(16,185,129,0.3)] flex justify-center items-center gap-2 text-[11px] tracking-widest uppercase disabled:opacity-50"
          >
            {isProcessingPayment ? "Processing..." : "Place Order"} <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
