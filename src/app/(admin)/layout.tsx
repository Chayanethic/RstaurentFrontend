"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, ShoppingBag, Package, Activity, Utensils, Map, MonitorPlay, Menu, X, LogOut, ChefHat, Store } from "lucide-react";
import { supabase } from "@/lib/supabase"; 

// 🚨 ADDED "/coming-soon" SO THE SIDEBAR HIDES BEAUTIFULLY
const FULL_SCREEN_ROUTES = [
  "/pos", 
  "/kitchen-display", 
  "/floor-plan",
  "/coming-soon" 
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const isFullScreen = FULL_SCREEN_ROUTES.some(route => pathname?.includes(route));

  if (isFullScreen) {
    return <div className="min-h-screen bg-[#f8faf9] text-slate-900">{children}</div>;
  }

  // 🚨 NAVIGATION LINKS (Unbuilt pages now point to /coming-soon)
  const mainLinks = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Live Orders", href: "/coming-soon", icon: ShoppingBag }, // Redirects to Coming Soon
    { name: "Store Room", href: "/inventory", icon: Package },
    { name: "Analytics", href: "/revenue", icon: Activity },
    { name: "Menu Setup", href: "/menu", icon: Utensils },
  ];

  const toolsLinks = [
    { name: "POS Terminal", href: "/coming-soon", icon: MonitorPlay }, // Redirects to Coming Soon
    { name: "Kitchen Display", href: "/coming-soon", icon: ChefHat }, // Redirects to Coming Soon
    { name: "Floor Plan", href: "/floor-plan", icon: Map },
  ];

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-[#f8faf9] text-slate-900 font-sans selection:bg-emerald-100">
      
      {/* --- MOBILE HEADER (🚨 FIXED GLITCH) --- */}
      <header className="md:hidden bg-white border-b border-emerald-100 p-4 flex items-center justify-between sticky top-0 z-50 shadow-sm w-full">
        {/* flex-1 min-w-0 prevents the text from pushing the menu button off screen! */}
        <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
          <div className="w-8 h-8 bg-emerald-600 rounded-lg flex-shrink-0 flex items-center justify-center text-white shadow-md">
            <Store size={18} />
          </div>
          <h1 className="text-lg font-black text-emerald-950 tracking-tight truncate">
            SmartHotel OS
          </h1>
        </div>
        
        {/* flex-shrink-0 protects the button from being squished */}
        <button 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="text-emerald-700 hover:bg-emerald-100 p-2 bg-emerald-50 rounded-lg transition-colors flex-shrink-0"
        >
          {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>

      {/* --- MOBILE DROPDOWN MENU --- */}
      {isMobileMenuOpen && (
        <nav className="md:hidden fixed inset-0 top-[73px] bg-white/95 backdrop-blur-md z-40 flex flex-col p-4 space-y-2 border-b border-emerald-100 animate-fade-in custom-scrollbar overflow-y-auto pb-24">
          <p className="text-[10px] font-black text-emerald-600/50 uppercase tracking-widest px-4 mb-1">Main Menu</p>
          {mainLinks.map((link) => {
            const isActive = pathname?.includes(link.href) && link.href !== "/coming-soon";
            return (
              <Link key={link.name} href={link.href} className={`flex items-center gap-3 px-4 py-4 rounded-xl text-xs font-black uppercase tracking-widest transition-colors ${isActive ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-[#f9fdfa] border border-emerald-50 text-emerald-700 hover:bg-emerald-50'}`}>
                <link.icon size={18} /> {link.name}
              </Link>
            );
          })}

          <p className="text-[10px] font-black text-emerald-600/50 uppercase tracking-widest px-4 mt-4 mb-1">Live Tools</p>
          {toolsLinks.map((link) => (
             <Link key={link.name} href={link.href} className="flex items-center gap-3 px-4 py-4 bg-[#f9fdfa] border border-emerald-50 rounded-xl text-xs font-black uppercase tracking-widest text-emerald-700 hover:bg-emerald-50 transition-colors">
               <link.icon size={18} /> {link.name}
             </Link>
          ))}
          
          <button onClick={handleLogout} className="flex items-center justify-center gap-2 px-4 py-4 mt-6 border border-rose-200 bg-rose-50 rounded-xl text-xs font-black uppercase tracking-widest text-rose-600 active:bg-rose-100 transition-colors shadow-sm">
            <LogOut size={16} /> Secure Logout
          </button>
        </nav>
      )}

      {/* --- DESKTOP SIDEBAR --- */}
      <aside className="w-64 bg-white border-r border-emerald-100 flex flex-col hidden md:flex sticky top-0 h-screen shrink-0 z-20 shadow-[4px_0_24px_-12px_rgba(0,0,0,0.1)]">
        
        <div className="p-6 border-b border-emerald-50 flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-600/20">
            <Store size={20} />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-black text-emerald-950 tracking-tight truncate">SmartHotel</h1>
            <p className="text-[9px] font-bold text-emerald-600/70 uppercase tracking-widest mt-0.5 truncate">Operating System</p>
          </div>
        </div>
        
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto custom-scrollbar">
          <p className="px-4 text-[9px] font-black text-emerald-600/40 uppercase tracking-widest mb-3 mt-2">Management</p>
          {mainLinks.map((link) => {
            const isActive = pathname?.includes(link.href) && link.href !== "/coming-soon";
            return (
              <Link key={link.name} href={link.href} className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${isActive ? 'bg-emerald-50 text-emerald-700 shadow-sm border border-emerald-100' : 'text-slate-500 hover:bg-emerald-50/50 hover:text-emerald-700 border border-transparent'}`}>
                <link.icon size={16} className={isActive ? "text-emerald-600" : "text-slate-400"} /> {link.name}
              </Link>
            );
          })}

          <div className="pt-6 pb-2">
            <p className="px-4 text-[9px] font-black text-emerald-600/40 uppercase tracking-widest">Full Screen Tools</p>
          </div>
          {toolsLinks.map((link) => (
             <Link key={link.name} href={link.href} className="flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest text-slate-500 hover:bg-emerald-50/50 hover:text-emerald-700 transition-colors border border-transparent">
               <link.icon size={16} className="text-slate-400" /> {link.name}
             </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-emerald-50 bg-[#f9fdfa]">
          <button onClick={handleLogout} className="w-full flex justify-center items-center gap-2 px-4 py-3.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-rose-500 bg-white hover:bg-rose-50 border border-rose-100 transition-colors shadow-sm">
            <LogOut size={14} /> Secure Logout
          </button>
        </div>
      </aside>

      {/* --- MAIN WORKSPACE AREA --- */}
      <main className="flex-1 overflow-y-auto relative w-full h-screen custom-scrollbar">
        {children}
      </main>

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; } 
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; } 
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .animate-fade-in { animation: fadeIn 0.2s ease-in-out forwards; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
      `}} />
    </div>
  );
}