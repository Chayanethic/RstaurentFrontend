"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChefHat, ArrowLeft, Home, SearchX } from "lucide-react";

export default function RestaurantNotFound() {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePos({
        x: (e.clientX / window.innerWidth - 0.5) * 20,
        y: (e.clientY / window.innerHeight - 0.5) * 20,
      });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center relative overflow-hidden font-sans text-slate-800">
      
      {/* --- BRAND DNA: Subtle Emerald Background Glows --- */}
      <div 
        className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-emerald-400/20 rounded-full blur-[100px] pointer-events-none transition-transform duration-700 ease-out"
        style={{ transform: `translate(${mousePos.x}px, ${mousePos.y}px)` }}
      ></div>
      <div 
        className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-teal-400/10 rounded-full blur-[120px] pointer-events-none transition-transform duration-700 ease-out"
        style={{ transform: `translate(${-mousePos.x}px, ${-mousePos.y}px)` }}
      ></div>

      {/* --- FLOATING FOOD EMOJIS --- */}
      <div className="absolute top-[15%] left-[20%] text-4xl animate-float-delayed opacity-60">🍕</div>
      <div className="absolute top-[25%] right-[15%] text-5xl animate-float opacity-50">🍔</div>
      <div className="absolute bottom-[20%] left-[15%] text-4xl animate-float-fast opacity-60">☕</div>
      <div className="absolute bottom-[30%] right-[20%] text-5xl animate-float opacity-40">🥗</div>

      {/* --- MAIN CONTENT --- */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-2xl animate-slide-up">
        
        {/* The 404 Graphic */}
        <div className="relative mb-8 group">
          <div className="absolute inset-0 bg-emerald-500/20 blur-3xl rounded-full scale-150 animate-pulse-slow"></div>
          <div className="w-32 h-32 bg-white rounded-full border-4 border-emerald-100 shadow-xl shadow-emerald-500/20 flex items-center justify-center relative z-10 mx-auto group-hover:-translate-y-2 transition-transform duration-300">
            <SearchX size={56} className="text-emerald-500" />
          </div>
          {/* Floating Chef Hat */}
          <div className="absolute -top-6 -right-4 bg-rose-100 p-2 rounded-xl rotate-12 shadow-sm animate-bounce-slow">
            <ChefHat size={32} className="text-rose-500" />
          </div>
        </div>

        <h1 className="text-7xl md:text-8xl font-black text-slate-900 tracking-tighter mb-4">
          4<span className="text-emerald-500">0</span>4
        </h1>
        
        <div className="bg-white/80 backdrop-blur-xl border border-emerald-100 p-8 rounded-3xl shadow-sm mb-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-400 to-teal-500"></div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight mb-2">Looks like the chef ate this page!</h2>
          <p className="text-sm text-slate-500 font-medium leading-relaxed">
            We searched the entire kitchen, checked under the tables, and even asked the dishwasher... but the page you are looking for is missing from our menu.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
          <button 
            onClick={() => window.history.back()}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3.5 bg-white border-2 border-slate-200 text-slate-600 hover:text-emerald-600 hover:border-emerald-200 hover:bg-emerald-50 rounded-xl text-xs font-black uppercase tracking-widest transition-all active:scale-95 w-full"
          >
            <ArrowLeft size={16} /> Go Back
          </button>
          
          <Link 
            href="/dashboard"
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-8 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all active:scale-95 shadow-lg shadow-emerald-500/30 w-full hover:-translate-y-1"
          >
            <Home size={16} /> Back to Dashboard
          </Link>
        </div>
      </div>

      {/* --- CUSTOM CSS ANIMATIONS --- */}
      <style dangerouslySetInnerHTML={{__html: `
        .animate-slide-up { animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-float { animation: float 6s ease-in-out infinite; }
        .animate-float-delayed { animation: float 7s ease-in-out 2s infinite; }
        .animate-float-fast { animation: float 4s ease-in-out 1s infinite; }
        .animate-bounce-slow { animation: bounceSlow 3s ease-in-out infinite; }
        .animate-pulse-slow { animation: pulseGlow 4s ease-in-out infinite alternate; }

        @keyframes slideUp { 
          from { opacity: 0; transform: translateY(30px); } 
          to { opacity: 1; transform: translateY(0); } 
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-20px) rotate(10deg); }
        }
        @keyframes bounceSlow {
          0%, 100% { transform: translateY(0) rotate(12deg); }
          50% { transform: translateY(-10px) rotate(15deg); }
        }
        @keyframes pulseGlow {
          0% { opacity: 0.4; transform: scale(1); }
          100% { opacity: 0.7; transform: scale(1.1); }
        }
      `}} />
    </div>
  );
}