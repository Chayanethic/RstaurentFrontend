"use client";
import React from "react";
import { QRCodeSVG } from "qrcode.react";
import { ArrowLeft, CheckCircle2, Camera, Ticket, Receipt, CreditCard, Banknote, MapPin, ShieldCheck, ChevronRight, Zap } from "lucide-react";

const VegMark = () => <div className="w-3 h-3 border-[1.5px] border-emerald-500 flex items-center justify-center p-[1px] rounded-[3px] bg-white shadow-sm shrink-0"><div className="w-full h-full bg-emerald-500 rounded-[1px]"></div></div>;
const NonVegMark = () => <div className="w-3 h-3 border-[1.5px] border-rose-500 flex items-center justify-center p-[1px] rounded-[3px] bg-white shadow-sm shrink-0"><div className="w-full h-full bg-rose-500 rounded-[1px]"></div></div>;

export default function CheckoutScreen({
  checkoutPhase, setCheckoutPhase, hotelInfo, tableNumber, marketing, couponInput, setCouponInput, appliedCoupon, setAppliedCoupon, handleApplyCoupon, 
  cartArray, cartSubtotal, taxBreakdown, flashDiscountAmount, discountAmount, grandTotal, formatTime, paymentMethod, setPaymentMethod, processFinalOrder, isProcessingPayment, fileInputRef, handleSelfieCapture
}: any) {

  if (checkoutPhase === "SUCCESS") {
    return (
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
    );
  }

  return (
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
          
          <div className="bg-white rounded-[1.5rem] shadow-sm border border-slate-200 p-5 md:p-6 animate-slide-up">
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
            <div className="bg-white rounded-[1.5rem] shadow-sm border border-slate-200 p-5 animate-slide-up flex flex-col gap-3" style={{animationDelay: '0.05s'}}>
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
                <div key={c.isComboContext ? `${c.item.id}_combo` : c.item.id} className="flex justify-between items-start text-xs md:text-sm font-bold text-slate-800">
                  <span className="flex items-start gap-2">
                    <div className="mt-0.5">{c.item.isVeg ? <VegMark /> : <NonVegMark />}</div>
                    <span>
                       <span className="text-emerald-500 mr-2">{c.quantity}x</span> {c.item.name} 
                       {c.isComboContext && <span className="ml-1 text-[8px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded uppercase tracking-widest">Combo</span>}
                    </span>
                  </span>
                  <span className="font-black">₹{c.pricePaid * c.quantity}</span>
                </div>
              ))}
            </div>

            <div className="pt-5 border-t border-dashed border-slate-200 space-y-3">
              <div className="flex justify-between text-xs font-bold text-slate-500"><span>Item Total</span><span>₹{cartSubtotal}</span></div>
              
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
  );
}