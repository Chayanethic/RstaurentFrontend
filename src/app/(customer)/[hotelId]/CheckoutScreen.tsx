"use client";
import React from "react";
import { ArrowLeft, CheckCircle2, Camera, Ticket, Receipt, CreditCard, Banknote, MapPin, ShieldCheck, ChevronRight, Zap, Sparkles } from "lucide-react";
import toast from "react-hot-toast";

const VegMark = () => <div className="w-3 h-3 border-[1.5px] border-emerald-500 flex items-center justify-center p-[1px] rounded-[3px] bg-white shadow-sm shrink-0"><div className="w-full h-full bg-emerald-500 rounded-[1px]"></div></div>;
const NonVegMark = () => <div className="w-3 h-3 border-[1.5px] border-rose-500 flex items-center justify-center p-[1px] rounded-[3px] bg-white shadow-sm shrink-0"><div className="w-full h-full bg-rose-500 rounded-[1px]"></div></div>;

export default function CheckoutScreen({
  checkoutPhase, setCheckoutPhase, hotelInfo, tableNumber, marketing, couponInput, setCouponInput, appliedCoupon, setAppliedCoupon, handleApplyCoupon, 
  cartArray, cartSubtotal, taxBreakdown, flashDiscountAmount, discountAmount, grandTotal, formatTime, paymentMethod, setPaymentMethod, processFinalOrder, isProcessingPayment, fileInputRef, handleSelfieCapture,
  customerStats, customer
}: any) {

  // 🚨 VIP GOAL CALCULATIONS FOR SMART CHECKOUT INTERCEPT
  const isSpentBased = marketing?.loyalty?.conditionType === 'SPENT' || marketing?.loyalty?.minSpent > 0;
  const safeGoal = isSpentBased ? (marketing?.loyalty?.minSpent || marketing?.loyalty?.targetSpent || 5000) : (marketing?.loyalty?.minVisits || marketing?.loyalty?.targetVisits || 5);
  const currentValue = isSpentBased ? (customerStats?.spent || 0) : (customerStats?.visits || 0);
  
  const usedRewards = parseInt(typeof window !== 'undefined' ? localStorage.getItem(`vip_used_${customer?.id}`) || '0' : '0');
  const earnedRewards = Math.floor(currentValue / safeGoal);
  const isGoalMet = earnedRewards > usedRewards;

  // 🚨 RAZORPAY SCRIPT LOADER
  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  // 🚨 MASTER PAYMENT HANDLER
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
      
      prefill: {
        name: "Test Customer",
        contact: "9999999999",
      },
      theme: {
        color: "#10b981", 
      },
      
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

  if (checkoutPhase === "SUCCESS") {
    return (
      <div className="h-[100dvh] w-full bg-slate-50 flex flex-col items-center justify-center p-6 text-center relative z-50 overflow-hidden">
        
        {/* Decorative background confetti/blobs */}
        <div className="absolute top-10 left-10 w-32 h-32 bg-emerald-200 rounded-full mix-blend-multiply filter blur-2xl opacity-50 animate-pulse"></div>
        <div className="absolute bottom-10 right-10 w-40 h-40 bg-indigo-200 rounded-full mix-blend-multiply filter blur-2xl opacity-50 animate-pulse" style={{ animationDelay: "1s" }}></div>

        <div className="w-full max-w-2xl mx-auto relative z-10 flex flex-col items-center">
          
          {/* Animated Bouncing & Pulsing Checkmark */}
          <div className="relative w-32 h-32 flex items-center justify-center mb-6">
            <div className="absolute inset-0 bg-emerald-400 rounded-full animate-ping opacity-20"></div>
            <div className="absolute inset-2 bg-emerald-300 rounded-full animate-pulse opacity-30"></div>
            <div className="relative z-10 w-24 h-24 bg-gradient-to-br from-emerald-400 to-emerald-600 text-white rounded-full flex items-center justify-center shadow-[0_10px_40px_rgba(16,185,129,0.4)] animate-[pop_0.6s_cubic-bezier(0.175,0.885,0.32,1.275)_forwards]">
              <CheckCircle2 size={48} strokeWidth={2.5} />
            </div>
          </div>
          
          {/* Staggered Text Reveal */}
          <h1 className="text-4xl font-black text-slate-900 tracking-tight animate-[slideUpFade_0.5s_ease-out_0.2s_forwards] opacity-0 translate-y-4">
            Order Placed!
          </h1>
          
          <div className="animate-[slideUpFade_0.5s_ease-out_0.3s_forwards] opacity-0 translate-y-4 mt-4">
            <p className="text-slate-500 font-bold text-xs bg-white px-6 py-3 rounded-xl border border-slate-200 shadow-sm uppercase tracking-widest">
              Table {tableNumber} • Successfully sent request to Kitchen
            </p>
          </div>
          
          {/* Restored Original Colorful Camera Card with Shine Effect */}
          <div className="w-full max-w-sm bg-gradient-to-br from-indigo-500 to-teal-600 rounded-[2.5rem] p-10 mt-12 shadow-2xl relative overflow-hidden text-left border border-white/20 animate-[slideUpFade_0.5s_ease-out_0.4s_forwards] opacity-0 translate-y-4 group">
            
            {/* The moving shine effect */}
            <div className="absolute top-0 bottom-0 w-1/2 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 translate-x-[-150%] animate-[shine_3s_infinite_ease-in-out]"></div>
            
            <Camera className="absolute -right-6 -top-6 text-white/10 group-hover:scale-110 group-hover:-rotate-12 transition-transform duration-700 ease-out" size={160}/>
            
            <h2 className="text-2xl font-black text-white mb-2 relative z-10 leading-tight">Flex your food!</h2>
            <p className="text-white/80 text-[11px] font-medium mb-8 relative z-10">Snap a pic with our filter.</p>
            
            <button onClick={() => fileInputRef.current?.click()} className="w-full bg-white text-indigo-600 py-4 rounded-2xl font-black active:scale-95 transition-transform text-[11px] uppercase tracking-widest shadow-xl flex justify-center items-center gap-2 relative z-10 hover:-translate-y-0.5">
              <Camera size={18}/> Take Selfie
            </button>
            <input type="file" accept="image/*" capture="user" ref={fileInputRef} className="hidden" onChange={handleSelfieCapture} />
          </div>
          
          <button onClick={() => setCheckoutPhase("IDLE")} className="mt-12 text-slate-400 font-black text-[11px] uppercase tracking-widest border-b-2 border-transparent hover:border-slate-400 pb-1 transition-all animate-[slideUpFade_0.5s_ease-out_0.5s_forwards] opacity-0 translate-y-4">
            Return to Menu
          </button>
        </div>

        <style dangerouslySetInnerHTML={{__html: `
          @keyframes pop {
            0% { transform: scale(0.3); opacity: 0; }
            50% { transform: scale(1.1); opacity: 1; }
            70% { transform: scale(0.9); opacity: 1; }
            100% { transform: scale(1); opacity: 1; }
          }
          @keyframes slideUpFade {
            from { transform: translateY(20px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }
          @keyframes shine {
            0% { transform: translateX(-150%) skewX(-12deg); }
            20% { transform: translateX(250%) skewX(-12deg); }
            100% { transform: translateX(250%) skewX(-12deg); }
          }
        `}} />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col w-full h-[100dvh] bg-slate-50 relative z-50 animate-fade-in overflow-hidden">
      
      {/* 🚨 PREMIUM FULL-SCREEN LOADING OVERLAY */}
      {isProcessingPayment && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-900/60 backdrop-blur-xl animate-fade-in">
          <div className="relative flex flex-col items-center">
            
            {/* High-Tech Bi-Directional Spinners */}
            <div className="relative w-28 h-28 mb-8 flex items-center justify-center">
              <div className="absolute inset-0 border-4 border-white/10 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-emerald-400 border-t-transparent rounded-full animate-[spin_1s_linear_infinite]"></div>
              <div className="absolute inset-3 border-4 border-indigo-400 border-b-transparent rounded-full animate-[spin_1.5s_linear_infinite_reverse]"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-10 h-10 bg-white rounded-full animate-ping opacity-30"></div>
                <ShieldCheck className="absolute text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]" size={28} />
              </div>
            </div>
            
            {/* Dynamic Loading Text */}
            <h3 className="text-2xl font-black text-white tracking-tight mb-2 animate-pulse drop-shadow-md">
              {paymentMethod === "CASH" ? "Confirming Order..." : "Securing Payment..."}
            </h3>
            <p className="text-white/70 text-[10px] uppercase tracking-widest font-bold">
              Please do not close this window
            </p>
          </div>
        </div>
      )}

      <div className="p-4 md:p-6 bg-white border-b border-slate-200 flex items-center justify-center relative shadow-sm shrink-0 w-full">
        <button onClick={() => setCheckoutPhase("IDLE")} className="absolute left-4 md:left-6 w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-800 font-black active:scale-95 transition-all"><ArrowLeft size={18}/></button>
        <div className="flex flex-col text-center">
          <h1 className="text-base md:text-lg font-black text-slate-900 tracking-tight leading-none">Checkout</h1>
          <span className="text-[10px] md:text-xs font-bold text-slate-500 mt-1">{hotelInfo?.name || "Restaurant"}</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto w-full custom-scrollbar bg-slate-50/50">
        <div className="max-w-2xl mx-auto p-4 md:p-8 space-y-4 md:space-y-6 pb-[120px] md:pb-8">
          
          <div className="bg-white rounded-[1.5rem] shadow-sm border border-slate-200 p-4 animate-slide-up">
            <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2"><MapPin size={14}/> Dining Info</h2>
            <div className="flex justify-between items-center bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-0.5">Table Number</p>
                <p className="text-xl font-black text-slate-900">{tableNumber}</p>
              </div>
              <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center shadow-sm border border-emerald-200"><CheckCircle2 size={20}/></div>
            </div>
          </div>

          {/* 🚨 SMART VIP REWARD INTERCEPT */}
          {marketing?.loyalty?.isActive && (
            <div className={`rounded-[1.5rem] shadow-sm border p-4 animate-slide-up flex flex-col gap-3 ${isGoalMet && !appliedCoupon ? 'bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200' : 'bg-white border-slate-200'}`} style={{animationDelay: '0.05s'}}>
               <h2 className={`text-[10px] font-black uppercase tracking-widest ml-1 flex items-center gap-1.5 ${isGoalMet && !appliedCoupon ? 'text-emerald-800' : 'text-slate-400'}`}>
                 {isGoalMet && !appliedCoupon ? <Sparkles size={14} className="text-emerald-500 animate-pulse"/> : <Ticket size={12} className="text-amber-500"/>} 
                 {isGoalMet && !appliedCoupon ? 'VIP Reward Unlocked!' : 'Apply VIP Offer'}
               </h2>
               
               {isGoalMet && !appliedCoupon ? (
                  <div className="flex flex-col gap-3 mt-1">
                     <p className="text-xs font-bold text-emerald-700/80 leading-snug">You've completed your loyalty goal! Apply your reward now.</p>
                     <button onClick={() => {
                       setAppliedCoupon({ 
                          type: marketing?.loyalty?.rewardDiscountType || (marketing?.loyalty?.rewardType === 'PERCENTAGE' ? 'PERCENTAGE' : 'FLAT'), 
                          value: marketing.loyalty.rewardValue || 0,
                          code: marketing.loyalty.couponCode || 'VIP_REWARD'
                       });
                       toast.success("VIP Reward Applied!");
                     }} className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-3 rounded-xl text-[11px] font-black uppercase tracking-widest active:scale-95 transition-all shadow-md flex items-center justify-center gap-2">
                       <CheckCircle2 size={16}/> Apply Reward
                     </button>
                  </div>
               ) : (
                 <div className="flex gap-2">
                   <input 
                     type="text" placeholder="Enter Code..." value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                     className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs font-black text-slate-800 tracking-widest outline-none focus:border-amber-500 uppercase transition-all shadow-inner"
                     disabled={appliedCoupon !== null}
                   />
                   {appliedCoupon ? (
                      <button onClick={() => { setAppliedCoupon(null); setCouponInput(""); }} className="bg-rose-100 text-rose-600 px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all shadow-sm">Remove</button>
                   ) : (
                      <button onClick={handleApplyCoupon} disabled={!couponInput} className="bg-slate-900 text-white px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest disabled:opacity-50 active:scale-95 transition-all shadow-md">Apply</button>
                   )}
                 </div>
               )}
            </div>
          )}

          <div className="bg-white rounded-[1.5rem] shadow-sm border border-slate-200 p-5 animate-slide-up" style={{animationDelay: '0.1s'}}>
            <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2"><Receipt size={14}/> Bill Details</h2>
            <div className="space-y-3 mb-4">
              {cartArray.map((c: any) => (
                <div key={c.isComboContext ? `${c.item.id}_combo` : c.item.id} className="flex justify-between items-start text-xs font-bold text-slate-800">
                  <span className="flex items-start gap-2">
                    <div className="mt-0.5">{c.item.isVeg ? <VegMark /> : <NonVegMark />}</div>
                    <span>
                       <span className="text-emerald-500 mr-2">{c.quantity}x</span> {c.item.name} 
                       {c.isComboContext && <span className="ml-1 text-[8px] bg-purple-100 text-purple-700 px-1 py-0.5 rounded uppercase tracking-widest">Combo</span>}
                    </span>
                  </span>
                  <span className="font-black">₹{c.pricePaid * c.quantity}</span>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-dashed border-slate-200 space-y-2.5">
              <div className="flex justify-between text-xs font-bold text-slate-500"><span>Subtotal</span><span>₹{cartSubtotal}</span></div>
              
              {flashDiscountAmount > 0 && (
                <div className="flex justify-between items-center text-xs font-black text-orange-500 bg-orange-50 p-2 rounded-lg border border-orange-200 shadow-sm mt-2">
                  <div className="flex flex-col">
                    <span className="flex items-center gap-1"><Zap size={12} className="fill-orange-500"/> Flash Deal ({marketing.settings.flashDealDiscount}% OFF)</span>
                    <span className="text-[8px] text-orange-400 uppercase tracking-widest mt-0.5">Valid until {formatTime(marketing.settings.flashDealEndTime)}</span>
                  </div>
                  <span>-₹{flashDiscountAmount}</span>
                </div>
              )}

              {taxBreakdown.map((tax: any, idx: number) => (
                <div key={idx} className="flex justify-between text-xs font-bold text-slate-500"><span>{tax.name} ({tax.rate}%)</span><span>₹{tax.amount}</span></div>
              ))}
              {discountAmount > 0 && (
                <div className="flex justify-between text-xs font-black text-emerald-600 bg-emerald-50 p-2 rounded-lg border border-emerald-100"><span>Coupon Discount</span><span>-₹{discountAmount}</span></div>
              )}
            </div>
            
            <div className="flex justify-between items-center pt-4 border-t border-slate-200 mt-4">
              <span className="font-black text-slate-900 text-sm uppercase tracking-widest">To Pay</span>
              <span className="font-black text-slate-900 text-2xl tracking-tight">₹{grandTotal}</span>
            </div>
          </div>

          <div className="space-y-3 animate-slide-up" style={{animationDelay: '0.15s'}}>
            <h2 className="text-[10px] md:text-xs font-black text-slate-400 uppercase tracking-widest pl-2">Select Payment Method</h2>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setPaymentMethod("UPI")} className={`p-4 md:p-5 rounded-[1.25rem] flex flex-col items-center gap-2 border-2 transition-all active:scale-95 ${paymentMethod === "UPI" ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-md' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                <CreditCard size={20} className={paymentMethod === "UPI" ? 'text-blue-500' : 'text-slate-400'} />
                <span className="text-[9px] font-black uppercase tracking-widest text-center">Pay Online<br/><span className="text-[7px] opacity-70">(Cards / UPI)</span></span>
              </button>
              <button onClick={() => setPaymentMethod("CASH")} className={`p-4 md:p-5 rounded-[1.25rem] flex flex-col items-center gap-2 border-2 transition-all active:scale-95 ${paymentMethod === "CASH" ? 'bg-emerald-50 border-emerald-500 text-emerald-700 shadow-md' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                <Banknote size={20} className={paymentMethod === "CASH" ? 'text-emerald-500' : 'text-slate-400'} />
                <span className="text-[9px] font-black uppercase tracking-widest mt-1.5">Pay Cash</span>
              </button>
            </div>
          </div>

        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-slate-200 p-4 pb-safe z-50 w-full shadow-[0_-10px_30px_rgba(0,0,0,0.08)]">
        <div className="max-w-2xl mx-auto">
          {/* 🚨 PREMIUM SHINE BUTTON WITH SCALE PHYSICS */}
          <button 
            onClick={handlePaymentAndOrder} 
            disabled={isProcessingPayment} 
            className="group relative overflow-hidden w-full bg-slate-900 text-white font-black py-4 rounded-[1rem] active:scale-95 transition-transform disabled:opacity-90 shadow-[0_15px_30px_rgba(0,0,0,0.2)] flex justify-between items-center px-5 border border-slate-800"
          >
            {/* Continuous Glass Shine Effect */}
            <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent group-hover:animate-[shine_1.5s_ease-in-out_infinite] animate-[shine_3s_ease-in-out_infinite]"></div>
            
            <div className="flex flex-col text-left relative z-10">
              <span className="text-base tracking-tight">₹{grandTotal}</span>
              <span className="text-[8px] uppercase tracking-widest text-slate-400">Total Amount</span>
            </div>
            <span className="text-[10px] uppercase tracking-widest flex items-center gap-1 relative z-10">
              Place Order <ChevronRight size={14}/>
            </span>
          </button>
        </div>
      </div>

      {/* Embedded Animation Keyframes */}
      <style dangerouslySetInnerHTML={{__html: `
        .animate-slide-up { animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes pop {
          0% { transform: scale(0.3); opacity: 0; }
          50% { transform: scale(1.1); opacity: 1; }
          70% { transform: scale(0.9); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes slideUpFade {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes shine {
          0% { transform: translateX(-150%) skewX(-12deg); }
          20% { transform: translateX(250%) skewX(-12deg); }
          100% { transform: translateX(250%) skewX(-12deg); }
        }
      `}} />
    </div>
  );
}