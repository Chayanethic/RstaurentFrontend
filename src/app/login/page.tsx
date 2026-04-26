"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { ChefHat, Mail, Lock, ArrowRight, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

// 🚨 ADDED: Your Golang Backend URL
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const router = useRouter();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Please fill in all fields.");
      return;
    }
    
    setLoading(true);

    try {
      if (isSignUp) {
        // --- 1. SIGN UP LOGIC (Supabase) ---
        const { error: authError } = await supabase.auth.signUp({
          email,
          password,
        });
        
        if (authError) throw authError;
        
        // --- 2. NEW FEATURE: AUTO-SETUP HOTEL (PostgreSQL via Golang) ---
        const setupRes = await fetch(`${BACKEND_URL}/api/setup-hotel`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });

        if (!setupRes.ok) {
          console.error("Failed to generate hotel database profile");
        }

        toast.success("Account created successfully! Welcome aboard.");
        router.push("/dashboard"); 
        
      } else {
        // --- LOG IN LOGIC ---
        const { error: loginError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (loginError) throw loginError;
        
        toast.success("Logged in successfully!");
        router.push("/dashboard"); 
      }
    } catch (error: any) {
      toast.error(error.message || "An error occurred during authentication.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-slate-50 relative overflow-hidden text-slate-900 selection:bg-indigo-200">
      
      {/* Premium Background Glow Effects */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-indigo-400/20 rounded-full blur-[120px] pointer-events-none animate-pulse-slow"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-emerald-400/20 rounded-full blur-[120px] pointer-events-none animate-pulse-slow" style={{ animationDelay: '2s' }}></div>

      <div className="bg-white/80 backdrop-blur-2xl p-8 sm:p-10 rounded-[2.5rem] shadow-[0_20px_60px_rgba(0,0,0,0.05)] max-w-md w-full mx-4 border border-white relative z-10 animate-slide-up">
        
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-[1.5rem] flex items-center justify-center mx-auto mb-6 shadow-[0_10px_30px_rgba(99,102,241,0.3)] transform -rotate-6 hover:rotate-0 transition-transform duration-500">
            <ChefHat size={32} />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-none">
            Digital Dining
          </h1>
          <p className="text-xs font-bold text-slate-500 mt-3 uppercase tracking-widest">
            {isSignUp ? "Create Admin Account" : "Admin Portal Login"}
          </p>
        </div>

        <form onSubmit={handleAuth} className="space-y-5 animate-fade-in">
          
          {/* Floating Label Input: Email */}
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-indigo-500 transition-colors z-10">
              <Mail size={18} />
            </div>
            <input
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-50/50 border-2 border-slate-100 rounded-2xl pl-12 pr-5 py-4 pt-6 font-bold text-slate-800 text-sm focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all shadow-sm peer"
              placeholder=" "
              required
            />
            <label 
              htmlFor="email" 
              className="absolute left-12 top-4 text-xs font-bold text-slate-400 uppercase tracking-widest transition-all peer-focus:-translate-y-2 peer-focus:text-[9px] peer-focus:text-indigo-600 peer-[:not(:placeholder-shown)]:-translate-y-2 peer-[:not(:placeholder-shown)]:text-[9px] pointer-events-none"
            >
              Email Address
            </label>
          </div>

          {/* Floating Label Input: Password */}
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-indigo-500 transition-colors z-10">
              <Lock size={18} />
            </div>
            <input
              id="password"
              name="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-50/50 border-2 border-slate-100 rounded-2xl pl-12 pr-5 py-4 pt-6 font-bold text-slate-800 text-sm focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all shadow-sm peer"
              placeholder=" "
              required
            />
            <label 
              htmlFor="password" 
              className="absolute left-12 top-4 text-xs font-bold text-slate-400 uppercase tracking-widest transition-all peer-focus:-translate-y-2 peer-focus:text-[9px] peer-focus:text-indigo-600 peer-[:not(:placeholder-shown)]:-translate-y-2 peer-[:not(:placeholder-shown)]:text-[9px] pointer-events-none"
            >
              Password
            </label>
          </div>

          <button
            type="submit"
            disabled={loading || !email || !password}
            className="w-full mt-6 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-black py-4 rounded-2xl text-[11px] uppercase tracking-widest active:scale-95 transition-all disabled:opacity-50 disabled:active:scale-100 shadow-[0_10px_30px_rgba(99,102,241,0.3)] flex items-center justify-center gap-2"
          >
            {loading ? (
              <><Loader2 size={16} className="animate-spin"/> Processing...</>
            ) : (
              <>{isSignUp ? "Create Account" : "Secure Login"} <ArrowRight size={16}/></>
            )}
          </button>
        </form>

        <div className="mt-8 text-center pt-6 border-t border-slate-100">
          <p className="text-xs font-bold text-slate-500">
            {isSignUp ? "Already have an account?" : "Don't have an account?"}
          </p>
          <button
            type="button" 
            onClick={() => setIsSignUp(!isSignUp)}
            className="mt-2 text-sm font-black text-indigo-600 hover:text-indigo-800 transition-colors uppercase tracking-widest"
          >
            {isSignUp ? "Sign In Here" : "Sign Up Here"}
          </button>
        </div>
      </div>

      {/* Embedded Animation Keyframes */}
      <style dangerouslySetInnerHTML={{__html: `
        .animate-slide-up { animation: slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-fade-in { animation: fadeIn 0.4s ease-out forwards; }
        .animate-pulse-slow { animation: pulse 6s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
        
        @keyframes slideUp { 
          from { transform: translateY(30px) scale(0.95); opacity: 0; } 
          to { transform: translateY(0) scale(1); opacity: 1; } 
        }
        @keyframes fadeIn { 
          from { opacity: 0; } 
          to { opacity: 1; } 
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}} />
    </div>
  );
}