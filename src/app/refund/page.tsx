"use client";

import Link from "next/link";
import { ArrowLeft, RefreshCcw } from "lucide-react";
import { Outfit } from "next/font/google";

const outfit = Outfit({ subsets: ["latin"] });

export default function RefundPage() {
  return (
    <div className={`min-h-screen bg-[#F8FAFC] text-slate-800 py-20 px-6 ${outfit.className}`}>
      
      {/* Background Ambient Glow */}
      <div className="fixed top-0 right-0 w-[500px] h-[500px] bg-teal-50 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="max-w-3xl mx-auto bg-white border border-slate-100 p-8 md:p-14 rounded-[2.5rem] shadow-xl shadow-slate-200/40 relative z-10">
        
        <Link href="/" className="inline-flex items-center gap-2 text-emerald-600 hover:text-emerald-700 text-xs font-bold uppercase tracking-widest mb-10 transition-colors">
          <ArrowLeft size={16} /> Back to Home
        </Link>
        
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-center text-slate-700 shadow-sm">
            <RefreshCcw size={24} />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">Refund & Cancellation</h1>
        </div>
        
        <p className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-10 pb-10 border-b border-slate-100">
          Last Updated: {new Date().toLocaleDateString()}
        </p>
        
        <div className="space-y-10 text-base leading-relaxed text-slate-600 font-normal">
          
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">1. SaaS Subscription Cancellations (Restaurants)</h2>
            <p>DigitalDining operates on a prepaid subscription model. Restaurant partners may cancel their subscription at any time via the HQ Dashboard. Cancellations will take effect at the end of the current billing cycle. We do not offer prorated refunds for mid-month cancellations unless there is a documented failure of service on our end.</p>
          </div>
          
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">2. Food Order Cancellations (Diners)</h2>
            <p>DigitalDining provides the digital ordering infrastructure, but the actual preparation and fulfillment of food are handled by the respective Restaurant Partner. Therefore, cancellations of food orders are strictly subject to the individual restaurant's policy.</p>
            <ul className="list-disc pl-6 mt-3 space-y-2 text-slate-500">
              <li>Orders cannot be cancelled through the app once the kitchen has accepted and begun preparing the food.</li>
              <li>To request a cancellation, diners must contact the restaurant staff directly.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">3. Refund Processing Timeline</h2>
            <p className="mb-4">If a refund is approved (either for a subscription billing error or an accepted food order cancellation), the refund will be initiated immediately via our payment gateway partner.</p>
            <div className="bg-emerald-50/50 border border-emerald-100 p-5 rounded-2xl flex items-start gap-4">
               <span className="flex-shrink-0 w-2.5 h-2.5 rounded-full bg-emerald-500 mt-1.5 animate-pulse"></span>
               <p className="text-emerald-900 font-medium text-sm">The refunded amount will be credited back to the original payment source (UPI, Credit/Debit Card, or Netbanking) within <strong className="font-bold">5-7 working days</strong>, depending on the customer's bank.</p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}