"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Outfit } from "next/font/google";
import { ChefHat, ArrowRight, Smartphone, Zap, BarChart3, ShieldCheck, PlayCircle, CheckCircle2, TrendingUp, Banknote, LayoutDashboard, Users, Activity } from "lucide-react";

// 🚨 IMPORTING THE PREMIUM SAAS FONT
const outfit = Outfit({ subsets: ["latin"] });

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className={`min-h-screen bg-[#F8FAFC] text-slate-800 selection:bg-emerald-200 selection:text-emerald-900 overflow-x-hidden ${outfit.className}`}>
      
      {/* Soft Ambient Background */}
      <div className="absolute top-0 inset-x-0 h-[800px] bg-gradient-to-b from-emerald-50 via-teal-50/20 to-transparent pointer-events-none blur-3xl"></div>
      
      {/* 1. GLASSMORPHISM NAVBAR */}
      <nav className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ${scrolled ? "bg-white/70 backdrop-blur-xl border-b border-slate-200/50 py-3 shadow-sm" : "bg-transparent py-6"}`}>
        <div className="max-w-7xl mx-auto px-6 flex justify-between items-center">
          <div className="flex items-center gap-2 group cursor-pointer">
            <div className="w-9 h-9 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center text-white shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
              <ChefHat size={18} />
            </div>
            <span className="text-xl font-bold text-slate-900 tracking-tight">DigitalDining<span className="text-emerald-500">.</span></span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-500">
            <Link href="#features" className="hover:text-emerald-600 transition-colors">Features</Link>
            <Link href="#roi" className="hover:text-emerald-600 transition-colors">Benefits</Link>
            <Link href="/contact" className="hover:text-emerald-600 transition-colors">Contact</Link>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm font-semibold text-slate-600 hover:text-emerald-600 transition-colors hidden sm:block">Login</Link>
            <Link href="/login" className="bg-slate-900 text-white hover:bg-slate-800 px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-wide transition-all shadow-lg shadow-slate-900/10 active:scale-95">
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* 2. ELEGANT HERO SECTION */}
      <section className="relative pt-36 pb-10 px-6 max-w-7xl mx-auto text-center animate-fade-in-up z-10">
        <div className="max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-slate-200/60 text-emerald-600 text-[10px] font-bold uppercase tracking-widest mb-6 shadow-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Intelligent Restaurant OS
          </div>
          
          {/* Refined, Elegant Typography */}
          <h1 className="text-5xl md:text-6xl lg:text-[4rem] font-bold text-slate-900 tracking-tight leading-[1.1] mb-6">
            The operating system for <br className="hidden md:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-teal-500">modern restaurants.</span>
          </h1>
          
          <p className="text-lg md:text-xl text-slate-500 font-normal mb-10 max-w-2xl mx-auto leading-relaxed">
            Eliminate ordering errors, increase table turnover by 30%, and automate your daily finances with our beautiful all-in-one platform.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Link href="/login" className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-4 rounded-2xl text-sm font-bold shadow-xl shadow-emerald-500/20 active:scale-95 transition-all flex items-center justify-center gap-2">
              Start your free trial <ArrowRight size={18} />
            </Link>
            <button className="w-full sm:w-auto bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-8 py-4 rounded-2xl text-sm font-bold shadow-sm active:scale-95 transition-all flex items-center justify-center gap-2">
              <PlayCircle size={18} className="text-emerald-500" /> Watch the video
            </button>
          </div>
        </div>

        {/* 🚨 THE FLOATING DASHBOARD PREVIEW (Huge visual upgrade) */}
        <div className="relative max-w-5xl mx-auto mt-8 animate-float">
          {/* Fade out bottom to blend with page */}
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#F8FAFC] to-transparent z-20 pointer-events-none"></div>
          
          <div className="bg-white/60 backdrop-blur-xl border border-slate-200/60 rounded-t-[2.5rem] shadow-2xl p-4 md:p-6 overflow-hidden relative">
            <div className="flex items-center gap-2 mb-6 px-2">
               <div className="w-3 h-3 rounded-full bg-rose-400"></div>
               <div className="w-3 h-3 rounded-full bg-amber-400"></div>
               <div className="w-3 h-3 rounded-full bg-emerald-400"></div>
            </div>
            
            {/* Mock UI Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 opacity-90">
              <div className="hidden md:block col-span-1 bg-slate-50/80 rounded-2xl p-4 border border-slate-100">
                 <div className="h-4 w-20 bg-slate-200 rounded mb-6"></div>
                 <div className="space-y-4">
                   <div className="h-8 w-full bg-emerald-500/10 rounded-lg flex items-center px-3 gap-2"><LayoutDashboard size={14} className="text-emerald-600"/><div className="h-2 w-16 bg-emerald-600/40 rounded"></div></div>
                   <div className="h-8 w-full bg-transparent flex items-center px-3 gap-2"><Users size={14} className="text-slate-400"/><div className="h-2 w-16 bg-slate-200 rounded"></div></div>
                   <div className="h-8 w-full bg-transparent flex items-center px-3 gap-2"><Banknote size={14} className="text-slate-400"/><div className="h-2 w-16 bg-slate-200 rounded"></div></div>
                 </div>
              </div>
              <div className="col-span-1 md:col-span-3 space-y-4">
                 <div className="grid grid-cols-3 gap-4">
                    <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm"><Activity size={16} className="text-blue-500 mb-2"/><div className="h-3 w-12 bg-slate-200 rounded mb-2"></div><div className="h-6 w-24 bg-slate-800 rounded"></div></div>
                    <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm"><TrendingUp size={16} className="text-emerald-500 mb-2"/><div className="h-3 w-12 bg-slate-200 rounded mb-2"></div><div className="h-6 w-24 bg-slate-800 rounded"></div></div>
                    <div className="bg-gradient-to-br from-emerald-500 to-teal-500 p-5 rounded-2xl border border-emerald-400 shadow-sm"><Banknote size={16} className="text-white/80 mb-2"/><div className="h-3 w-12 bg-emerald-100/50 rounded mb-2"></div><div className="h-6 w-24 bg-white rounded"></div></div>
                 </div>
                 <div className="bg-white h-40 rounded-2xl border border-slate-100 shadow-sm p-4 flex items-end gap-2">
                    {/* Mock Bar Chart */}
                    {[40, 70, 45, 90, 60, 100, 80].map((h, i) => (
                      <div key={i} className="flex-1 bg-emerald-500/10 rounded-t-lg hover:bg-emerald-500/20 transition-colors" style={{ height: `${h}%` }}></div>
                    ))}
                 </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SMOOTH BENTO BOX FEATURES (Refined Typography) */}
      <section id="features" className="py-24 px-6 relative z-10 bg-white border-y border-slate-100">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight mb-4">Powerful features. Elegant design.</h2>
            <p className="text-slate-500 font-normal">Everything you need to run your floor, kitchen, and back office smoothly.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            <div className="md:col-span-2 bg-slate-50 rounded-[2rem] p-8 md:p-12 border border-slate-100 transition-all duration-500 hover:shadow-xl hover:shadow-emerald-500/5 hover:-translate-y-1 overflow-hidden relative group">
              <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-100/50 rounded-full blur-3xl pointer-events-none transition-colors duration-700"></div>
              <div className="relative z-10">
                <div className="w-12 h-12 bg-white text-emerald-600 rounded-2xl flex items-center justify-center mb-6 border border-emerald-100 shadow-sm group-hover:scale-110 transition-transform duration-500">
                  <Smartphone size={24} />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-3">Frictionless QR Menus</h3>
                <p className="text-slate-500 max-w-md mb-8 leading-relaxed font-normal">Guests scan, browse your digital menu, and order instantly. No app downloads required. Increase your ticket sizes and serve more tables every shift.</p>
                <ul className="space-y-3">
                  <li className="flex items-center gap-3 text-sm font-medium text-slate-700"><CheckCircle2 size={18} className="text-emerald-500"/> Real-time inventory & 86'd items</li>
                  <li className="flex items-center gap-3 text-sm font-medium text-slate-700"><CheckCircle2 size={18} className="text-emerald-500"/> AI-driven upselling recommendations</li>
                </ul>
              </div>
            </div>

            <div className="bg-slate-50 rounded-[2rem] p-8 border border-slate-100 transition-all duration-500 hover:shadow-xl hover:shadow-blue-500/5 hover:-translate-y-1 flex flex-col justify-between group">
              <div>
                <div className="w-12 h-12 bg-white text-blue-600 rounded-2xl flex items-center justify-center mb-6 border border-blue-100 shadow-sm group-hover:scale-110 transition-transform duration-500">
                  <Zap size={24} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">Live Kitchen Sync</h3>
                <p className="text-slate-500 text-sm leading-relaxed font-normal mb-6">Beam orders straight to the chef's screen. Never lose a paper ticket again.</p>
              </div>
              <div className="w-full bg-white border border-slate-200 rounded-xl p-3 flex justify-between items-center">
                 <span className="text-xs font-semibold text-slate-500">Syncing order...</span>
                 <span className="flex h-2.5 w-2.5 relative">
                   <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                   <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-500"></span>
                 </span>
              </div>
            </div>

            <div className="bg-slate-50 rounded-[2rem] p-8 border border-slate-100 transition-all duration-500 hover:shadow-xl hover:shadow-amber-500/5 hover:-translate-y-1 group">
              <div className="w-12 h-12 bg-white text-amber-500 rounded-2xl flex items-center justify-center mb-6 border border-amber-100 shadow-sm group-hover:scale-110 transition-transform duration-500">
                <TrendingUp size={24} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Deep Analytics</h3>
              <p className="text-slate-500 text-sm leading-relaxed font-normal">Track your best-selling items, calculate average order values, and view daily revenue reports.</p>
            </div>

            <div className="md:col-span-2 bg-slate-900 rounded-[2rem] p-8 md:p-12 border border-slate-800 shadow-2xl relative overflow-hidden group hover:-translate-y-1 transition-all duration-500">
              <div className="absolute right-0 bottom-0 opacity-5 transform translate-x-1/4 translate-y-1/4 group-hover:scale-110 transition-transform duration-700">
                <ShieldCheck size={250} className="text-emerald-500"/>
              </div>
              <div className="relative z-10">
                <div className="w-12 h-12 bg-slate-800 text-emerald-400 rounded-2xl flex items-center justify-center mb-6 border border-slate-700 shadow-sm">
                  <Banknote size={24} />
                </div>
                <h3 className="text-2xl font-bold text-white mb-3">Bank-Grade Payouts</h3>
                <p className="text-slate-400 max-w-md font-normal leading-relaxed">Integrated with RBI-compliant payment gateways. Customers pay via UPI or Card, and the funds settle securely into your bank account automatically.</p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 4. RAZORPAY STRICT COMPLIANCE FOOTER */}
      <footer className="bg-[#020617] text-slate-400 pt-20 pb-10 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
          
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center text-slate-950">
                <ChefHat size={16} />
              </div>
              <span className="text-xl font-bold text-white tracking-tight">DigitalDining<span className="text-emerald-500">.</span></span>
            </div>
            <p className="text-sm text-slate-500 max-w-sm mb-6 leading-relaxed font-normal">
              Next-generation software for modern restaurants. We handle the technology so you can focus on the food.
            </p>
            <div className="space-y-2 text-sm text-slate-400 bg-slate-900/50 p-5 rounded-2xl border border-slate-800/50 inline-block">
              <p><strong className="text-slate-300 font-semibold">Registered Name:</strong> DigitalDining Technologies Ltd.</p>
              <p><strong className="text-slate-300 font-semibold">Email:</strong> support@digitaldining.com</p>
              <p><strong className="text-slate-300 font-semibold">Phone:</strong> +91 98765 43210</p>
              <p><strong className="text-slate-300 font-semibold">Address:</strong> Tech Park, Sector V, Salt Lake, Kolkata, WB 700091</p>
            </div>
          </div>

          <div>
            <h4 className="text-white font-bold tracking-wide text-sm mb-6">Product</h4>
            <ul className="space-y-4 text-sm font-medium text-slate-500">
              <li><Link href="#features" className="hover:text-emerald-400 transition-colors">Features</Link></li>
              <li><Link href="#pricing" className="hover:text-emerald-400 transition-colors">Pricing</Link></li>
              <li><Link href="/login" className="hover:text-emerald-400 transition-colors">Partner Login</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold tracking-wide text-sm mb-6">Legal & Support</h4>
            <ul className="space-y-4 text-sm font-medium text-slate-500">
              <li><Link href="/privacy" className="hover:text-emerald-400 transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-emerald-400 transition-colors">Terms & Conditions</Link></li>
              <li><Link href="/refund" className="hover:text-emerald-400 transition-colors">Refund & Cancellation</Link></li>
              <li><Link href="/contact" className="hover:text-emerald-400 transition-colors">Contact Us</Link></li>
            </ul>
          </div>

        </div>
        
        <div className="max-w-7xl mx-auto pt-8 border-t border-slate-800/50 flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-semibold text-slate-500">
          <p>© {new Date().getFullYear()} DigitalDining. All rights reserved.</p>
          <div className="flex items-center gap-2 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
             <span>RBI-Compliant Security</span>
             <ShieldCheck size={14} className="text-emerald-500" />
          </div>
        </div>
      </footer>

      {/* Animation Styles */}
      <style dangerouslySetInnerHTML={{__html: `
        .animate-fade-in-up { animation: fadeInUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-float { animation: float 6s ease-in-out infinite; }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes float { 0% { transform: translateY(0px); } 50% { transform: translateY(-10px); } 100% { transform: translateY(0px); } }
      `}} />
    </div>
  );
}