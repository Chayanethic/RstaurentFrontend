"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChefHat, ArrowLeft, Home, Hammer } from "lucide-react";

export default function ComingSoon() {
  const [mousePos, setMousePos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  
  // 🚨 ADDED: Loading State
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // 🚨 Simulate a quick loading sequence for a smooth UI transition
    const timer = setTimeout(() => setIsLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({
        x: (e.clientX / window.innerWidth - 0.5) * 20,
        y: (e.clientY / window.innerHeight - 0.5) * 20,
      });
    };
    
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  // 🚨 THE NEW LOADING SCREEN
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f8faf9] flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mb-4 shadow-sm"></div>
        <h2 className="text-[10px] font-black text-emerald-800 tracking-widest uppercase animate-pulse">Loading Route...</h2>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8faf9] flex items-center justify-center relative overflow-hidden font-sans text-slate-800 p-4 sm:p-6 animate-fade-in">
      
      {/* --- RESPONSIVE BRAND DNA GLOWS --- */}
      <div 
        className="absolute top-1/4 left-[10%] sm:left-1/4 w-[300px] sm:w-[400px] md:w-[500px] h-[300px] sm:h-[400px] md:h-[500px] bg-emerald-400/20 rounded-full blur-[80px] sm:blur-[100px] pointer-events-none transition-transform duration-700 ease-out"
        style={{ transform: `translate(${mousePos.x}px, ${mousePos.y}px)` }}
      ></div>
      <div 
        className="absolute bottom-1/4 right-[10%] sm:right-1/4 w-[250px] sm:w-[350px] md:w-[400px] h-[250px] sm:h-[350px] md:h-[400px] bg-teal-400/10 rounded-full blur-[80px] sm:blur-[120px] pointer-events-none transition-transform duration-700 ease-out"
       style={{ transform: `translate(${-mousePos.x}px, ${-mousePos.y}px)` }}
      ></div>

      {/* --- FLOATING DEV/FOOD EMOJIS --- */}
      <div className="absolute top-[10%] sm:top-[15%] left-[5%] sm:left-[20%] text-3xl sm:text-4xl animate-float-delayed opacity-40 sm:opacity-60">🍳</div>
      <div className="absolute top-[20%] sm:top-[25%] right-[5%] sm:right-[15%] text-4xl sm:text-5xl animate-float opacity-30 sm:opacity-50">🚧</div>
      <div className="absolute bottom-[15%] sm:bottom-[20%] left-[10%] sm:left-[15%] text-3xl sm:text-4xl animate-float-fast opacity-40 sm:opacity-60">💻</div>
      <div className="absolute bottom-[25%] sm:bottom-[30%] right-[10%] sm:right-[20%] text-4xl sm:text-5xl animate-float opacity-30 sm:opacity-40">🚀</div>

      {/* --- MAIN CONTENT CONTAINER --- */}
      <div className="relative z-10 flex flex-col items-center text-center px-4 max-w-[95%] sm:max-w-xl md:max-w-2xl animate-slide-up">
        
        {/* The Animated Construction Graphic */}
        <div className="relative mb-6 sm:mb-8 group mt-8 sm:mt-0">
          <div className="absolute inset-0 bg-emerald-500/20 blur-2xl sm:blur-3xl rounded-full scale-125 sm:scale-150 animate-pulse-slow"></div>
          
          <div className="w-24 h-24 sm:w-32 sm:h-32 bg-white rounded-full border-[3px] sm:border-4 border-emerald-100 shadow-xl shadow-emerald-500/20 flex items-center justify-center relative z-10 mx-auto group-hover:-translate-y-2 transition-transform duration-300">
            <Hammer className="w-10 h-10 sm:w-14 sm:h-14 text-emerald-500 animate-bounce-slow" />
          </div>
          
          {/* Floating Chef Hat */}
          <div className="absolute -top-4 -right-2 sm:-top-6 sm:-right-4 bg-amber-100 p-1.5 sm:p-2 rounded-xl rotate-12 shadow-sm z-20 border border-amber-200">
            <ChefHat className="w-6 h-6 sm:w-8 sm:h-8 text-amber-600" />
          </div>
        </div>

        {/* Massive Typography */}
        <h1 className="text-5xl sm:text-7xl md:text-8xl font-black text-slate-900 tracking-tighter mb-4 sm:mb-6 leading-none">
          STILL <span className="text-emerald-500">COOKING</span>
        </h1>
        
        {/* The Funny Glassmorphism Card */}
        <div className="bg-white/80 backdrop-blur-xl border border-emerald-100 p-6 sm:p-8 rounded-3xl shadow-sm mb-6 sm:mb-8 w-full relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 sm:h-1.5 bg-gradient-to-r from-emerald-400 to-teal-500"></div>
          
          <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-emerald-950 tracking-tight mb-2 sm:mb-3">
            Our developers are in the kitchen!
          </h2>
          <p className="text-xs sm:text-sm text-emerald-700/70 font-bold leading-relaxed">
            We are currently chopping code and marinating the database for this feature. It needs a little more time in the oven before it is ready to be served to you!
          </p>
        </div>

        {/* Responsive Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 w-full sm:w-auto">
          <button 
            onClick={() => window.history.back()}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 sm:px-8 py-3.5 sm:py-4 bg-white border-2 border-emerald-100 text-emerald-700 hover:text-emerald-800 hover:border-emerald-300 hover:bg-emerald-50 rounded-xl sm:rounded-2xl text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all active:scale-95 shadow-sm"
          >
            <ArrowLeft size={16} /> Go Back
          </button>
          
          <Link 
            href="/dashboard"
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 sm:px-8 py-3.5 sm:py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl sm:rounded-2xl text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all active:scale-95 shadow-lg shadow-emerald-500/30 hover:-translate-y-1"
          >
            <Home size={16} /> Back to Dashboard
          </Link>
        </div>
      </div>

      {/* --- CUSTOM CSS ANIMATIONS --- */}
      <style dangerouslySetInnerHTML={{__html: `
        .animate-fade-in { animation: fadeIn 0.4s ease-in-out forwards; }
        .animate-slide-up { animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-float { animation: float 6s ease-in-out infinite; }
        .animate-float-delayed { animation: float 7s ease-in-out 2s infinite; }
        .animate-float-fast { animation: float 4s ease-in-out 1s infinite; }
        .animate-bounce-slow { animation: bounceSlow 3s ease-in-out infinite; }
        .animate-pulse-slow { animation: pulseGlow 4s ease-in-out infinite alternate; }

        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { 
          from { opacity: 0; transform: translateY(30px); } 
          to { opacity: 1; transform: translateY(0); } 
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-15px) rotate(8deg); }
        }
        @keyframes bounceSlow {
          0%, 100% { transform: translateY(0) rotate(12deg); }
          50% { transform: translateY(-8px) rotate(16deg); }
        }
        @keyframes pulseGlow {
          0% { opacity: 0.5; transform: scale(1); }
          100% { opacity: 0.8; transform: scale(1.15); }
        }
      `}} />
    </div>
  );
}