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
      <div className="min-h-screen bg-[#f8faf9] flex flex-col items-center justify-center">
        <div className="relative mb-6">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-700 flex items-center justify-center shadow-xl shadow-emerald-500/30">
            <span className="text-2xl">🍽️</span>
          </div>
          <div className="absolute inset-0 rounded-2xl border-2 border-emerald-400 animate-ping opacity-30"></div>
        </div>
        <p className="font-black tracking-[0.25em] uppercase text-[10px] text-emerald-600 animate-pulse">Initialising Workspace</p>
      </div>
    );
  }

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-50/40 text-slate-800 font-sans pb-32 relative">

      {/* AMBIENT BACKGROUND ORBS */}
      <div className="absolute top-0 left-1/4 w-[800px] h-[400px] bg-emerald-400/10 rounded-full blur-[120px] pointer-events-none -translate-y-1/2 z-0"></div>
      <div className="absolute top-20 right-[-10%] w-[600px] h-[600px] bg-teal-400/10 rounded-full blur-[120px] pointer-events-none z-0"></div>
      <div className="absolute bottom-[20%] left-[-10%] w-[500px] h-[500px] bg-emerald-300/10 rounded-full blur-[120px] pointer-events-none z-0"></div>

      {/* MAIN CONTENT */}
      <main className="max-w-[1400px] mx-auto pt-8 sm:pt-12 px-6 sm:px-10 relative z-10">

        {/* WELCOME HEADER */}
        <div className="mb-10 animate-slide-down">
          <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-100 text-emerald-700 text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1.5 rounded-full mb-4 shadow-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            Live Dashboard
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 mb-2">
            {greeting}<span className="text-emerald-500">.</span>
          </h2>
          <p className="text-slate-500 font-medium text-xs sm:text-sm max-w-2xl leading-relaxed">
            Welcome to your control center. Select a module below to manage your digital presence, kitchen, and analytics.
          </p>
        </div>

        {/* CARD GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 xl:gap-6">

          {/* MENU */}
          <Link href="/menu" prefetch={false} className="dashboard-card group">
            <div className="card-icon-wrapper">
              <span className="text-2xl">🍽️</span>
            </div>
            <h2 className="card-title">Manage Menu</h2>
            <p className="card-desc">Add new food categories, update item prices, and keep your digital menu up to date.</p>
            <div className="card-hover-border"></div>
          </Link>

          {/* TABLES & QR */}
          <Link href="/tables" prefetch={false} className="dashboard-card group">
            <div className="card-icon-wrapper">
              <span className="text-2xl">📱</span>
            </div>
            <h2 className="card-title">Tables & QR Codes</h2>
            <p className="card-desc">Generate and print unique QR codes for every table in your restaurant.</p>
            <div className="card-hover-border"></div>
          </Link>

          {/* 🚨 DYNAMIC LIVE KITCHEN CARD — ORIGINAL LOGIC PRESERVED */}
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
              <div className="absolute top-5 right-5 flex items-center gap-1.5 bg-amber-500 text-white px-2.5 py-1 rounded-lg border border-amber-400/50 z-20 text-[10px] font-black uppercase tracking-widest shadow-lg shadow-amber-500/25 animate-fade-in">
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

          {/* 🚨 DYNAMIC FLOOR PLAN CARD — ORIGINAL LOGIC PRESERVED EXACTLY */}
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
              <div className="absolute top-5 right-5 flex items-center gap-1.5 bg-rose-500 text-white px-2.5 py-1 rounded-lg border border-rose-400/50 z-20 text-[10px] font-black uppercase tracking-widest shadow-lg shadow-rose-500/25 animate-fade-in">
                <span className="relative flex h-1.5 w-1.5 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-200 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white"></span>
                </span>
                {floorPlanPings} Alerts
              </div>
            ) : ongoingCount > 0 ? (
              <div className="absolute top-5 right-5 flex items-center gap-1.5 bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-lg border border-emerald-200 z-20 text-[10px] font-black uppercase tracking-widest shadow-sm animate-fade-in">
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

          {/* DINING ANALYTICS */}
          <Link href="/revenue" prefetch={false} className="dashboard-card group">
            <div className="card-icon-wrapper">
              <span className="text-2xl">📈</span>
            </div>
            <h2 className="card-title">Dining Analytics</h2>
            <p className="card-desc">Deep dive into your daily dine-in earnings and view historical revenue graphs.</p>
            <div className="card-hover-border"></div>
          </Link>

          {/* STORE ROOM */}
          <Link href="/inventory" prefetch={false} className="dashboard-card group">
            <div className="card-icon-wrapper">
              <span className="text-2xl">📦</span>
            </div>
            <h2 className="card-title">Store Room</h2>
            <p className="card-desc">Manage Katcha Mal, track market spending, and get live low-stock alerts.</p>
            <div className="card-hover-border"></div>
          </Link>

          {/* GROWTH ENGINE */}
          <Link href="/marketing" prefetch={false} className="dashboard-card group">
            <div className="card-icon-wrapper">
              <span className="text-2xl">🚀</span>
            </div>
            <h2 className="card-title">Growth Engine</h2>
            <p className="card-desc">Configure VIP loyalty rewards, trigger flash deals, and push hero items.</p>
            <div className="card-hover-border"></div>
          </Link>

          {/* ⚡ UPSELLS (NEW CARD) */}
          <Link href="/upsells" prefetch={false} className="dashboard-card group border-violet-200 hover:border-violet-300 bg-gradient-to-br from-white to-violet-50/40">
            <div className="card-icon-wrapper" style={{ backgroundColor: '#f5f3ff', color: '#7c3aed', boxShadow: '0 4px 14px rgba(124,58,237,0.1)', borderColor: 'rgba(124,58,237,0.12)' }}>
              <span className="text-2xl">⚡</span>
            </div>
            <div className="flex items-center gap-2 mb-2">
              <h2 className="card-title mb-0 text-violet-900 group-hover:text-violet-700">Upsells</h2>
              <span className="text-[9px] font-black uppercase tracking-[0.15em] px-1.5 py-0.5 rounded-full bg-violet-100 text-violet-600 border border-violet-200 shrink-0">Revenue+</span>
            </div>
            <p className="card-desc">Smart suggestive selling at checkout — boost average order value automatically.</p>
            <div className="card-hover-border" style={{ borderBottomColor: '#7c3aed' }}></div>
          </Link>

          {/* POS / KIOSK */}
          <Link 
            href={hotelId ? `/kiosk/${hotelId}/` : "#"} 
            target="_blank" 
            rel="noopener noreferrer"
            prefetch={false}
            className="dashboard-card group border-purple-200 hover:border-purple-300 bg-gradient-to-br from-white to-purple-50/50"
          >
            <div className="card-icon-wrapper" style={{ backgroundColor: '#f3e8ff', color: '#9333ea', boxShadow: '0 4px 14px rgba(147,51,234,0.1)' }}>
              <span className="text-2xl">🖥️</span>
            </div>
            <h2 className="card-title text-purple-900 group-hover:text-purple-700">POS / Kiosk Terminal</h2>
            <p className="card-desc">Launch the secure, fullscreen counter POS system for walk-in orders and fast billing.</p>
            <div className="card-hover-border" style={{ borderBottomColor: '#a855f7' }}></div>
          </Link>

          {/* CLOUD DELIVERY HUB */}
          <Link 
            href="/coming-soon" 
            prefetch={false}
            className="dashboard-card group cursor-pointer border-blue-200 hover:border-blue-300 bg-gradient-to-br from-white to-blue-50/50"
          >
            <div className="card-icon-wrapper" style={{ backgroundColor: '#eff6ff', color: '#2563eb', boxShadow: '0 4px 14px rgba(37,99,235,0.1)' }}>
              <span className="text-2xl">🛵</span>
            </div>
            <h2 className="card-title text-blue-900 group-hover:text-blue-700">Cloud Delivery Hub</h2>
            <p className="card-desc">Manage external deliveries, dispatch drivers, and view separate delivery revenue.</p>
            <div className="card-hover-border" style={{ borderBottomColor: '#3b82f6' }}></div>
          </Link>

          {/* SETTINGS — WIDE DARK CARD */}
          <Link href="/settings" prefetch={false} className="dashboard-card group xl:col-span-2 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 border-none hover:shadow-2xl hover:shadow-slate-900/20">
            <div className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none">
              <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/5 rounded-full blur-[50px]"></div>
            </div>
            <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-5 transition-all duration-300 bg-white/10 text-white group-hover:scale-110 group-hover:rotate-12 backdrop-blur-sm border border-white/5">
              <span className="text-xl">⚙️</span>
            </div>
            <h2 className="text-xl font-black text-white mb-2 tracking-tight group-hover:text-emerald-400 transition-colors">Settings & Configuration</h2>
            <p className="text-[13px] font-medium text-slate-300 leading-relaxed max-w-lg">Update your restaurant's routing rules, receipt address, and configure UPI / Payment integrations.</p>
            <div className="card-hover-border" style={{ borderBottomColor: '#10b981' }}></div>
          </Link>

        </div>
      </main>

      {/* GLOBAL STYLES */}
      <style dangerouslySetInnerHTML={{__html: `
        .dashboard-card {
          position: relative;
          display: flex;
          flex-direction: column;
          background: rgba(255, 255, 255, 0.88);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          border: 1px solid rgba(226, 232, 240, 0.8);
          border-radius: 1.5rem;
          padding: 1.75rem;
          box-shadow: 0 2px 8px rgba(0,0,0,0.03), 0 1px 2px rgba(0,0,0,0.02);
          animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) both;
          transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1),
                      box-shadow 0.4s cubic-bezier(0.16, 1, 0.3, 1),
                      border-color 0.4s ease,
                      background 0.4s ease;
          text-decoration: none;
        }

        .dashboard-card:hover {
          transform: translateY(-5px) scale(1.005);
          box-shadow: 0 20px 48px rgba(5, 150, 105, 0.09), 0 4px 12px rgba(0,0,0,0.04);
          background: rgba(255, 255, 255, 1);
          border-color: rgba(16, 185, 129, 0.28);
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
          box-shadow: 0 2px 8px rgba(16, 185, 129, 0.06);
          flex-shrink: 0;
        }

        .dashboard-card:hover .card-icon-wrapper {
          transform: scale(1.12) rotate(-6deg);
          background-color: #10b981;
          color: #ffffff;
          box-shadow: 0 10px 28px rgba(16, 185, 129, 0.32);
          border-color: transparent;
        }

        .card-title {
          font-size: 1.1rem;
          font-weight: 900;
          color: #1e293b;
          margin-bottom: 0.5rem;
          letter-spacing: -0.018em;
          transition: color 0.3s ease;
          line-height: 1.3;
        }

        .dashboard-card:hover .card-title {
          color: #047857;
        }

        .card-desc {
          font-size: 0.8125rem;
          font-weight: 500;
          color: #64748b;
          line-height: 1.65;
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
          border-radius: 0 0 1.5rem 1.5rem;
        }

        .dashboard-card:hover .card-hover-border {
          transform: scaleX(1);
        }

        /* Shine sweep on hover */
        .dashboard-card::after {
          content: '';
          position: absolute;
          top: 0;
          left: -80%;
          width: 50%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent);
          transform: skewX(-15deg);
          transition: left 0.55s ease;
          pointer-events: none;
          border-radius: 1.5rem;
        }

        .dashboard-card:hover::after {
          left: 140%;
        }

        .animate-slide-down {
          animation: slideDown 0.65s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        .animate-fade-in {
          animation: fadeIn 0.35s ease forwards;
        }

        @keyframes slideUp {
          0%   { opacity: 0; transform: translateY(28px) scale(0.98); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }

        @keyframes slideDown {
          0%   { opacity: 0; transform: translateY(-18px); }
          100% { opacity: 1; transform: translateY(0); }
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.92) translateY(-3px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }

        /* Staggered card entry */
        .grid > a:nth-child(1)  { animation-delay: 0.00s; }
        .grid > a:nth-child(2)  { animation-delay: 0.05s; }
        .grid > a:nth-child(3)  { animation-delay: 0.10s; }
        .grid > a:nth-child(4)  { animation-delay: 0.15s; }
        .grid > a:nth-child(5)  { animation-delay: 0.20s; }
        .grid > a:nth-child(6)  { animation-delay: 0.25s; }
        .grid > a:nth-child(7)  { animation-delay: 0.30s; }
        .grid > a:nth-child(8)  { animation-delay: 0.35s; }
        .grid > a:nth-child(9)  { animation-delay: 0.40s; }
        .grid > a:nth-child(10) { animation-delay: 0.45s; }
        .grid > a:nth-child(11) { animation-delay: 0.50s; }
      `}} />
    </div>
  );
}