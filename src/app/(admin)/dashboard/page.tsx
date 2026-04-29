"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";

// 🚨 ADDED: Your Golang Backend URL
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function DashboardPage() {
  const [email, setEmail] = useState("");
  // 🚨 CTO FIX 1: Tell TypeScript these are exactly strings (not 'never' or 'null')
  const [hotelName, setHotelName] = useState<string>("");
  const [hotelId, setHotelId] = useState<string | null>(null);
  
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const initializeDashboard = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      } 
      
      setEmail(session.user.email || "");

      try {
        const setupRes = await fetch(`${BACKEND_URL}/api/setup-hotel`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: session.user.email }),
          cache: "no-store" // 🚨 FORCE NEXT.JS TO BYPASS CACHE!
        });
        const setupData = await setupRes.json();
        
        // 🚨 FRONTEND DETECTIVE: Print exactly what Go sent us!
        console.log("📦 DATA RECEIVED FROM GO:", setupData);
        
        // 🚨 SMARTER CHECK: Look for the ID in both possible formats
        const actualHotelId = setupData.hotelId || (setupData.hotel && setupData.hotel.id);

        if (actualHotelId) {
          // Save the ID to state
          setHotelId(actualHotelId);
          
          const hotelRes = await fetch(`${BACKEND_URL}/api/hotel?hotelId=${actualHotelId}`);
          if (hotelRes.ok) {
            const hotelData = await hotelRes.json();
            if (hotelData.name) setHotelName(hotelData.name);
          }
        } else {
          // If the ID is STILL missing, let's print a big red error so we know why
          console.error("❌ Go returned a successful response, but the hotelId was missing/null!", setupData);
        }
      } catch (error) {
        console.error("Failed to load hotel info", error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeDashboard();
  }, [router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  /* // 🚨 FUTURE DELIVERY HUB LOGIC (SAFELY COMMENTED OUT FOR LATER)
  // When you finish building the Delivery Hub, uncomment this function 
  // and change the Link below back to a <div onClick={navigateToDeliveryServer}>
  
  const navigateToDeliveryServer = async () => {
    if (!hotelId) return;
    const { data: { session } } = await supabase.auth.getSession();
    
    const deliveryServerUrl = process.env.NODE_ENV === 'production' 
      ? 'https://delivery.yourwebsite.com' 
      : 'http://localhost:3001'; 
      
    window.open(`${deliveryServerUrl}/admin/dashboard?hotelId=${hotelId}&token=${session?.access_token}`, '_blank');
  };
  */

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center text-emerald-600">
        <div className="w-10 h-10 border-4 border-emerald-100 border-t-emerald-600 rounded-full animate-spin mb-4 shadow-sm"></div>
        <p className="font-bold tracking-widest uppercase text-[10px] animate-pulse text-emerald-500">Loading Workspace...</p>
      </div>
    );
  }

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-24 relative overflow-hidden">
      
      {/* 1. BRAND DNA: Subtle Emerald & Teal Background Glows */}
      <div className="absolute top-0 left-1/4 w-[800px] h-[400px] bg-emerald-400/10 rounded-full blur-[120px] pointer-events-none -translate-y-1/2"></div>
      <div className="absolute top-20 right-0 w-[600px] h-[600px] bg-teal-400/10 rounded-full blur-[120px] pointer-events-none translate-x-1/3"></div>

      {/* --- SLEEK TOP NAVIGATION BAR --- */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200 shadow-[0_4px_20px_rgb(0,0,0,0.02)]">
        <div className="max-w-[1400px] mx-auto px-6 sm:px-10 h-16 flex items-center justify-between">
          
          {/* Left: Brand Identity */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-lg flex items-center justify-center shadow-md shadow-emerald-500/20">
              <span className="text-white text-sm font-black">
                {/* 🚨 CTO FIX 2: Wrapped hotelName in String() to mathematically guarantee it will not crash Vercel */}
                {hotelName ? String(hotelName).charAt(0).toUpperCase() : "S"}
              </span>
            </div>
            <h1 className="font-black text-lg tracking-tight text-slate-900 truncate max-w-[200px] sm:max-w-xs">
              {hotelName || "SmartHotel OS"}
            </h1>
            <span className="hidden sm:flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest border border-emerald-200 ml-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live
            </span>
          </div>

          {/* Right: User Profile & Actions */}
          <div className="flex items-center gap-4">
            <div className="hidden md:flex flex-col items-end">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Admin Account</span>
              <span className="text-xs font-semibold text-slate-700">{email}</span>
            </div>
            <button
              onClick={handleLogout}
              className="text-xs font-bold text-slate-500 hover:text-emerald-700 px-3 py-1.5 rounded-md hover:bg-emerald-50 transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* --- MAIN DASHBOARD CONTENT --- */}
      <main className="max-w-[1400px] mx-auto px-6 sm:px-10 relative z-10 pt-10">
        
        {/* Clean, Professional Welcome Area */}
        <div className="mb-10 animate-slide-down">
          <h2 className="text-3xl font-black tracking-tight text-slate-900 mb-2">
            {greeting}.
          </h2>
          <p className="text-slate-500 font-medium text-sm max-w-2xl">
            Here is an overview of your restaurant's operations. Select a module below to manage your digital presence, kitchen, and analytics.
          </p>
        </div>

        {/* --- 2. BRAND DNA: UNIFIED EMERALD GRID --- */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 xl:gap-8">
          
          {/* 🚨 ADDED prefetch={false} TO ALL LINKS TO SAVE VERCEL EDGE REQUESTS */}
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

          <Link href="/live-orders" prefetch={false} className="dashboard-card group relative overflow-hidden">
            <div className="absolute top-6 right-6 flex items-center gap-2 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-100 z-20">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-rose-500"></span>
              </span>
            </div>
            <div className="card-icon-wrapper">
              <span className="text-2xl">🍳</span>
            </div>
            <h2 className="card-title">Live Kitchen</h2>
            <p className="card-desc">Real-time, zero-lag dashboard for your chefs to see incoming orders instantly.</p>
            <div className="card-hover-border"></div>
          </Link>

          <Link href="/floor-plan" prefetch={false} className="dashboard-card group">
            <div className="card-icon-wrapper">
              <span className="text-2xl">🗺️</span>
            </div>
            <h2 className="card-title">Floor Plan</h2>
            <p className="card-desc">Bird's-eye view of all tables, current bills, and active dining statuses.</p>
            <div className="card-hover-border"></div>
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

          {/* 🚨 THE NEW POS / KIOSK BRIDGE 🚨 */}
          <Link 
            href={hotelId ? `/kiosk/${hotelId}/` : "#"} 
            target="_blank" 
            rel="noopener noreferrer"
            prefetch={false}
            className="dashboard-card group border-purple-200 hover:border-purple-400 bg-purple-50/30"
          >
            <div className="card-icon-wrapper" style={{ backgroundColor: '#f3e8ff', color: '#9333ea' }}>
              <span className="text-2xl">🖥️</span>
            </div>
            <h2 className="card-title text-purple-900 group-hover:text-purple-700">POS / Kiosk Terminal</h2>
            <p className="card-desc">Launch the secure, fullscreen counter POS system for walk-in orders and fast billing.</p>
            <div className="card-hover-border" style={{ borderBottomColor: '#a855f7' }}></div>
          </Link>

          {/* 🚨 THE MICROSERVICE BRIDGE: CLOUD DELIVERY HUB 🚨 */}
          {/* NOW ROUTES TO COMING SOON PAGE */}
          <Link 
            href="/coming-soon" 
            prefetch={false}
            className="dashboard-card group cursor-pointer border-blue-200 hover:border-blue-400 bg-blue-50/30"
          >
            <div className="card-icon-wrapper" style={{ backgroundColor: '#eff6ff', color: '#2563eb' }}>
              <span className="text-2xl">🛵</span>
            </div>
            <h2 className="card-title text-blue-900 group-hover:text-blue-700">Cloud Delivery Hub</h2>
            <p className="card-desc">Manage external deliveries, dispatch drivers, and view separate delivery revenue.</p>
            <div className="card-hover-border" style={{ borderBottomColor: '#3b82f6' }}></div>
          </Link>

          <Link href="/settings" prefetch={false} className="dashboard-card group xl:col-span-4">
            <div className="w-14 h-14 rounded-xl flex items-center justify-center mb-6 transition-all duration-400 bg-slate-100 text-slate-600 group-hover:bg-slate-800 group-hover:text-white shadow-slate-500/20">
              <span className="text-2xl">⚙️</span>
            </div>
            <h2 className="text-xl font-black text-slate-800 mb-2 tracking-tight group-hover:text-slate-900 transition-colors">Settings & Configuration</h2>
            <p className="text-[13px] font-medium text-slate-500 leading-relaxed max-w-md">Update your restaurant's branding, receipt address, and configure UPI / Payment gateways.</p>
            <div className="absolute bottom-0 left-0 right-0 height-[3px] scale-x-0 origin-left transition-transform duration-400 border-b-[3px] border-slate-800 group-hover:scale-x-100"></div>
          </Link>

        </div>
      </main>

      {/* --- GLOBAL CSS FOR UNIFIED EMERALD UI --- */}
      <style dangerouslySetInnerHTML={{__html: `
        .dashboard-card {
          position: relative;
          display: flex;
          flex-direction: column;
          background: rgba(255, 255, 255, 0.9);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(226, 232, 240, 0.8); /* slate-200 */
          border-radius: 1.5rem; 
          padding: 2rem; 
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.02);
          transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
          overflow: hidden;
          animation: slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) backwards;
        }

        .dashboard-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 20px 40px rgba(5, 150, 105, 0.08); /* Emerald shadow glow */
          background: rgba(255, 255, 255, 1);
          border-color: rgba(16, 185, 129, 0.2); /* Emerald border */
        }

        .card-icon-wrapper {
          width: 3.5rem; 
          height: 3.5rem; 
          border-radius: 1rem; 
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 1.5rem;
          background-color: #ecfdf5; /* emerald-50 */
          color: #059669; /* emerald-600 */
          transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .dashboard-card:hover .card-icon-wrapper {
          transform: scale(1.1) rotate(-5deg);
          background-color: #059669; /* emerald-600 */
          color: #ffffff;
          box-shadow: 0 10px 25px rgba(5, 150, 105, 0.3);
        }

        .card-title {
          font-size: 1.25rem;
          font-weight: 900;
          color: #1e293b; /* slate-800 */
          margin-bottom: 0.5rem;
          letter-spacing: -0.025em;
          transition: color 0.3s ease;
        }
        
        .dashboard-card:hover .card-title {
          color: #047857; /* emerald-700 */
        }

        .card-desc {
          font-size: 0.8125rem; /* 13px */
          font-weight: 500;
          color: #64748b; /* slate-500 */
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
          border-bottom: 3px solid #10b981; /* emerald-500 */
        }

        .dashboard-card:hover .card-hover-border {
          transform: scaleX(1);
        }

        .animate-slide-down {
          animation: slideDown 0.4s cubic-bezier(0.16, 1, 0.3, 1);
        }

        @keyframes slideUp {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-15px); }
          to { opacity: 1; transform: translateY(0); }
        }

        /* Staggered card loading */
        .grid > a:nth-child(1) { animation-delay: 0.05s; }
        .grid > a:nth-child(2) { animation-delay: 0.10s; }
        .grid > a:nth-child(3) { animation-delay: 0.15s; }
        .grid > a:nth-child(4) { animation-delay: 0.20s; }
        .grid > a:nth-child(5) { animation-delay: 0.25s; }
        .grid > a:nth-child(6) { animation-delay: 0.30s; }
        .grid > a:nth-child(7) { animation-delay: 0.35s; }
        .grid > a:nth-child(8) { animation-delay: 0.40s; } /* POS KIOSK */
        .grid > a:nth-child(9) { animation-delay: 0.45s; } /* Delivery Hub */
        .grid > a:nth-child(10) { animation-delay: 0.50s; } /* Settings */
      `}} />
    </div>
  );
}