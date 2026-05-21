"use client";
import React, { useEffect } from "react";
import { ArrowLeft, Ticket, Receipt, CreditCard, Banknote, MapPin, ShieldCheck, ChevronRight, Zap, Sparkles } from "lucide-react";
import toast from "react-hot-toast";

// 🚨 IMPORT YOUR NEW MODULAR SUCCESS VIEW!
import OrderSuccessView from "./OrderSuccessView"; 

const VegMark = () => <div className="w-3.5 h-3.5 border-[1.5px] border-emerald-500 flex items-center justify-center p-[1px] rounded-[4px] bg-white shadow-sm shrink-0"><div className="w-full h-full bg-emerald-500 rounded-[2px]"></div></div>;
const NonVegMark = () => <div className="w-3.5 h-3.5 border-[1.5px] border-rose-500 flex items-center justify-center p-[1px] rounded-[4px] bg-white shadow-sm shrink-0"><div className="w-full h-full bg-rose-500 rounded-[2px]"></div></div>;

export default function CheckoutScreen({
  checkoutPhase, setCheckoutPhase, hotelInfo, tableNumber, marketing, couponInput, setCouponInput, appliedCoupon, setAppliedCoupon, handleApplyCoupon, 
  cartArray, cart, addToCart, removeFromCart, 
  cartSubtotal, taxBreakdown, flashDiscountAmount, discountAmount, grandTotal, formatTime, paymentMethod, setPaymentMethod, processFinalOrder, isProcessingPayment,
  customerStats, customer,CheckCircle2
}: any) {

  const isSpentBased = marketing?.loyalty?.conditionType === 'SPENT' || marketing?.loyalty?.minSpent > 0;
  const safeGoal = isSpentBased ? (marketing?.loyalty?.minSpent || marketing?.loyalty?.targetSpent || 5000) : (marketing?.loyalty?.minVisits || marketing?.loyalty?.targetVisits || 5);
  
  const currentValue = isSpentBased ? (customerStats?.streakSpent || 0) : (customerStats?.streakVisits || 0);
  const isGoalMet = currentValue >= safeGoal && currentValue > 0;

  useEffect(() => {
    if (cartArray.length === 0 && checkoutPhase !== "SUCCESS") {
      setCheckoutPhase("IDLE");
    }
  }, [cartArray.length, checkoutPhase, setCheckoutPhase]);

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePaymentAndOrder = async () => {
    if (paymentMethod === "CASH") {
      processFinalOrder();
      return;
    }

    const res = await loadRazorpayScript();
    if (!res) {
      toast.error("Failed to load Razorpay. Please check your internet connection.");
      return;
    }

    const options = {
      key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_test_Shr9jAx6FTQBh6", 
      amount: Math.round(grandTotal * 100), 
      currency: "INR",
      name: hotelInfo?.name || "Our Restaurant",
      description: "Food Order Payment",
      image: "https://cdn-icons-png.flaticon.com/512/3170/3170733.png", 
      
      handler: function (response: any) {
        toast.success("Payment Successful!");
        processFinalOrder(); 
      },
      
      prefill: { name: "Customer", contact: "9999999999" },
      theme: { color: "#10b981" },
      modal: {
        ondismiss: function() {
          toast.error("Payment cancelled. Order not placed.");
        }
      }
    };

    const paymentObject = new (window as any).Razorpay(options);
    paymentObject.on("payment.failed", function (response: any) {
      toast.error(`Payment Failed: ${response.error.description}`);
    });
    paymentObject.open();
  };

  // 🚨 ROUTES TO THE SEPARATED SUCCESS COMPONENT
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

      {/* 🚨 PREMIUM FIN-TECH PROCESSING SCREEN WITH ANIME CHEF */}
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

              {/* 🚨 THE NEW ANIME CHEF COOKING ANIMATION */}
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
                 <Zap size={8} className="text-white" fill="currentColor"/>
               </span>
               <p className="text-slate-600 text-sm font-semibold tracking-wide" style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic' }}>
                 Fastnorder
               </p>
            </div>
          </div>
        </div>
      )}

      {/* 🚨 ZEPTO-STYLE CLEAN HEADER */}
      <div className="p-3 md:p-4 bg-white/80 backdrop-blur-xl border-b border-slate-100 flex items-center justify-between relative shadow-sm shrink-0 w-full z-20">
        <button onClick={() => setCheckoutPhase("IDLE")} className="w-8 h-8 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-800 font-black active:scale-95 transition-all"><ArrowLeft size={18}/></button>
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
                <div className="w-10 h-10 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 border border-emerald-100"><MapPin size={18}/></div>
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
            <div className={`rounded-[1.25rem] shadow-sm border p-4 animate-slide-up flex flex-col gap-2.5 backdrop-blur-sm ${isGoalMet && !appliedCoupon ? 'bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200' : 'bg-white/80 border-slate-100'}`} style={{animationDelay: '0.05s'}}>
               <h2 className={`text-[9px] font-black uppercase tracking-widest ml-1 flex items-center gap-1.5 ${isGoalMet && !appliedCoupon ? 'text-emerald-800' : 'text-slate-400'}`}>
                 {isGoalMet && !appliedCoupon ? <Sparkles size={12} className="text-emerald-500 animate-pulse"/> : <Ticket size={12} className="text-amber-500"/>} 
                 {isGoalMet && !appliedCoupon ? 'VIP Reward Unlocked!' : 'Apply VIP Offer'}
               </h2>
               
               {isGoalMet && !appliedCoupon ? (
                  <div className="flex flex-col gap-2.5">
                     <p className="text-[11px] font-bold text-emerald-700/80 leading-snug">You've completed your loyalty goal! Apply your reward now.</p>
                     <button onClick={() => {
                       setAppliedCoupon({ 
                          type: marketing?.loyalty?.rewardDiscountType || (marketing?.loyalty?.rewardType === 'PERCENTAGE' ? 'PERCENTAGE' : 'FLAT'), 
                          value: marketing.loyalty.rewardValue || 0,
                          code: marketing.loyalty.couponCode || 'VIP_REWARD'
                       });
                       toast.success("VIP Reward Applied!");
                     }} className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all shadow-md flex items-center justify-center gap-1.5">
                       <CheckCircle2 size={14}/> Apply Reward
                     </button>
                  </div>
               ) : (
                 <div className="flex gap-2">
                   <input 
                     type="text" placeholder="Enter Code..." value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                     className="flex-1 bg-white border border-slate-100 rounded-xl px-3 py-2.5 text-[11px] font-black text-slate-800 tracking-widest outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 uppercase transition-all shadow-inner"
                     disabled={appliedCoupon !== null}
                   />
                   {appliedCoupon ? (
                      <button onClick={() => { setAppliedCoupon(null); setCouponInput(""); }} className="bg-rose-50 text-rose-600 px-4 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest active:scale-95 transition-all shadow-sm border border-rose-100">Remove</button>
                   ) : (
                      <button onClick={handleApplyCoupon} disabled={!couponInput} className="bg-slate-900 text-white px-4 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest disabled:opacity-50 active:scale-95 transition-all shadow-md">Apply</button>
                   )}
                 </div>
               )}
            </div>
          )}

          <div className="bg-white/80 backdrop-blur-sm rounded-[1.25rem] shadow-sm border border-slate-100 overflow-hidden relative animate-slide-up" style={{animationDelay: '0.1s'}}>
            <div className="p-3 bg-slate-50/50 border-b border-slate-100 flex items-center gap-1.5">
               <Receipt size={14} className="text-slate-400"/>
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

                       <div className="text-[9px] font-black text-slate-400 mt-1">₹{c.pricePaid} {c.isComboContext ? 'per combo' : 'each'}</div>
                    </div>
                  </span>
                  
                  <div className="flex flex-col items-end gap-1.5">
                    <span className="font-black text-slate-900">₹{c.pricePaid * c.quantity}</span>
                    <div className="w-[70px]">
                      <CartControls item={c.item} cart={cart} addToCart={addToCart} removeFromCart={removeFromCart} themePrimary="text-emerald-600" isComboContext={c.isComboContext} />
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
              <div className="flex justify-between text-[11px] font-bold text-slate-500"><span>Item Total</span><span>₹{cartSubtotal}</span></div>
              
              {flashDiscountAmount > 0 && (
                <div className="flex justify-between items-center text-[10px] font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded shadow-sm border border-emerald-100">
                  <span className="flex items-center gap-1"><Zap size={10} className="fill-emerald-500"/> Flash Deal</span>
                  <span>-₹{flashDiscountAmount}</span>
                </div>
              )}

              {taxBreakdown.map((tax: any, idx: number) => (
                <div key={idx} className="flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest"><span>{tax.name} ({tax.rate}%)</span><span>₹{tax.amount}</span></div>
              ))}
              {discountAmount > 0 && (
                <div className="flex justify-between text-[10px] font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded shadow-sm border border-emerald-100"><span>Coupon Discount</span><span>-₹{discountAmount}</span></div>
              )}
            </div>
            
            <div className="p-4 flex justify-between items-center bg-white border-t border-slate-100">
              <span className="font-black text-slate-900 text-[11px] uppercase tracking-widest">To Pay</span>
              <span className="font-black text-emerald-600 text-2xl tracking-tight bg-emerald-50 px-3 py-1 rounded-xl border border-emerald-100">₹{grandTotal}</span>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-[1.25rem] shadow-sm border border-slate-100 p-4 animate-slide-up" style={{animationDelay: '0.15s'}}>
            <h2 className="text-[9px] font-black text-slate-400 tracking-widest uppercase mb-3">Pay Using</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <button onClick={() => setPaymentMethod("UPI")} className={`p-3 rounded-xl flex items-center gap-2.5 border transition-all active:scale-95 ${paymentMethod === "UPI" ? 'bg-emerald-50 border-emerald-400 shadow-sm' : 'bg-white border-slate-100 text-slate-500 hover:border-slate-200'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${paymentMethod === "UPI" ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-50 text-slate-400 border border-slate-100'}`}><CreditCard size={14} /></div>
                <span className={`text-[10px] font-black uppercase tracking-widest text-left leading-tight ${paymentMethod === "UPI" ? 'text-emerald-700' : 'text-slate-600'}`}>Pay Online<br/><span className={`text-[7px] ${paymentMethod === "UPI" ? 'text-emerald-600/70' : 'text-slate-400'}`}>UPI / Cards</span></span>
              </button>
              <button onClick={() => setPaymentMethod("CASH")} className={`p-3 rounded-xl flex items-center gap-2.5 border transition-all active:scale-95 ${paymentMethod === "CASH" ? 'bg-emerald-50 border-emerald-400 shadow-sm' : 'bg-white border-slate-100 text-slate-500 hover:border-slate-200'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${paymentMethod === "CASH" ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-50 text-slate-400 border border-slate-100'}`}><Banknote size={14} /></div>
                <span className={`text-[10px] font-black uppercase tracking-widest text-left leading-tight ${paymentMethod === "CASH" ? 'text-emerald-700' : 'text-slate-600'}`}>Pay Cash<br/><span className={`text-[7px] ${paymentMethod === "CASH" ? 'text-emerald-600/70' : 'text-slate-400'}`}>At Table</span></span>
              </button>
            </div>
          </div>

        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-slate-100 p-3 pb-safe z-50 shadow-[0_-5px_15px_rgba(0,0,0,0.03)]">
        <div className="max-w-xl mx-auto flex items-center gap-3">
          <div className="flex flex-col pl-1.5 w-[100px]">
            <span className="text-[9px] uppercase tracking-widest text-emerald-600 font-bold mb-0.5">Total Amount</span>
            <span className="text-xl font-black text-slate-900 tracking-tight leading-none">₹{grandTotal}</span>
          </div>
          <button 
            onClick={handlePaymentAndOrder} 
            disabled={isProcessingPayment || cartArray.length === 0} 
            className="flex-1 bg-emerald-600 text-white font-black py-3.5 rounded-xl active:scale-[0.98] transition-transform shadow-[0_5px_15px_rgba(16,185,129,0.3)] flex justify-center items-center gap-2 text-[11px] tracking-widest uppercase disabled:opacity-50"
          >
            {isProcessingPayment ? "Processing..." : "Place Order"} <ChevronRight size={16}/>
          </button>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { display: none; } 
        .pb-safe { padding-bottom: env(safe-area-inset-bottom, 16px); }
        .animate-slide-up { animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-fade-in { animation: fadeIn 0.3s ease forwards; }
        .animate-fade-in-up { animation: fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        
        @keyframes slideUp { 
          from { transform: translateY(20px); opacity: 0; } 
          to { transform: translateY(0); opacity: 1; } 
        }
        @keyframes fadeIn { 
          from { opacity: 0; } 
          to { opacity: 1; } 
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes shineSlow {
          0% { transform: translateX(-150%) skewX(-15deg); }
          50% { transform: translateX(200%) skewX(-15deg); }
          100% { transform: translateX(200%) skewX(-15deg); }
        }
        @keyframes wiggle {
          0%, 100% { transform: rotate(-5deg); }
          50% { transform: rotate(5deg); }
        }
      `}} />
    </div>
  );
}

function CartControls({ item, cart, addToCart, removeFromCart, themePrimary, isComboContext = false }: any) {
  const safeCart = cart || {};
  const cartKey = isComboContext ? `${item.id}_combo` : item.id;
  
  return safeCart[cartKey] ? (
    <div className="flex items-center rounded-md overflow-hidden h-[26px] w-full bg-white border border-emerald-500 text-emerald-700 shadow-sm">
      <button onClick={() => removeFromCart(item.id, isComboContext)} className="flex-1 h-full flex items-center justify-center font-black text-sm active:bg-emerald-50 transition-colors">−</button>
      <span className={`w-5 text-center font-black text-[10px] text-emerald-600`}>{safeCart[cartKey].quantity}</span>
      <button onClick={() => addToCart(item, isComboContext)} className="flex-1 h-full flex items-center justify-center font-black text-sm active:bg-emerald-50 transition-colors">+</button>
    </div>
  ) : null;
}