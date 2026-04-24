"use client";

import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Outfit } from "next/font/google";

const outfit = Outfit({ subsets: ["latin"] });

export default function PrivacyPage() {
  return (
    <div className={`min-h-screen bg-[#F8FAFC] text-slate-800 py-20 px-6 ${outfit.className}`}>
      
      {/* Background Ambient Glow */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-emerald-50 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="max-w-3xl mx-auto bg-white border border-slate-100 p-8 md:p-14 rounded-[2.5rem] shadow-xl shadow-slate-200/40 relative z-10">
        <Link href="/" className="inline-flex items-center gap-2 text-emerald-600 hover:text-emerald-700 text-xs font-bold uppercase tracking-widest mb-10 transition-colors">
          <ArrowLeft size={16} /> Back to Home
        </Link>
        
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600 shadow-sm">
            <ShieldCheck size={24} />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">Privacy Policy</h1>
        </div>
        
        <p className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-10 pb-10 border-b border-slate-100">
          Last Updated: {new Date().toLocaleDateString()}
        </p>
        
        <div className="space-y-8 text-base leading-relaxed text-slate-600 font-normal">
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">1. Data Collection</h2>
            <p>We collect essential information required to operate the DigitalDining SaaS platform, including your restaurant name, contact details, and payment information. We also temporarily process end-customer data during the order lifecycle to ensure seamless dining experiences.</p>
          </div>
          
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">2. Use of Information</h2>
            <p>Your data is exclusively used to provide the software service, process payments via Razorpay, and generate analytics for your dashboard. <strong className="text-slate-800 font-semibold">We do not sell your data to third-party advertising firms.</strong></p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">3. Payment Security</h2>
            <p>All financial transactions are processed securely through RBI-compliant payment gateways. DigitalDining uses tokenization and does not store your direct credit card or UPI PIN information on our servers.</p>
          </div>
        </div>
      </div>
    </div>
  );
}