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
    // 🚨 FIX: min-h-[100dvh] ensures it fits perfectly between Safari's top and bottom bars
    <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 relative z-10 w-full min-h-[100dvh] pb-safe overflow-hidden selection:bg-emerald-200">
      
      {/* Decorative Background Glow (Hardware Accelerated for smooth iOS rendering) */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[300px] h-[300px] bg-emerald-400/20 rounded-full blur-[100px] pointer-events-none transform-gpu"></div>

      {/* 🚨 iOS Frosted Glass Effect */}
      <div className="bg-white/80 backdrop-blur-2xl p-6 sm:p-10 rounded-[2.5rem] shadow-[0_8px_40px_rgba(0,0,0,0.06)] w-full max-w-md border border-white/60 relative animate-slide-up ios-glass">
        
        <div className="text-center mb-8 relative z-10">
          <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-emerald-400 to-teal-500 text-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-[0_8px_20px_rgba(16,185,129,0.25)] transform -rotate-6 hover:rotate-0 transition-transform duration-500">
            <Utensils className="w-6 h-6 sm:w-8 sm:h-8"/>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">{hotelInfo?.name || "Welcome"}</h1>
          <p className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1 mt-1.5 uppercase tracking-widest">
            <MapPin size={12} className="text-emerald-500"/> {hotelInfo?.address || "Dine-In App"}
          </p>
        </div>

        {authStep === "PHONE" ? (
          <form onSubmit={handleSendOTP} className="space-y-4 relative z-10 animate-fade-in">
            
            {/* Premium Input: Name */}
            <div className="relative group">
              <input 
                type="text" required value={name} onChange={(e) => setName(e.target.value)} 
                // 🚨 FIX: text-[16px] is MANDATORY to stop Safari from auto-zooming!
                className="w-full bg-slate-50/80 border border-slate-200 rounded-2xl px-5 py-3.5 pt-6 font-bold text-slate-800 text-[16px] focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all shadow-sm peer appearance-none" 
                placeholder=" " 
              />
              <label className="absolute left-5 top-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest transition-all peer-focus:-translate-y-2 peer-focus:text-[9px] peer-focus:text-emerald-600 peer-[:not(:placeholder-shown)]:-translate-y-2 peer-[:not(:placeholder-shown)]:text-[9px] pointer-events-none">
                Your Name
              </label>
            </div>

            {/* Premium Input: Phone */}
            <div className="relative group">
              <div className="flex rounded-2xl overflow-hidden border border-slate-200 bg-slate-50/80 focus-within:border-emerald-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-emerald-500/10 transition-all shadow-sm relative">
                <span className="pl-5 pr-2 py-3.5 pt-6 font-black text-slate-400 text-[16px] flex items-center border-r border-slate-200/50">+91</span>
                <input 
                  type="tel" maxLength={10} required value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} 
                  // 🚨 FIX: text-[16px] prevents Safari zoom here as well.
                  className="w-full bg-transparent px-3 py-3.5 pt-6 font-black text-slate-800 outline-none tracking-widest text-[16px] peer appearance-none" 
                  placeholder=" "
                />
                <label className="absolute left-[70px] top-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest transition-all peer-focus:-translate-y-2 peer-focus:text-[9px] peer-focus:text-emerald-600 peer-[:not(:placeholder-shown)]:-translate-y-2 peer-[:not(:placeholder-shown)]:text-[9px] pointer-events-none">
                  Mobile Number
                </label>
              </div>
            </div>

            <button type="submit" disabled={isAuthenticating || phone.length < 10 || !name} className="w-full mt-4 bg-slate-900 hover:bg-slate-800 text-white font-black h-[54px] rounded-2xl text-[11px] uppercase tracking-widest active:scale-[0.98] transition-all disabled:opacity-50 disabled:active:scale-100 shadow-[0_8px_20px_rgba(0,0,0,0.12)] flex items-center justify-center gap-2 transform-gpu">
              {isAuthenticating ? <><Loader2 size={16} className="animate-spin"/> Sending...</> : <>Enter Menu <ArrowRight size={16}/></>}
            </button>
            <p className="text-[9px] font-bold text-slate-400 text-center mt-3 flex items-center justify-center gap-1">
              <ShieldCheck size={12}/> Secure connection
            </p>
          </form>

        ) : (
          
          <form onSubmit={handleVerifyOTP} className="space-y-5 relative z-10 animate-slide-up">
            
            <div className="bg-slate-50/80 border border-slate-100 rounded-2xl p-3.5 flex justify-between items-center shadow-inner">
               <div className="flex flex-col">
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">OTP Sent to</span>
                  <span className="text-sm font-black text-slate-800">+91 {phone}</span>
               </div>
               <button type="button" onClick={() => window.location.reload()} className="w-8 h-8 bg-white border border-slate-200 rounded-full flex items-center justify-center shadow-sm text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition-colors active:scale-95">
                 <Edit3 size={14}/>
               </button>
            </div>

            <div className="flex flex-col items-center gap-3">
              <p className="text-xs font-bold text-slate-500">Enter the 6-digit code</p>
              
              {/* 🚨 FIX: Perfect OTP Sizing so it DOES NOT wrap on iPhone SE/13 Mini */}
              <div className="flex justify-center gap-1.5 sm:gap-2.5 w-full" onPaste={handlePaste}>
                {otpArray.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => { inputRefs.current[index] = el; }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    className="w-10 h-12 sm:w-12 sm:h-14 bg-white border border-slate-200 rounded-xl text-center text-xl font-black text-slate-800 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all shadow-sm appearance-none"
                  />
                ))}
              </div>
            </div>

            <button type="submit" disabled={isAuthenticating || otpArray.join('').length < 6} className="w-full mt-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-black h-[54px] rounded-2xl text-[11px] uppercase tracking-widest active:scale-[0.98] transition-all disabled:opacity-50 disabled:active:scale-100 shadow-[0_8px_25px_rgba(16,185,129,0.3)] flex items-center justify-center gap-2 transform-gpu">
              {isAuthenticating ? <><Loader2 size={16} className="animate-spin"/> Verifying...</> : <><CheckCircle2 size={16}/> Verify & Enter</>}
            </button>
          </form>
        )}
      </div>

      {/* 🚨 iOS / Safari Specific CSS Hacks */}
      <style dangerouslySetInnerHTML={{__html: `
        .pb-safe { padding-bottom: env(safe-area-inset-bottom, 16px); }
        .animate-fade-in { animation: fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; } 
        .animate-slide-up { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } } 
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } } 
        
        /* Force hardware acceleration on iOS for glass effect */
        @supports (-webkit-backdrop-filter: none) {
          .ios-glass {
            -webkit-backdrop-filter: blur(24px);
            backdrop-filter: blur(24px);
            background-color: rgba(255, 255, 255, 0.75);
          }
        }

        /* Prevent auto-zoom on inputs in Safari */
        input[type="text"], input[type="tel"] {
          font-size: 16px !important;
        }
      `}} />
    </div>
  );
}