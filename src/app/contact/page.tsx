"use client";

import Link from "next/link";
import { ArrowLeft, Mail, Phone, MapPin, Send } from "lucide-react";
import { Outfit } from "next/font/google";

const outfit = Outfit({ subsets: ["latin"] });

export default function ContactPage() {
  return (
    <div className={`min-h-screen bg-[#F8FAFC] text-slate-800 py-20 px-6 ${outfit.className}`}>
      <div className="max-w-6xl mx-auto relative z-10">
        
        <Link href="/" className="inline-flex items-center gap-2 text-emerald-600 hover:text-emerald-700 text-xs font-bold uppercase tracking-widest mb-12 transition-colors">
          <ArrowLeft size={16} /> Back to Home
        </Link>

        <div className="mb-14">
          <h1 className="text-4xl md:text-5xl font-bold text-slate-900 tracking-tight mb-4">Get in touch.</h1>
          <p className="text-lg text-slate-500 font-normal max-w-xl leading-relaxed">
            Whether you are a restaurant looking to upgrade your tech, or you need support with an existing account, our team is here to help.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          
          {/* Left: Clean Form UI */}
          <div className="lg:col-span-2 bg-white border border-slate-100 p-8 md:p-12 rounded-[2.5rem] shadow-xl shadow-slate-200/40">
            <form className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Full Name</label>
                  <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 text-sm text-slate-900 font-medium outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all" placeholder="John Doe" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Email Address</label>
                  <input type="email" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 text-sm text-slate-900 font-medium outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all" placeholder="john@example.com" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Message</label>
                <textarea rows={5} className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 text-sm text-slate-900 font-medium outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all resize-none" placeholder="How can we help you?"></textarea>
              </div>
              <button type="button" className="bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-4 rounded-2xl text-sm font-bold shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 w-full sm:w-auto active:scale-95">
                Send Message <Send size={16} />
              </button>
            </form>
          </div>

          {/* Right: High-Contrast Info Panel (Mandatory for Razorpay) */}
          <div className="bg-slate-900 border border-slate-800 p-8 md:p-10 rounded-[2.5rem] shadow-2xl flex flex-col justify-center space-y-10 relative overflow-hidden">
            {/* Elegant Glow inside the dark card */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none"></div>
            
            <div className="relative z-10">
              <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-8">Official Contact Info</h3>
              
              <div className="space-y-8">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-white/10 backdrop-blur-md border border-white/10 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-sm">
                    <Mail size={20} />
                  </div>
                  <div className="pt-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Email Support</p>
                    <p className="text-base font-semibold text-white">support@digitaldining.com</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-white/10 backdrop-blur-md border border-white/10 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-sm">
                    <Phone size={20} />
                  </div>
                  <div className="pt-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Phone (Mon-Fri, 9am-6pm)</p>
                    <p className="text-base font-semibold text-white">+91 98765 43210</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-white/10 backdrop-blur-md border border-white/10 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-sm">
                    <MapPin size={20} />
                  </div>
                  <div className="pt-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Headquarters</p>
                    <p className="text-sm font-normal text-slate-300 leading-relaxed">
                      DigitalDining Technologies Ltd.<br/>
                      Tech Park, Sector V<br/>
                      Salt Lake, Kolkata<br/>
                      West Bengal 700091
                    </p>
                  </div>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    </div>
  );
}