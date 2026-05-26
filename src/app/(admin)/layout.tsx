"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { 
  LayoutDashboard, Package, Activity, Utensils, Map, 
  MonitorPlay, Menu, X, LogOut, ChefHat, Store, 
  Megaphone, Settings, LayoutGrid, BellRing, BellOff, Users, 
  User, Zap
} from "lucide-react";
import { supabase } from "@/lib/supabase"; 
import toast from "react-hot-toast";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

// 🚨 Live tools that require 100% of the screen
const FULL_SCREEN_ROUTES = [
  "/pos", 
  "/live-orders", 
  "/floor-plan",  
  "/coming-soon" 
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [hotelId, setHotelId] = useState<string | null>(null);
  const [hotelName, setHotelName] = useState<string>("SmartHotel OS");
  const [adminEmail, setAdminEmail] = useState<string>("admin@hotel.com");
  const [showMobileEmail, setShowMobileEmail] = useState(false);

  // 🚨 GLOBAL NOTIFICATION STATES 
  const [unconfirmedCount, setUnconfirmedCount] = useState(0); 
  const [preparingCount, setPreparingCount] = useState(0);     
  const [readyCount, setReadyCount] = useState(0);             
  const [ongoingCount, setOngoingCount] = useState(0);         

  const [audioEnabled, setAudioEnabled] = useState(false);
  const audioEnabledRef = useRef(audioEnabled);
  
  const isFullScreen = FULL_SCREEN_ROUTES.some(route => pathname?.includes(route));
  const isFullScreenRef = useRef(isFullScreen);
  const fetchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => { audioEnabledRef.current = audioEnabled; }, [audioEnabled]);
  useEffect(() => { isFullScreenRef.current = isFullScreen; }, [isFullScreen]);
  useEffect(() => { setIsMobileMenuOpen(false); }, [pathname]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const playBell = () => {
    if (!audioEnabledRef.current) return;
    try {
      const bell = new Audio("/bell.mp3"); 
      bell.play().catch(() => {});
    } catch (error) {}
  };

  useEffect(() => {
    const initGlobalSync = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      
      if (session.user.email) setAdminEmail(session.user.email);

      const res = await fetch(`${BACKEND_URL}/api/setup-hotel`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: session.user.email }),
      });
      const data = await res.json();
      
      if (data.hotelId) {
        setHotelId(data.hotelId);
        fetchHotelConfig(data.hotelId);
        triggerOptimizedFetch(data.hotelId);
      }
    };
    initGlobalSync();
  }, []);

  const fetchHotelConfig = async (id: string) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/hotel?hotelId=${id}&_t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const hotelData = await res.json();
        if (hotelData.name) setHotelName(hotelData.name);
      }
    } catch (e) {}
  };

  const triggerOptimizedFetch = (id: string) => {
    if (fetchTimeoutRef.current) clearTimeout(fetchTimeoutRef.current);
    fetchTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/orders?hotelId=${id}&_t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const orders = await res.json();
          if (Array.isArray(orders)) {
             setUnconfirmedCount(orders.filter(o => o.status === "UNCONFIRMED").length);
             setPreparingCount(orders.filter(o => o.status === "PREPARING").length);
             setReadyCount(orders.filter(o => o.status === "READY").length);
             setOngoingCount(orders.filter(o => o.status !== "COMPLETED" && o.status !== "CANCELLED").length);
          }
        }
      } catch (e) {}
    }, 300); 
  };

  useEffect(() => {
    if (!hotelId) return;

    const handleRealtimePing = (payload: any) => {
      if (payload.table === 'Order' || payload.table === 'orders') {
        const newOrder = payload.new;
        const oldOrder = payload.old;

        if (payload.eventType === 'INSERT' && !isFullScreenRef.current) {
            playBell();
            if (newOrder?.status === 'UNCONFIRMED') {
                toast(`🚨 Table ${newOrder.tableNumber || '?'} Needs Approval!`, { style: { background: '#fff1f2', color: '#e11d48', fontWeight: '900', border: '1px solid #ffe4e6' }});
            } else {
                toast(`🧑‍🍳 Table ${newOrder.tableNumber || '?'} Sent to Kitchen.`, { style: { background: '#fffbeb', color: '#b45309', fontWeight: '900', border: '1px solid #fef3c7' }});
            }
        } else if (payload.eventType === 'UPDATE' && oldOrder?.status !== newOrder?.status && !isFullScreenRef.current) {
            if (oldOrder?.status === 'UNCONFIRMED' && newOrder?.status === 'PREPARING') {
                playBell();
                toast(`🧑‍🍳 Table ${newOrder.tableNumber || '?'} Sent to Kitchen!`, { style: { background: '#f0fdf4', color: '#047857', fontWeight: '900', border: '1px solid #dcfce7' }});
            }
            if (oldOrder?.status === 'PREPARING' && newOrder?.status === 'READY') {
                playBell();
                toast(`🛎️ Food Ready! Serve Table ${newOrder.tableNumber || '?'}`, { style: { background: '#eff6ff', color: '#1d4ed8', fontWeight: '900', border: '1px solid #dbeafe' }});
            }
        } 
        triggerOptimizedFetch(hotelId);
      }
    };

    const globalChannel = supabase
      .channel(`global-sidebar-sync-${hotelId}`)
      .on('postgres_changes', { event: '*', schema: 'public' }, handleRealtimePing)
      .subscribe();
      
    return () => { supabase.removeChannel(globalChannel); };
  }, [hotelId]);

  if (isFullScreen) {
    return <div className="min-h-screen bg-[#f8faf9] text-slate-900">{children}</div>;
  }

  const analyticsLinks = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Revenue & Sales", href: "/revenue", icon: Activity },
    { name: "Marketing Hub", href: "/marketing", icon: Megaphone },
    { name: "Upsells", href: "/upsells", icon: Zap },
  ];

  const operationsLinks = [
    { name: "Menu Setup", href: "/menu", icon: Utensils },
    { name: "Inventory", href: "/inventory", icon: Package },
    { name: "Table Config", href: "/tables", icon: LayoutGrid },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  const liveToolsLinks = [
    { 
      name: "Active Floor Plan", 
      href: "/floor-plan", 
      icon: Map,
      pingCount: ongoingCount, 
      colorClass: "bg-emerald-500 shadow-[0_0_14px_rgba(16,185,129,0.45)]" 
    },
    { 
      name: "Kitchen Display", 
      href: "/live-orders", 
      icon: ChefHat,
      pingCount: preparingCount,
      colorClass: "bg-amber-500 shadow-[0_0_14px_rgba(245,158,11,0.45)]" 
    },
    { 
      name: "POS Terminal", 
      href: "/coming-soon", 
      icon: MonitorPlay,
      colorClass: "bg-purple-500 shadow-[0_0_14px_rgba(168,85,247,0.45)]"
    }, 
  ];

  const hasAlerts = unconfirmedCount > 0 || preparingCount > 0;

  return (
    <div className="flex flex-col md:flex-row min-h-screen font-sans bg-[#f8faf9] text-slate-900 selection:bg-emerald-100 transition-colors duration-500">

      {/* ===========================
          MOBILE HEADER
      =========================== */}
      <header className="md:hidden bg-white/90 backdrop-blur-xl border-b border-slate-100 px-4 py-3.5 flex items-center justify-between w-full z-40 shadow-sm sticky top-0 transition-colors duration-500">
        <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
          <div className="relative shrink-0">
            <div className="w-9 h-9 bg-gradient-to-br from-emerald-400 to-emerald-700 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-500/25">
              <Store size={17} />
            </div>
            {hasAlerts && (
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 border-2 border-white rounded-full animate-pulse"></span>
            )}
          </div>
          <h1 className="text-base font-black tracking-tight truncate flex-1 min-w-0 text-slate-900">
            {hotelName}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Email popup */}
          <div className="relative">
            <button 
              onClick={() => setShowMobileEmail(!showMobileEmail)} 
              className="w-9 h-9 flex items-center justify-center rounded-xl transition-all bg-slate-100 text-slate-500 hover:bg-slate-200 active:scale-95"
            >
              <User size={16} />
            </button>
            {showMobileEmail && (
              <div className="absolute top-12 right-0 bg-white shadow-2xl shadow-slate-200 border border-slate-100 rounded-2xl p-4 z-50 animate-fade-in min-w-[180px]">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1.5">Admin Account</p>
                <p className="text-xs font-bold text-slate-900 break-all">{adminEmail}</p>
              </div>
            )}
          </div>

          <button 
            onClick={() => setAudioEnabled(!audioEnabled)} 
            className={`w-9 h-9 flex items-center justify-center rounded-xl transition-all active:scale-95 ${audioEnabled ? 'bg-blue-50 text-blue-600 shadow-sm border border-blue-100' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}
          >
            {audioEnabled ? <BellRing size={16} /> : <BellOff size={16} />}
          </button>

          <button 
            onClick={() => setIsMobileMenuOpen(true)} 
            className="w-9 h-9 flex items-center justify-center rounded-xl transition-all relative bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-100 shadow-sm active:scale-95"
          >
            <Menu size={18} />
            {hasAlerts && (
              <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-rose-500 border-2 border-white rounded-full animate-ping"></span>
            )}
          </button>
        </div>
      </header>

      {/* ===========================
          MOBILE DRAWER
      =========================== */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm animate-fade-in" 
            onClick={() => setIsMobileMenuOpen(false)}
          ></div>

          {/* Drawer */}
          <nav className="relative flex w-[288px] max-w-[88%] flex-col bg-white h-full shadow-2xl animate-slide-right">
            
            {/* Header */}
            <div className="px-5 py-5 border-b border-slate-100 flex justify-between items-center bg-gradient-to-br from-slate-50 to-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-emerald-700 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-500/25 shrink-0">
                  <Store size={19} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-black truncate text-slate-900">{hotelName}</h2>
                  <p className="text-[9px] font-black text-emerald-600 uppercase tracking-[0.2em] mt-0.5">Control Center</p>
                </div>
              </div>
              <button 
                onClick={() => setIsMobileMenuOpen(false)} 
                className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 shrink-0 transition-colors"
              >
                <X size={15} />
              </button>
            </div>

            {/* Nav */}
            <div className="flex-1 overflow-y-auto custom-scrollbar py-4 px-3 space-y-0.5 pb-24">
              <SideSection label="Analytics & Growth" />
              {analyticsLinks.map((link) => {
                const isActive = pathname?.includes(link.href) && link.href !== "/coming-soon";
                return (
                  <MobileNavLink key={link.name} link={link} isActive={isActive} />
                );
              })}

              <SideSection label="Store Operations" className="mt-4" />
              {operationsLinks.map((link) => {
                const isActive = pathname?.includes(link.href) && link.href !== "/coming-soon";
                return (
                  <MobileNavLink key={link.name} link={link} isActive={isActive} />
                );
              })}

              <SideSection label="Live Displays" className="mt-4" />
              {liveToolsLinks.map((link) => (
                <Link 
                  key={link.name} 
                  href={link.href}
                  className="flex items-center gap-3 px-3.5 py-3 bg-slate-900 rounded-xl text-xs font-black uppercase tracking-[0.1em] text-white hover:bg-slate-800 transition-all shadow-md relative overflow-hidden mb-1.5 active:scale-[0.98]"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/5 to-transparent pointer-events-none"></div>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${link.colorClass}`}>
                    <link.icon size={14} className="text-white" />
                  </div>
                  <span className="truncate">{link.name}</span>
                  {link.pingCount !== undefined && link.pingCount > 0 && (
                    <span className="ml-auto shrink-0 min-w-[22px] h-5 px-1.5 flex items-center justify-center rounded-md text-[10px] font-black bg-white/20 text-white animate-pulse">
                      {link.pingCount}
                    </span>
                  )}
                </Link>
              ))}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 shrink-0">
              <button 
                onClick={handleLogout} 
                className="w-full flex items-center justify-center gap-2 px-4 py-3.5 bg-white border border-rose-100 rounded-xl text-xs font-black uppercase tracking-widest text-rose-500 hover:bg-rose-50 active:bg-rose-100 transition-colors shadow-sm"
              >
                <LogOut size={14} /> Secure Logout
              </button>
            </div>
          </nav>
        </div>
      )}

      {/* ===========================
          DESKTOP SIDEBAR
      =========================== */}
      <aside className="w-[242px] bg-white hidden md:flex flex-col sticky top-0 h-screen shrink-0 z-20 border-r border-slate-100 shadow-[2px_0_20px_-10px_rgba(0,0,0,0.08)]">
        
        {/* Logo Area */}
        <div className="px-5 py-5 border-b border-slate-100 flex items-center gap-3">
          <div className="relative shrink-0">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-emerald-700 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-500/25">
              <Store size={19} />
            </div>
            {hasAlerts && (
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 border-2 border-white rounded-full animate-pulse"></span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-sm font-black tracking-tight truncate text-slate-900">{hotelName}</h1>
            <p className="text-[9px] font-black text-emerald-600 uppercase tracking-[0.2em] mt-0.5 truncate">Operating System</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto custom-scrollbar">
          <SideSection label="Analytics & Growth" />
          {analyticsLinks.map((link) => {
            const isActive = pathname?.includes(link.href) && link.href !== "/coming-soon";
            return (
              <DesktopNavLink key={link.name} link={link} isActive={isActive} />
            );
          })}

          <SideSection label="Store Operations" className="mt-5" />
          {operationsLinks.map((link) => {
            const isActive = pathname?.includes(link.href) && link.href !== "/coming-soon";
            return (
              <DesktopNavLink key={link.name} link={link} isActive={isActive} />
            );
          })}

          {/* Live Displays header with audio toggle */}
          <div className="mt-5 mb-1.5 px-3 flex items-center justify-between">
            <p className="text-[9px] font-black uppercase tracking-[0.18em] text-slate-400">Live Displays</p>
            <button
              onClick={() => setAudioEnabled(!audioEnabled)}
              title={audioEnabled ? "Mute Alerts" : "Enable Alerts"}
              className={`w-6 h-6 flex items-center justify-center rounded-lg transition-all ${audioEnabled ? 'bg-blue-50 text-blue-600 border border-blue-100' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}
            >
              {audioEnabled ? <BellRing size={11} /> : <BellOff size={11} />}
            </button>
          </div>

          {liveToolsLinks.map((link) => (
            <Link 
              key={link.name} 
              href={link.href}
              className="flex items-center gap-2.5 px-3 py-2.5 bg-slate-900 rounded-xl text-[10px] font-black uppercase tracking-[0.1em] text-white hover:bg-slate-800 transition-all shadow-md relative overflow-hidden mb-1.5 group"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/5 to-transparent pointer-events-none"></div>
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${link.colorClass}`}>
                <link.icon size={13} className="text-white" />
              </div>
              <span className="truncate">{link.name}</span>
              {link.pingCount !== undefined && link.pingCount > 0 && (
                <span className="ml-auto shrink-0 min-w-[20px] h-4.5 px-1.5 flex items-center justify-center rounded-md text-[9px] font-black bg-white/20 text-white animate-pulse">
                  {link.pingCount}
                </span>
              )}
            </Link>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-3 py-4 border-t border-slate-100 bg-slate-50/60 shrink-0">
          <p className="text-[9px] font-bold text-slate-400 truncate px-2 mb-3">{adminEmail}</p>
          <button 
            onClick={handleLogout} 
            className="w-full flex justify-center items-center gap-2 px-4 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest text-rose-500 bg-white hover:bg-rose-50 border border-rose-100 transition-colors shadow-sm active:scale-[0.98]"
          >
            <LogOut size={13} /> Secure Logout
          </button>
        </div>
      </aside>

      {/* ===========================
          MAIN CONTENT AREA
      =========================== */}
      <main className="flex-1 flex flex-col overflow-y-auto h-screen custom-scrollbar relative w-full transition-colors duration-500">
        
        {/* Live Alert Banner */}
        {(unconfirmedCount > 0 || preparingCount > 0 || readyCount > 0 || ongoingCount > 0) && (
          <div className="bg-white/80 backdrop-blur-xl border-b border-slate-200/80 px-4 py-2.5 flex gap-2.5 z-10 shrink-0 overflow-x-auto no-scrollbar items-center shadow-sm transition-colors duration-500">

            {unconfirmedCount > 0 && (
              <button 
                onClick={() => router.push('/floor-plan')} 
                className="shrink-0 min-w-max bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2 rounded-xl flex items-center gap-2.5 hover:bg-rose-100 transition-all active:scale-95 shadow-sm"
              >
                <span className="flex items-center gap-1.5 font-black text-[10px] uppercase tracking-[0.12em]">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0"></span>
                  {unconfirmedCount} Need Approval
                </span>
                <span className="text-[9px] font-black uppercase tracking-widest bg-rose-200 px-1.5 py-0.5 rounded-lg text-rose-800">Review →</span>
              </button>
            )}

            {preparingCount > 0 && (
              <button 
                onClick={() => router.push('/live-orders')} 
                className="shrink-0 min-w-max bg-amber-50 border border-amber-200 text-amber-700 px-3.5 py-2 rounded-xl flex items-center gap-2.5 hover:bg-amber-100 transition-all active:scale-95 shadow-sm"
              >
                <span className="flex items-center gap-1.5 font-black text-[10px] uppercase tracking-[0.12em]">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse shrink-0"></span>
                  {preparingCount} Cooking
                </span>
                <span className="text-[9px] font-black uppercase tracking-widest bg-amber-200 px-1.5 py-0.5 rounded-lg text-amber-800">Kitchen →</span>
              </button>
            )}

            {readyCount > 0 && (
              <button 
                onClick={() => router.push('/floor-plan')} 
                className="shrink-0 min-w-max bg-blue-50 border border-blue-200 text-blue-700 px-3.5 py-2 rounded-xl flex items-center gap-2.5 hover:bg-blue-100 transition-all active:scale-95 shadow-sm"
              >
                <span className="flex items-center gap-1.5 font-black text-[10px] uppercase tracking-[0.12em]">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse shrink-0"></span>
                  {readyCount} Ready To Serve
                </span>
                <span className="text-[9px] font-black uppercase tracking-widest bg-blue-200 px-1.5 py-0.5 rounded-lg text-blue-800">Deliver →</span>
              </button>
            )}

            {ongoingCount > 0 && (
              <button 
                onClick={() => router.push('/floor-plan')} 
                className="shrink-0 min-w-max bg-emerald-50 border border-emerald-200 text-emerald-700 px-3.5 py-2 rounded-xl flex items-center gap-2.5 hover:bg-emerald-100 transition-all active:scale-95 shadow-sm"
              >
                <span className="flex items-center gap-1.5 font-black text-[10px] uppercase tracking-[0.12em]">
                  <Users size={13} className="shrink-0 text-emerald-500" />
                  {ongoingCount} Active Orders
                </span>
                <span className="text-[9px] font-black uppercase tracking-widest bg-emerald-200 px-1.5 py-0.5 rounded-lg text-emerald-800">Floor Plan →</span>
              </button>
            )}
          </div>
        )}

        {children}
      </main>

      {/* === GLOBAL STYLES === */}
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 3px; height: 3px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #cbd5e1; }

        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }

        .animate-fade-in { animation: fadeIn 0.2s ease-in-out forwards; }
        .animate-slide-right { animation: slideRight 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }

        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideRight { from { transform: translateX(-100%); } to { transform: translateX(0); } }

        /* Sidebar nav active glow */
        .nav-active-glow {
          box-shadow: inset 3px 0 0 #10b981;
        }
      `}} />
    </div>
  );
}

/* ===========================
   HELPER COMPONENTS
=========================== */

function SideSection({ label, className = "" }: { label: string; className?: string }) {
  return (
    <p className={`px-3 text-[9px] font-black uppercase tracking-[0.18em] text-slate-400 mb-1.5 ${className}`}>
      {label}
    </p>
  );
}

function DesktopNavLink({ link, isActive }: { link: any; isActive: boolean }) {
  return (
    <Link
      href={link.href}
      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.1em] transition-all group ${
        isActive 
          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100 shadow-sm nav-active-glow' 
          : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700 border border-transparent'
      }`}
    >
      <link.icon size={14} className={isActive ? "text-emerald-600" : "text-slate-400 group-hover:text-slate-500"} />
      {link.name}
    </Link>
  );
}

function MobileNavLink({ link, isActive }: { link: any; isActive: boolean }) {
  return (
    <Link
      href={link.href}
      className={`flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-black uppercase tracking-[0.08em] transition-all ${
        isActive 
          ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' 
          : 'text-slate-500 hover:bg-slate-50 border border-transparent'
      }`}
    >
      <link.icon size={17} className={isActive ? "text-emerald-600" : "text-slate-400"} />
      {link.name}
    </Link>
  );
}