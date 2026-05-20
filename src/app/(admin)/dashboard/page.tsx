"use client";

import { useEffect, useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function DashboardPage() {
  const [hotelId, setHotelId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // 🚨 SMART DASHBOARD DATA STATES
  const [floorPlanPings, setFloorPlanPings] = useState(0); 
  const [kitchenPings, setKitchenPings] = useState(0);     
  const [ongoingCount, setOngoingCount] = useState(0);

  const fetchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const initializeDashboard = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      } 
      
      try {
        const setupRes = await fetch(`${BACKEND_URL}/api/setup-hotel`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: session.user.email }),
          cache: "no-store" 
        });
        const setupData = await setupRes.json();
        const actualHotelId = setupData.hotelId || (setupData.hotel && setupData.hotel.id);

        if (actualHotelId) {
          setHotelId(actualHotelId);
          triggerOptimizedFetch(actualHotelId);
        }
      } catch (error) {
        console.error("Failed to load hotel info", error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeDashboard();
  }, [router]);

  // 🚨 OPTIMIZED FETCH: Groups rapid requests to save bandwidth
  const triggerOptimizedFetch = (id: string) => {
    if (fetchTimeoutRef.current) clearTimeout(fetchTimeoutRef.current);
    fetchTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/orders?hotelId=${id}&_t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const orders = await res.json();
          if (Array.isArray(orders)) {
             setFloorPlanPings(orders.filter(o => o.status === "UNCONFIRMED" || o.status === "READY").length);
             setKitchenPings(orders.filter(o => o.status === "PREPARING").length);
             setOngoingCount(orders.filter(o => o.status !== "COMPLETED" && o.status !== "CANCELLED").length);
          }
        }
      } catch (e) {
        console.error("Dashboard ping sync failed");
      }
    }, 300);
  };

  // 🚨 REALTIME SYNC FOR DASHBOARD BADGES
  useEffect(() => {
    if (!hotelId) return;

    const handleRealtimePing = (payload: any) => {
      if (payload.table === 'Order' || payload.table === 'orders') {
        triggerOptimizedFetch(hotelId);
      }
    };

    const dashboardChannel = supabase
      .channel(`dashboard-sync-${hotelId}`)
      .on('postgres_changes', { event: '*', schema: 'public' }, handleRealtimePing)
      .subscribe();
      
    return () => { supabase.removeChannel(dashboardChannel); };
  }, [hotelId]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50/50 flex flex-col items-center justify-center text-emerald-600">
        <div className="w-10 h-10 border-4 border-emerald-100 border-t-emerald-600 rounded-full animate-spin mb-4 shadow-sm"></div>
        <p className="font-bold tracking-widest uppercase text-[10px] animate-pulse text-emerald-500">Loading Workspace...</p>
      </div>
    );
  }

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    // 🚨 SCROLL & WIGGLE FIX: `w-full` and `overflow-x-hidden` absolutely prevent left-to-right shifting!
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-50/40 text-slate-800 font-sans pb-32 relative">
      
      {/* 🚨 PREMIUM AESTHETIC BACKGROUND: Deep, soft ambient orbs that won't cause scroll bugs */}
      <div className="absolute top-0 left-1/4 w-[800px] h-[400px] bg-emerald-400/10 rounded-full blur-[120px] pointer-events-none -translate-y-1/2 z-0"></div>
      <div className="absolute top-20 right-[-10%] w-[600px] h-[600px] bg-teal-400/10 rounded-full blur-[120px] pointer-events-none z-0"></div>
      <div className="absolute bottom-[20%] left-[-10%] w-[500px] h-[500px] bg-emerald-300/10 rounded-full blur-[120px] pointer-events-none z-0"></div>

      {/* --- MAIN DASHBOARD CONTENT --- */}
      <main className="max-w-[1400px] mx-auto pt-8 sm:pt-12 px-6 sm:px-10 relative z-10">
        
        {/* Clean, Elegant Welcome Area */}
        <div className="mb-10 animate-slide-down">
          {/* 🚨 UI UPGRADE: Smaller, highly elegant greeting font */}
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-800 mb-1.5">
            {greeting}.
          </h2>
          <p className="text-slate-500 font-medium text-xs sm:text-sm max-w-2xl leading-relaxed">
            Welcome to your control center. Select a module below to manage your digital presence, kitchen, and analytics.
          </p>
        </div>

        {/* --- PREMIUM BRAND DNA: UNIFIED EMERALD GRID --- */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 xl:gap-6">
          
          <Link href="/menu" prefetch={false} className="dashboard-card group">
            <div className="card-icon-wrapper">
              <span className="text-2xl">🍽️</span>
            </div>
            <h2 className="card-title">Manage Menu</h2>
            <p className="card-desc">Add new food categories, update item prices, and keep your digital menu up to date.</p>
            <div className="card-hover-border"></div>
          </Link>

          <Link href="/tables" prefetch={false} className="dashboard-card group">
            <div className="card-icon-wrapper">
              <span className="text-2xl">📱</span>
            </div>
            <h2 className="card-title">Tables & QR Codes</h2>
            <p className="card-desc">Generate and print unique QR codes for every table in your restaurant.</p>
            <div className="card-hover-border"></div>
          </Link>

          {/* 🚨 DYNAMIC LIVE KITCHEN CARD */}
          <Link 
            href="/live-orders" 
            prefetch={false} 
            className={`dashboard-card group relative overflow-hidden transition-all duration-500 ${
              kitchenPings > 0 
                ? 'border-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.15)] bg-gradient-to-br from-white to-amber-50/60' 
                : ''
            }`}
          >
            {kitchenPings > 0 && (
              <div className="absolute top-5 right-5 flex items-center gap-1.5 bg-amber-500 text-white px-2.5 py-1 rounded-md border border-amber-400 z-20 text-[10px] font-black uppercase tracking-widest shadow-md animate-fade-in">
                <span className="relative flex h-1.5 w-1.5 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-200 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white"></span>
                </span>
                {kitchenPings} Cooking
              </div>
            )}
            <div className="card-icon-wrapper" style={kitchenPings > 0 ? { backgroundColor: '#fef3c7', color: '#d97706' } : {}}>
              <span className="text-2xl">🍳</span>
            </div>
            <h2 className="card-title">Live Kitchen</h2>
            <p className="card-desc">Real-time, zero-lag dashboard for your chefs to see incoming orders instantly.</p>
            <div className="card-hover-border" style={kitchenPings > 0 ? { borderBottomColor: '#f59e0b' } : {}}></div>
          </Link>

          {/* 🚨 DYNAMIC FLOOR PLAN CARD */}
          <Link 
            href="/floor-plan" 
            prefetch={false} 
            className={`dashboard-card group relative overflow-hidden transition-all duration-500 ${
              floorPlanPings > 0 
                ? 'border-rose-300 shadow-[0_0_20px_rgba(244,63,94,0.15)] bg-gradient-to-br from-white to-rose-50/60' 
                : ongoingCount > 0 
                ? 'border-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.1)] bg-gradient-to-br from-white to-emerald-50/40'
                : ''
            }`}
          >
            {floorPlanPings > 0 ? (
              <div className="absolute top-5 right-5 flex items-center gap-1.5 bg-rose-500 text-white px-2.5 py-1 rounded-md border border-rose-400 z-20 text-[10px] font-black uppercase tracking-widest shadow-md animate-fade-in">
                <span className="relative flex h-1.5 w-1.5 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-200 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white"></span>
                </span>
                {floorPlanPings} Alerts
              </div>
            ) : ongoingCount > 0 ? (
              <div className="absolute top-5 right-5 flex items-center gap-1.5 bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-md border border-emerald-200 z-20 text-[10px] font-black uppercase tracking-widest shadow-sm animate-fade-in">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full shrink-0"></span>
                {ongoingCount} Active
              </div>
            ) : null}
            
            <div className="card-icon-wrapper" style={floorPlanPings > 0 ? { backgroundColor: '#ffe4e6', color: '#e11d48' } : ongoingCount > 0 ? { backgroundColor: '#d1fae5', color: '#047857' } : {}}>
              <span className="text-2xl">🗺️</span>
            </div>
            <h2 className="card-title">Floor Plan</h2>
            <p className="card-desc">Bird's-eye view of all tables, current bills, and active dining statuses.</p>
            <div className="card-hover-border" style={floorPlanPings > 0 ? { borderBottomColor: '#f43f5e' } : {}}></div>
          </Link>

          <Link href="/revenue" prefetch={false} className="dashboard-card group">
            <div className="card-icon-wrapper">
              <span className="text-2xl">📈</span>
            </div>
            <h2 className="card-title">Dining Analytics</h2>
            <p className="card-desc">Deep dive into your daily dine-in earnings and view historical revenue graphs.</p>
            <div className="card-hover-border"></div>
          </Link>

          <Link href="/inventory" prefetch={false} className="dashboard-card group">
            <div className="card-icon-wrapper">
              <span className="text-2xl">📦</span>
            </div>
            <h2 className="card-title">Store Room</h2>
            <p className="card-desc">Manage Katcha Mal, track market spending, and get live low-stock alerts.</p>
            <div className="card-hover-border"></div>
          </Link>

          <Link href="/marketing" prefetch={false} className="dashboard-card group">
            <div className="card-icon-wrapper">
              <span className="text-2xl">🚀</span>
            </div>
            <h2 className="card-title">Growth Engine</h2>
            <p className="card-desc">Configure VIP loyalty rewards, trigger flash deals, and push hero items.</p>
            <div className="card-hover-border"></div>
          </Link>

          {/* THE POS / KIOSK BRIDGE */}
          <Link 
            href={hotelId ? `/kiosk/${hotelId}/` : "#"} 
            target="_blank" 
            rel="noopener noreferrer"
            prefetch={false}
            className="dashboard-card group border-purple-200 hover:border-purple-300 bg-gradient-to-br from-white to-purple-50/50"
          >
            <div className="card-icon-wrapper" style={{ backgroundColor: '#f3e8ff', color: '#9333ea', boxShadow: '0 4px 14px rgba(147, 51, 234, 0.1)' }}>
              <span className="text-2xl">🖥️</span>
            </div>
            <h2 className="card-title text-purple-900 group-hover:text-purple-700">POS / Kiosk Terminal</h2>
            <p className="card-desc">Launch the secure, fullscreen counter POS system for walk-in orders and fast billing.</p>
            <div className="card-hover-border" style={{ borderBottomColor: '#a855f7' }}></div>
          </Link>

          {/* THE CLOUD DELIVERY HUB */}
          <Link 
            href="/coming-soon" 
            prefetch={false}
            className="dashboard-card group cursor-pointer border-blue-200 hover:border-blue-300 bg-gradient-to-br from-white to-blue-50/50"
          >
            <div className="card-icon-wrapper" style={{ backgroundColor: '#eff6ff', color: '#2563eb', boxShadow: '0 4px 14px rgba(37, 99, 235, 0.1)' }}>
              <span className="text-2xl">🛵</span>
            </div>
            <h2 className="card-title text-blue-900 group-hover:text-blue-700">Cloud Delivery Hub</h2>
            <p className="card-desc">Manage external deliveries, dispatch drivers, and view separate delivery revenue.</p>
            <div className="card-hover-border" style={{ borderBottomColor: '#3b82f6' }}></div>
          </Link>

          <Link href="/settings" prefetch={false} className="dashboard-card group xl:col-span-3 bg-gradient-to-br from-slate-900 to-slate-800 border-none hover:shadow-2xl hover:shadow-slate-900/20">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-5 transition-all duration-400 bg-white/10 text-white group-hover:scale-110 group-hover:rotate-12 backdrop-blur-sm border border-white/5">
              <span className="text-xl">⚙️</span>
            </div>
            <h2 className="text-xl font-black text-white mb-2 tracking-tight group-hover:text-emerald-400 transition-colors">Settings & Configuration</h2>
            <p className="text-[13px] font-medium text-slate-300 leading-relaxed max-w-lg">Update your restaurant's routing rules, receipt address, and configure UPI / Payment integrations.</p>
            <div className="card-hover-border" style={{ borderBottomColor: '#10b981' }}></div>
          </Link>

        </div>
      </main>

      {/* --- GLOBAL CSS FOR PREMIUM UI & FIX FOR SCROLLING BUG --- */}
      <style dangerouslySetInnerHTML={{__html: `
        .dashboard-card {
          position: relative;
          display: flex;
          flex-direction: column;
          background: rgba(255, 255, 255, 0.85);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(226, 232, 240, 0.8);
          border-radius: 1.5rem; 
          padding: 1.75rem; 
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.02);
          
          /* 🚨 BUG FIX: Using 'both' guarantees no invisible flickers during fast scrolls! */
          animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) both;
          transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.4s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.4s ease, background 0.4s ease;
        }

        .dashboard-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 20px 40px rgba(5, 150, 105, 0.08); 
          background: rgba(255, 255, 255, 1);
          border-color: rgba(16, 185, 129, 0.3); 
        }

        .card-icon-wrapper {
          width: 3.25rem; 
          height: 3.25rem; 
          border-radius: 1rem; 
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 1.25rem;
          background-color: #ecfdf5; 
          color: #059669; 
          transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
          border: 1px solid rgba(16, 185, 129, 0.1);
        }

        .dashboard-card:hover .card-icon-wrapper {
          transform: scale(1.1) rotate(-5deg);
          background-color: #10b981; 
          color: #ffffff;
          box-shadow: 0 10px 25px rgba(16, 185, 129, 0.3);
          border-color: transparent;
        }

        .card-title {
          font-size: 1.15rem;
          font-weight: 900;
          color: #1e293b; 
          margin-bottom: 0.5rem;
          letter-spacing: -0.015em;
          transition: color 0.3s ease;
        }
        
        .dashboard-card:hover .card-title {
          color: #047857; 
        }

        .card-desc {
          font-size: 0.8125rem; 
          font-weight: 600;
          color: #64748b; 
          line-height: 1.6;
        }

        .card-hover-border {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          height: 3px;
          transform: scaleX(0);
          transform-origin: left;
          transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1);
          border-bottom: 3px solid #10b981; 
        }

        .dashboard-card:hover .card-hover-border {
          transform: scaleX(1);
        }

        .animate-slide-down {
          animation: slideDown 0.6s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        
        .animate-fade-in {
          animation: fadeIn 0.4s ease forwards;
        }

        @keyframes slideUp {
          0% { opacity: 0; transform: translateY(30px); }
          100% { opacity: 1; transform: translateY(0); }
        }

        @keyframes slideDown {
          0% { opacity: 0; transform: translateY(-20px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        /* Staggered card loading for premium feel */
        .grid > a:nth-child(1) { animation-delay: 0.00s; }
        .grid > a:nth-child(2) { animation-delay: 0.05s; }
        .grid > a:nth-child(3) { animation-delay: 0.10s; }
        .grid > a:nth-child(4) { animation-delay: 0.15s; }
        .grid > a:nth-child(5) { animation-delay: 0.20s; }
        .grid > a:nth-child(6) { animation-delay: 0.25s; }
        .grid > a:nth-child(7) { animation-delay: 0.30s; }
        .grid > a:nth-child(8) { animation-delay: 0.35s; } 
        .grid > a:nth-child(9) { animation-delay: 0.40s; } 
        .grid > a:nth-child(10) { animation-delay: 0.45s; } 
      `}} />
    </div>
  );
}