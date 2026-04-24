"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

// 🚨 ADDED: Your Golang Backend URL
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function SmartFloorPlan() {
  const router = useRouter();
  const [hotelId, setHotelId] = useState<string | null>(null);
  const [floorPlan, setFloorPlan] = useState<any[]>([]);
  const [todaysRevenue, setTodaysRevenue] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);

  // Seat Editor Modal State
  const [editingTable, setEditingTable] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fullscreen State
  const [isFullscreen, setIsFullscreen] = useState(false);

  // 1. Initial Setup
  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.push("/login");

      // 🚨 UPDATED: Pointing to Go setup-hotel
      const res = await fetch(`${BACKEND_URL}/api/setup-hotel`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: session.user.email }),
      });
      const data = await res.json();
      
      if (data.hotelId) {
        setHotelId(data.hotelId);
        await fetchFloorPlan(data.hotelId);
      }
      setIsLoading(false);
    };
    init();
  }, [router]);

  // 2. Fetch Aggregated Data
  const fetchFloorPlan = async (id: string) => {
    try {
      // 🚨 UPDATED: Pointing to Go floor-plan
      const res = await fetch(`${BACKEND_URL}/api/floor-plan?hotelId=${id}`);
      if (res.ok) setFloorPlan(await res.json());
    } catch (error) { console.error("Failed to fetch floor plan:", error); }
  };

  // 3. Fetch Revenue
  useEffect(() => {
    if (hotelId) {
      // 🚨 UPDATED: Pointing to Go revenue
      fetch(`${BACKEND_URL}/api/revenue?hotelId=${hotelId}`)
        .then(res => res.json())
        .then(data => setTodaysRevenue(data.todaysRevenue || 0))
        .catch(() => console.error("Failed to fetch revenue"));
    }
  }, [hotelId, floorPlan]);

  // 4. WebSocket
  // Note: This remains identical because it listens directly to your Supabase PostgreSQL database!
  useEffect(() => {
    if (!hotelId) return;
    const channel = supabase
      .channel('smart-floor-plan')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'Order', filter: `hotelId=eq.${hotelId}` }, () => fetchFloorPlan(hotelId))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [hotelId]);

  // --- FULLSCREEN LOGIC ---
  useEffect(() => {
    // Listen for the escape key native exit to keep state in sync
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        toast.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  // 5. Update Status
  const updateOrderStatus = async (orderId: string, newStatus: string, tableId: string) => {
    try {
      // 🚨 UPDATED: Pointing to Go order update
      await fetch(`${BACKEND_URL}/api/orders/${orderId}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      
      if (newStatus === "COMPLETED") {
        // 🚨 UPDATED: Pointing to Go edit-seats
        await fetch(`${BACKEND_URL}/api/floor-plan/edit-seats`, {
          method: "PATCH", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tableId, capacity: floorPlan.find(t=>t.id === tableId).capacity, occupiedSeats: 0 })
        });
      }
      fetchFloorPlan(hotelId!);
    } catch (error) { toast.error("Error updating table status."); }
  };

  // 6. Save Seats
  const handleSaveSeats = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingTable.occupiedSeats > editingTable.capacity) {
      return toast.error("Occupied seats cannot be greater than the table capacity!");
    }
    setIsSubmitting(true);
    try {
      // 🚨 UPDATED: Pointing to Go edit-seats
      await fetch(`${BACKEND_URL}/api/floor-plan/edit-seats`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId: editingTable.id, capacity: editingTable.capacity, occupiedSeats: editingTable.occupiedSeats })
      });
      await fetchFloorPlan(hotelId!);
      setEditingTable(null);
      toast.success("Seating updated!");
    } catch (error) {
      toast.error("Failed to update seats");
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- CLEAN LOADING SPINNER ---
  if (isLoading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
      <div className="w-12 h-12 border-4 border-slate-200 border-t-emerald-500 rounded-full animate-spin mb-4"></div>
      <p className="text-slate-500 font-bold uppercase tracking-widest text-xs animate-pulse">Loading Floor Plan...</p>
    </div>
  );

  const totalTables = floorPlan.length;
  const occupiedTables = floorPlan.filter(t => t.status !== "AVAILABLE").length;
  const currentRevenue = floorPlan.reduce((sum, t) => sum + (t.currentOrder?.totalAmount || 0), 0);
  const totalChairs = floorPlan.reduce((sum, t) => sum + (t.capacity || 4), 0);
  const filledChairs = floorPlan.reduce((sum, t) => sum + (t.occupiedSeats || 0), 0);
  const emptyChairs = totalChairs - filledChairs;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-24 relative">
      
      {/* --- SLEEK TOP NAVIGATION BAR --- */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-xl border-b border-slate-200 shadow-sm">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push("/dashboard")} className="w-8 h-8 bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-600 rounded-lg flex items-center justify-center transition-colors font-black shadow-sm">
              &larr;
            </button>
            <h1 className="font-black text-lg tracking-tight text-slate-900">Active Dining</h1>
            <span className="hidden sm:flex items-center gap-1.5 bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest border border-emerald-200 ml-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live Sync
            </span>
          </div>

          {/* FULLSCREEN TOGGLE BUTTON */}
          <button 
            onClick={toggleFullscreen} 
            className="flex items-center gap-1.5 bg-white border border-slate-200 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 hover:border-emerald-200 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-colors shadow-sm active:scale-95"
          >
            {isFullscreen ? (
              <><span>↙️</span> Exit Kiosk</>
            ) : (
              <><span>⛶</span> Fullscreen</>
            )}
          </button>
        </div>
      </header>

      {/* --- MAIN CONTENT --- */}
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 mt-6 relative z-10">
        
        {/* COMPACT STATS ROW */}
        <div className="flex flex-wrap gap-3 mb-6">
          <div className="bg-white px-5 py-3.5 rounded-xl border border-slate-200 shadow-sm flex-1 min-w-[140px]">
            <p className="text-[9px] text-slate-500 font-black uppercase tracking-widest mb-0.5">Chair Occupancy</p>
            <div className="flex items-end gap-2">
              <p className="text-2xl font-black text-slate-900 leading-none">{filledChairs} <span className="text-sm text-slate-400">/ {totalChairs}</span></p>
              <div className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-100">{emptyChairs} Empty</div>
            </div>
          </div>
          
          <div className="bg-white px-5 py-3.5 rounded-xl border border-slate-200 shadow-sm flex-1 min-w-[140px]">
            <p className="text-[9px] text-slate-500 font-black uppercase tracking-widest mb-0.5">Tables Full</p>
            <p className="text-2xl font-black text-slate-900 leading-none">{occupiedTables} <span className="text-sm text-slate-400">/ {totalTables}</span></p>
          </div>
          
          <div className="bg-gradient-to-r from-emerald-600 to-teal-500 px-5 py-3.5 rounded-xl shadow-md flex-1 min-w-[180px] relative overflow-hidden">
            <p className="text-[9px] text-emerald-100 font-black uppercase tracking-widest mb-0.5 relative z-10">Live Bills / Today</p>
            <p className="text-2xl font-black text-white leading-none relative z-10">₹{currentRevenue} <span className="text-sm font-bold text-emerald-200">/ ₹{todaysRevenue}</span></p>
          </div>
        </div>

        {/* --- THE HIGH-DENSITY GRID --- */}
        {floorPlan.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-5xl mb-3 block opacity-50">🪑</span>
            <h2 className="text-xl font-black text-slate-800 mb-1">No tables mapped yet.</h2>
            <p className="text-slate-500 text-sm mb-4">Create tables in the manager to see your floor plan.</p>
            <button onClick={() => router.push("/tables")} className="bg-emerald-600 text-white px-5 py-2.5 rounded-lg font-bold shadow-md hover:bg-emerald-700 transition-colors text-sm">Setup Tables ➔</button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-4">
            {floorPlan.map((table) => {
              const isAvailable = table.status === "AVAILABLE";
              const isPreparing = table.status === "PREPARING";
              const isReady = table.status === "READY";
              const isServed = table.status === "SERVED";

              const orderSummary = table.currentOrder?.items 
                ? table.currentOrder.items.map((i:any) => `${i.quantity}x ${i.menuItem.name}`).join(", ") 
                : "";

              return (
                <div key={table.id} className={`relative flex flex-col justify-between rounded-2xl p-4 transition-all duration-300 hover:-translate-y-0.5 min-h-[160px] ${
                  isAvailable ? "bg-white border border-slate-200 shadow-sm hover:shadow-md" : 
                  isPreparing ? "bg-amber-50 border border-amber-200 shadow-md" : 
                  isReady ? "bg-emerald-50 border-2 border-emerald-400 shadow-lg scale-[1.02]" : 
                  "bg-blue-50 border border-blue-200 shadow-md"
                }`}>
                  
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <h2 className="text-3xl font-black text-slate-900 leading-none tracking-tighter">{table.number}</h2>
                    </div>
                    
                    <button 
                      onClick={() => setEditingTable(table)} 
                      className={`flex items-center gap-1 text-[10px] font-black px-2 py-1 rounded transition-colors shadow-sm border ${
                        isAvailable ? 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200' : 
                        'bg-white/90 text-slate-800 border-white/50 hover:bg-white'
                      }`} 
                      title="Edit Seats"
                    >
                      🪑 {table.occupiedSeats}/{table.capacity}
                    </button>
                  </div>

                  <div className="flex-1 flex flex-col justify-center mb-3">
                    {isAvailable ? (
                      <div className="flex items-center justify-center h-full opacity-40">
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Available</p>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5">
                          {isPreparing && <span className="bg-amber-200 text-amber-800 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider animate-pulse border border-amber-300">Cooking</span>}
                          {isReady && <span className="bg-emerald-500 text-white px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider animate-bounce shadow-sm">Ready</span>}
                          {isServed && <span className="bg-blue-200 text-blue-800 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border border-blue-300">Eating</span>}
                        </div>
                        
                        <p className="text-[11px] font-semibold text-slate-700 line-clamp-2 leading-tight bg-white/60 p-1.5 rounded border border-white/40">
                          {orderSummary}
                        </p>
                        
                        <div className="flex items-baseline gap-1 mt-0.5">
                          <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Bill:</span>
                          <span className="text-base font-black text-slate-900 leading-none">₹{table.currentOrder?.totalAmount}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {!isAvailable && (
                    <div className="mt-auto">
                      {isPreparing && (
                        <button onClick={() => updateOrderStatus(table.currentOrder.id, "SERVED", table.id)} className="w-full bg-white text-amber-700 border border-amber-200 hover:bg-amber-50 py-2 rounded-lg font-bold shadow-sm transition-colors text-[10px] uppercase tracking-wider">
                          Force Serve ⏩
                        </button>
                      )}
                      {isReady && (
                        <button onClick={() => updateOrderStatus(table.currentOrder.id, "SERVED", table.id)} className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-2 rounded-lg font-black shadow-sm transition-transform active:scale-95 text-[10px] uppercase tracking-wider">
                          Deliver ✓
                        </button>
                      )}
                      {isServed && (
                        <button onClick={() => updateOrderStatus(table.currentOrder.id, "COMPLETED", table.id)} className="w-full bg-slate-900 hover:bg-black text-white py-2 rounded-lg font-black shadow-sm transition-transform active:scale-95 text-[10px] uppercase tracking-wider flex justify-center items-center gap-1">
                          Pay & Clear 💳
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      
      {/* --- REIMAGINED SEAT EDITOR MODAL --- */}
      {editingTable && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-sm overflow-hidden animate-slide-up border border-slate-100">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div>
                <h2 className="font-black text-2xl text-slate-900 tracking-tight">Table {editingTable.number}</h2>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-0.5">Manage Seating</p>
              </div>
              <button onClick={() => setEditingTable(null)} className="w-8 h-8 flex items-center justify-center bg-white border border-slate-200 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-800 font-black transition-colors shadow-sm">&times;</button>
            </div>
            
            <form onSubmit={handleSaveSeats} className="p-6 space-y-6">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 text-center">Total Chairs at Table</label>
                <div className="flex items-center justify-center gap-4 bg-slate-50 p-2 rounded-2xl border border-slate-100">
                  <button type="button" onClick={() => setEditingTable({...editingTable, capacity: Math.max(1, editingTable.capacity - 1)})} className="w-12 h-12 rounded-xl bg-white shadow-sm text-slate-600 font-black text-2xl active:scale-90 transition-transform flex items-center justify-center border border-slate-200">-</button>
                  <div className="w-16 text-center text-3xl font-black text-slate-800">{editingTable.capacity || 4}</div>
                  <button type="button" onClick={() => setEditingTable({...editingTable, capacity: editingTable.capacity + 1})} className="w-12 h-12 rounded-xl bg-white shadow-sm text-slate-600 font-black text-2xl active:scale-90 transition-transform flex items-center justify-center border border-slate-200">+</button>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2 px-1">
                  <label className="block text-[10px] font-black text-emerald-600 uppercase tracking-widest">People Sitting</label>
                  <button 
                    type="button" 
                    onClick={() => setEditingTable({...editingTable, occupiedSeats: editingTable.capacity})}
                    className="text-[10px] font-black text-white bg-emerald-500 px-3 py-1.5 rounded-full hover:bg-emerald-600 transition-colors active:scale-95 shadow-sm shadow-emerald-500/30 flex items-center gap-1"
                  >
                    Fill All ⚡
                  </button>
                </div>
                <div className="flex items-center justify-center gap-4 bg-emerald-50/50 p-2 rounded-2xl border border-emerald-100">
                  <button type="button" onClick={() => setEditingTable({...editingTable, occupiedSeats: Math.max(0, editingTable.occupiedSeats - 1)})} className="w-12 h-12 rounded-xl bg-white shadow-sm text-emerald-600 font-black text-2xl active:scale-90 transition-transform flex items-center justify-center border border-emerald-200">-</button>
                  <div className="w-16 text-center text-3xl font-black text-emerald-700">{editingTable.occupiedSeats || 0}</div>
                  <button type="button" onClick={() => setEditingTable({...editingTable, occupiedSeats: Math.min(editingTable.capacity, editingTable.occupiedSeats + 1)})} className="w-12 h-12 rounded-xl bg-white shadow-sm text-emerald-600 font-black text-2xl active:scale-90 transition-transform flex items-center justify-center border border-emerald-200">+</button>
                </div>
              </div>

              <button type="submit" disabled={isSubmitting} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-xl text-sm font-black transition-transform active:scale-95 shadow-lg shadow-emerald-500/30 disabled:opacity-50 uppercase tracking-widest mt-2">
                {isSubmitting ? "Saving..." : "Confirm Seating ✓"}
              </button>
            </form>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{__html: `
        .animate-slide-up { animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
      `}} />
    </div>
  );
}