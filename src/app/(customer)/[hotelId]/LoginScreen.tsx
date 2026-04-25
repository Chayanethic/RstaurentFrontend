"use client";
import React from "react";
import { Utensils, MapPin } from "lucide-react";

export default function LoginScreen({ hotelInfo, authStep, name, setName, phone, setPhone, otp, setOtp, isAuthenticating, handleSendOTP, handleVerifyOTP }: any) {
  return (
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
  );
}