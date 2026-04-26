"use client";
import React, { useRef, useState, useEffect } from "react";
import { Utensils, MapPin, ArrowRight, ShieldCheck, CheckCircle2, Loader2, Edit3 } from "lucide-react";

export default function LoginScreen({ hotelInfo, authStep, name, setName, phone, setPhone, otp, setOtp, isAuthenticating, handleSendOTP, handleVerifyOTP }: any) {
  
  // 🚨 PREMIUM 6-BOX OTP LOGIC
  const [otpArray, setOtpArray] = useState<string[]>(['', '', '', '', '', '']);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Automatically sync the array to the parent "otp" string state whenever it changes
  useEffect(() => {
    setOtp(otpArray.join(''));
  }, [otpArray, setOtp]);

  const handleOtpChange = (index: number, value: string) => {
    if (isNaN(Number(value))) return;

    const newOtp = [...otpArray];
    // Take only the last character if they somehow type multiple
    newOtp[index] = value.substring(value.length - 1);
    setOtpArray(newOtp);

    // Auto-focus next input
    if (value !== '' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpArray[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').slice(0, 6).replace(/\D/g, '');
    if (pastedData) {
      const newOtp = [...otpArray];
      for (let i = 0; i < pastedData.length; i++) {
        if (i < 6) newOtp[i] = pastedData[i];
      }
      setOtpArray(newOtp);
      // Auto focus the last filled box
      const nextIndex = Math.min(pastedData.length, 5);
      inputRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4 relative z-10 w-full min-h-[100dvh]">
      
      {/* Decorative Background Glow for Premium Feel */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[300px] h-[300px] bg-emerald-400/20 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="bg-white/90 backdrop-blur-2xl p-8 sm:p-10 rounded-[2.5rem] shadow-[0_20px_60px_rgba(0,0,0,0.08)] w-full max-w-md border border-white relative overflow-hidden animate-slide-up">
        
        <div className="text-center mb-8 relative z-10">
          <div className="w-16 h-16 bg-gradient-to-br from-emerald-400 to-teal-500 text-white rounded-[1.5rem] flex items-center justify-center mx-auto mb-5 shadow-[0_10px_30px_rgba(16,185,129,0.3)] transform -rotate-6 hover:rotate-0 transition-transform duration-500">
            <Utensils size={32}/>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">{hotelInfo?.name || "Welcome"}</h1>
          <p className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1.5 mt-2 uppercase tracking-widest">
            <MapPin size={12} className="text-emerald-500"/> {hotelInfo?.address || "Dine-In App"}
          </p>
        </div>

        {authStep === "PHONE" ? (
          <form onSubmit={handleSendOTP} className="space-y-5 relative z-10 animate-fade-in">
            
            {/* Premium Input: Name */}
            <div className="relative group">
              <input 
                type="text" required value={name} onChange={(e) => setName(e.target.value)} 
                className="w-full bg-slate-50/50 border-2 border-slate-100 rounded-2xl px-5 py-4 pt-6 font-bold text-slate-800 text-sm focus:border-emerald-500 focus:bg-white outline-none transition-all shadow-sm peer" 
                placeholder=" " 
              />
              <label className="absolute left-5 top-4 text-xs font-bold text-slate-400 uppercase tracking-widest transition-all peer-focus:-translate-y-2 peer-focus:text-[9px] peer-focus:text-emerald-600 peer-[:not(:placeholder-shown)]:-translate-y-2 peer-[:not(:placeholder-shown)]:text-[9px] pointer-events-none">
                Your Name
              </label>
            </div>

            {/* Premium Input: Phone */}
            <div className="relative group">
              <div className="flex rounded-2xl overflow-hidden border-2 border-slate-100 bg-slate-50/50 focus-within:border-emerald-500 focus-within:bg-white transition-all shadow-sm relative">
                <span className="pl-5 pr-2 py-4 pt-6 font-black text-slate-400 text-sm flex items-center border-r border-slate-200/50">+91</span>
                <input 
                  type="tel" maxLength={10} required value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} 
                  className="w-full bg-transparent px-3 py-4 pt-6 font-black text-slate-800 outline-none tracking-widest text-sm peer" 
                  placeholder=" "
                />
                <label className="absolute left-[70px] top-4 text-xs font-bold text-slate-400 uppercase tracking-widest transition-all peer-focus:-translate-y-2 peer-focus:text-[9px] peer-focus:text-emerald-600 peer-[:not(:placeholder-shown)]:-translate-y-2 peer-[:not(:placeholder-shown)]:text-[9px] pointer-events-none">
                  Mobile Number
                </label>
              </div>
            </div>

            <button type="submit" disabled={isAuthenticating || phone.length < 10 || !name} className="w-full mt-6 bg-slate-900 hover:bg-slate-800 text-white font-black py-4.5 rounded-2xl text-[11px] uppercase tracking-widest active:scale-95 transition-all disabled:opacity-50 disabled:active:scale-100 shadow-[0_10px_30px_rgba(0,0,0,0.15)] flex items-center justify-center gap-2">
              {isAuthenticating ? <><Loader2 size={16} className="animate-spin"/> Sending OTP...</> : <>Enter Menu <ArrowRight size={16}/></>}
            </button>
            <p className="text-[9px] font-bold text-slate-400 text-center mt-4 flex items-center justify-center gap-1">
              <ShieldCheck size={12}/> Secure connection
            </p>
          </form>

        ) : (
          
          <form onSubmit={handleVerifyOTP} className="space-y-6 relative z-10 animate-slide-up">
            
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex justify-between items-center shadow-inner">
               <div className="flex flex-col">
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">OTP Sent to</span>
                  <span className="text-sm font-black text-slate-800">+91 {phone}</span>
               </div>
               <button type="button" onClick={() => window.location.reload()} className="w-8 h-8 bg-white border border-slate-200 rounded-full flex items-center justify-center shadow-sm text-slate-500 hover:text-emerald-600 transition-colors active:scale-95">
                 <Edit3 size={14}/>
               </button>
            </div>

            <div className="flex flex-col items-center gap-3">
              <p className="text-xs font-bold text-slate-500">Enter the 6-digit code</p>
              
              <div className="flex justify-center gap-2 sm:gap-3 w-full" onPaste={handlePaste}>
                {otpArray.map((digit, index) => (
                  <input
                    key={index}
                    // 🚨 FIX: Added curly braces so it returns void instead of the element!
                    ref={(el) => { inputRefs.current[index] = el; }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    className="w-12 h-14 sm:w-14 sm:h-16 bg-white border-2 border-slate-200 rounded-xl text-center text-xl sm:text-2xl font-black text-slate-800 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all shadow-sm"
                  />
                ))}
              </div>
            </div>

            <button type="submit" disabled={isAuthenticating || otpArray.join('').length < 6} className="w-full mt-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-black py-4.5 rounded-2xl text-[11px] uppercase tracking-widest active:scale-95 transition-all disabled:opacity-50 disabled:active:scale-100 shadow-[0_10px_30px_rgba(16,185,129,0.3)] flex items-center justify-center gap-2">
              {isAuthenticating ? <><Loader2 size={16} className="animate-spin"/> Verifying...</> : <><CheckCircle2 size={16}/> Verify & Enter</>}
            </button>
          </form>
        )}
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        .animate-fade-in { animation: fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; } 
        .animate-fade-in-up { animation: fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-slide-up { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } } 
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(30px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } } 
      `}} />
    </div>
  );
}