"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function SmartFloorPlan() {
  const router = useRouter();
  const [hotelId, setHotelId] = useState<string | null>(null);
  
  const [floorPlan, setFloorPlan] = useState<any[]>([]);
  const [activeOrders, setActiveOrders] = useState<any[]>([]); 
  const [todaysRevenue, setTodaysRevenue] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);

  // 🚨 PREMIUM UI STATE: Tracks exactly which order is currently talking to the server
  const [processingOrders, setProcessingOrders] = useState<Record<string, boolean>>({});

  const [editingTable, setEditingTable] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.push("/login");

      const res = await fetch(`${BACKEND_URL}/api/setup-hotel`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: session.user.email }),
      });
      const data = await res.json();
      
      if (data.hotelId) {
        setHotelId(data.hotelId);
        await fetchFloorPlanAndOrders(data.hotelId);
      }
      setIsLoading(false);
    };
    init();
  }, [router]);

  const fetchFloorPlanAndOrders = async (id: string) => {
    try {
      const [fpRes, ordRes] = await Promise.all([
        fetch(`${BACKEND_URL}/api/floor-plan?hotelId=${id}&_t=${Date.now()}_${Math.random()}`, { cache: 'no-store' }),
        fetch(`${BACKEND_URL}/api/orders?hotelId=${id}&_t=${Date.now()}_${Math.random()}`, { cache: 'no-store' })
      ]);
      if (fpRes.ok) setFloorPlan(await fpRes.json());
      if (ordRes.ok) {
        const data = await ordRes.json();
        setActiveOrders(Array.isArray(data) ? data : []);
      }
    } catch (error) {}
  };

  useEffect(() => {
    if (hotelId) {
      fetch(`${BACKEND_URL}/api/revenue?hotelId=${hotelId}&_t=${Date.now()}_${Math.random()}`, { cache: 'no-store' })
        .then(res => res.json())
        .then((data: any) => { // Added TypeScript typing here
           setTodaysRevenue(data.stats?.todayRevenue || 0);
        })
        .catch(() => {});
    }
  }, [hotelId, activeOrders]);

  useEffect(() => {
    if (!hotelId) return;

    // 🚨 TS FIX: Added ': any' to payload to fix the build error
    const handleRealtimePing = (payload: any) => {
      if (payload.table === 'Order' || payload.table === 'orders') {
        console.log("🔔 Floor Plan Ping! Table changed, fetching fresh data...");
        fetchFloorPlanAndOrders(hotelId);
      }
    };

    const channel = supabase
      .channel(`smart-floor-plan-${hotelId}`)
      .on('postgres_changes', { event: '*', schema: 'public' }, handleRealtimePing)
      .subscribe((status: any) => { // Added TypeScript typing here
         if (status === 'SUBSCRIBED') console.log("✅ Floor Plan is Live & Listening!");
      });
      
    return () => { supabase.removeChannel(channel); };
  }, [hotelId]);

  useEffect(() => {
    const handleFullscreenChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      if (document.exitFullscreen) document.exitFullscreen();
    }
  };

  // 🚨 ADVANCED UI SYNC LOGIC
  const updateOrderStatus = async (orderId: string, newStatus: string, tableUuid: string, tableNumber: number) => {
    // 1. Instantly trigger the micro-animation on the card
    setProcessingOrders(prev => ({ ...prev, [orderId]: true }));
    
    try {
      await fetch(`${BACKEND_URL}/api/orders/${orderId}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      
      if (newStatus === "COMPLETED") {
        const remainingOrders = activeOrders.filter((o: any) => String(o.tableNumber) === String(tableNumber) && o.id !== orderId);
        if (remainingOrders.length === 0) {
          await fetch(`${BACKEND_URL}/api/floor-plan/edit-seats`, {
            method: "PATCH", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ tableId: tableUuid, capacity: floorPlan.find((t: any)=>t.id === tableUuid).capacity, occupiedSeats: 0 })
          });
        }
      }
      // 2. Fetch fresh data to confirm success
      await fetchFloorPlanAndOrders(hotelId!);
    } catch (error) { 
      toast.error("Network sync failed. Please try again."); 
    } finally {
      // 3. Remove the animation state
      setProcessingOrders(prev => ({ ...prev, [orderId]: false }));
    }
  };

  const handleSaveSeats = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingTable.occupiedSeats > editingTable.capacity) {
      return toast.error("Occupied seats cannot be greater than the table capacity!");
    }
    setIsSubmitting(true);
    try {
      await fetch(`${BACKEND_URL}/api/floor-plan/edit-seats`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId: editingTable.id, capacity: editingTable.capacity, occupiedSeats: editingTable.occupiedSeats })
      });
      await fetchFloorPlanAndOrders(hotelId!);
      setEditingTable(null);
      toast.success("Seating updated!");
    } catch (error) {
      toast.error("Failed to update seats");
    } finally { setIsSubmitting(false); }
  };

  if (isLoading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
      <div className="w-12 h-12 border-4 border-slate-200 border-t-emerald-500 rounded-full animate-spin mb-4"></div>
      <p className="text-slate-500 font-bold uppercase tracking-widest text-xs animate-pulse">Loading Floor Plan...</p>
    </div>
  );

  const totalTables = floorPlan.length;
  const occupiedTables = floorPlan.filter((t: any) => activeOrders.some((o: any) => String(o.tableNumber) === String(t.number)) || t.occupiedSeats > 0).length;
  const currentRevenue = activeOrders.reduce((sum: number, o: any) => sum + (o.totalAmount || 0), 0);
  const totalChairs = floorPlan.reduce((sum: number, t: any) => sum + (t.capacity || 4), 0);
  const filledChairs = floorPlan.reduce((sum: number, t: any) => sum + (t.occupiedSeats || 0), 0);
  const emptyChairs = totalChairs - filledChairs;

  // Reusable Smooth SVG Spinner for Buttons
  const LoadingSpinner = () => (
    <svg className="animate-spin h-3 w-3 text-current inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-24 relative">
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-xl border-b border-slate-200 shadow-sm">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push("/dashboard")} className="w-8 h-8 bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-600 rounded-lg flex items-center justify-center transition-colors font-black shadow-sm">&larr;</button>
            <h1 className="font-black text-lg tracking-tight text-slate-900">Active Dining</h1>
            <span className="hidden sm:flex items-center gap-1.5 bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest border border-emerald-200 ml-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Live Sync
            </span>
          </div>

          <button onClick={toggleFullscreen} className="flex items-center gap-1.5 bg-white border border-slate-200 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 hover:border-emerald-200 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-colors shadow-sm active:scale-95">
            {isFullscreen ? <><span>↙️</span> Exit Kiosk</> : <><span>⛶</span> Fullscreen</>}
          </button>
        </div>
      </header>

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 mt-6 relative z-10">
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

        {floorPlan.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-5xl mb-3 block opacity-50">🪑</span>
            <h2 className="text-xl font-black text-slate-800 mb-1">No tables mapped yet.</h2>
            <p className="text-slate-500 text-sm mb-4">Create tables in the manager to see your floor plan.</p>
            <button onClick={() => router.push("/tables")} className="bg-emerald-600 text-white px-5 py-2.5 rounded-lg font-bold shadow-md hover:bg-emerald-700 transition-colors text-sm">Setup Tables ➔</button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-4">
            {floorPlan.map((table: any) => { // Added TypeScript typing here
              
              const tableOrders = activeOrders.filter((o: any) => String(o.tableNumber) === String(table.number));
              const isAvailable = tableOrders.length === 0;
              const isPreparing = tableOrders.some((o: any) => o.status === "PREPARING");
              const isReady = tableOrders.some((o: any) => o.status === "READY");

              const totalTableBill = tableOrders.reduce((sum: number, o: any) => sum + (o.totalAmount || 0), 0);

              const bgClass = isAvailable ? "bg-white border-slate-200 shadow-sm hover:shadow-md" : 
                              isPreparing ? "bg-amber-50 border-amber-300 shadow-md" : 
                              isReady ? "bg-emerald-50 border-2 border-emerald-400 shadow-lg scale-[1.02]" : 
                              "bg-blue-50 border-blue-300 shadow-md";

              return (
                <div key={table.id} className={`relative flex flex-col rounded-2xl p-3 transition-all duration-300 hover:-translate-y-0.5 min-h-[180px] border ${bgClass}`}>
                  
                  <div className="flex justify-between items-start mb-1">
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

                  {isAvailable ? (
                     <div className="flex-1 flex items-center justify-center opacity-40">
                       <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Available</p>
                     </div>
                  ) : (
                     <div className="flex-1 flex flex-col gap-2 overflow-y-auto custom-scrollbar my-2 max-h-[140px] pr-1">
                        {tableOrders.map((order: any) => { // Added TypeScript typing here
                          const isOrdPreparing = order.status === "PREPARING";
                          const isOrdReady = order.status === "READY";
                          const isOrdServed = order.status === "SERVED";
                          const isOnlinePaid = order.paymentStatus === "COMPLETED" || order.paymentMethod === "UPI" || order.paymentMethod === "CARD";
                          
                          // 🚨 PREMUIM ANIMATION: Check if THIS specific order is syncing
                          const isProcessing = processingOrders[order.id];

                          return (
                            <div 
                              key={order.id} 
                              // Smooth transform effect when processing
                              className={`p-2.5 rounded-lg border flex flex-col gap-1.5 shadow-sm transition-all duration-300 ease-out origin-top ${
                                isOnlinePaid ? 'bg-emerald-50/80 border-emerald-200' : 'bg-white/80 border-white'
                              } ${isProcessing ? 'opacity-50 scale-[0.97] shadow-none pointer-events-none grayscale-[30%]' : ''}`}
                            >
                              <div className="flex justify-between items-center mb-0.5">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[9px] font-black uppercase text-slate-500 tracking-widest">Order #{order.id.slice(-4)}</span>
                                  {isOnlinePaid ? (
                                    <span className="text-[8px] bg-emerald-500 text-white px-2 py-0.5 rounded font-black uppercase tracking-widest shadow-sm flex items-center gap-0.5">
                                      ✓ Paid Online
                                    </span>
                                  ) : (
                                    <span className="text-[8px] bg-amber-500 text-white px-2 py-0.5 rounded font-black uppercase tracking-widest shadow-sm">
                                      Cash on Delivery
                                    </span>
                                  )}
                                </div>
                                <span className={`text-[8px] px-1.5 py-0.5 rounded font-black uppercase tracking-widest ${
                                  isOrdPreparing ? 'bg-amber-100 text-amber-700' : 
                                  isOrdReady ? 'bg-emerald-100 text-emerald-700 animate-pulse' : 
                                  'bg-blue-100 text-blue-700'
                                }`}>
                                  {order.status}
                                </span>
                              </div>
                              
                              <div className="text-[10px] font-semibold text-slate-700 leading-tight flex flex-col gap-1">
                                 {order.items?.map((i: any) => (
                                    <div key={i.id} className="leading-snug">
                                      <span className="font-black text-slate-900">{i.quantity}x</span> {i.menuItem.name}
                                      {i.menuItem.promotionLabel === 'Combo Deal' && i.menuItem.promotionText && (
                                        <div className="text-[8px] text-purple-600 font-bold ml-3 leading-none mt-0.5 border-l border-purple-200 pl-1 uppercase tracking-wider">{i.menuItem.promotionText}</div>
                                      )}
                                    </div>
                                 ))}
                              </div>

                              <div className="flex gap-1.5 mt-1.5">
                                 {isOrdPreparing && (
                                   <button 
                                     onClick={() => updateOrderStatus(order.id, "SERVED", table.id, table.number)} 
                                     className={`flex-1 bg-amber-100 hover:bg-amber-200 text-amber-800 text-[9px] py-1.5 rounded font-black uppercase tracking-widest transition-all border border-amber-200 shadow-sm flex justify-center items-center gap-1 ${isProcessing ? 'cursor-wait opacity-80' : 'active:scale-95'}`}
                                   >
                                     {isProcessing ? <><LoadingSpinner/> Syncing...</> : "Force Serve ⏩"}
                                   </button>
                                 )}
                                 
                                 {isOrdReady && (
                                   <button 
                                     onClick={() => updateOrderStatus(order.id, "SERVED", table.id, table.number)} 
                                     className={`flex-1 bg-emerald-500 hover:bg-emerald-600 text-white text-[9px] py-1.5 rounded font-black uppercase tracking-widest transition-all shadow-sm flex justify-center items-center gap-1 ${isProcessing ? 'cursor-wait opacity-80' : 'active:scale-95'}`}
                                   >
                                     {isProcessing ? <><LoadingSpinner/> Syncing...</> : "Deliver ✓"}
                                   </button>
                                 )}
                                 
                                 {isOrdServed && (
                                   <button 
                                     onClick={() => updateOrderStatus(order.id, "COMPLETED", table.id, table.number)} 
                                     className={`flex-1 text-white text-[9px] py-1.5 rounded font-black uppercase tracking-widest transition-all shadow-sm flex justify-center items-center gap-1 ${isOnlinePaid ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-slate-900 hover:bg-black'} ${isProcessing ? 'cursor-wait opacity-80' : 'active:scale-95'}`}
                                   >
                                     {isProcessing ? <><LoadingSpinner/> Syncing...</> : (isOnlinePaid ? "Paid Online - Clear ✓" : `Collect Cash: ₹${order.totalAmount}`)}
                                   </button>
                                 )}
                              </div>
                            </div>
                          );
                        })}
                     </div>
                  )}

                  {!isAvailable && (
                    <div className="mt-auto pt-2 border-t border-slate-200/50 flex justify-between items-end">
                      <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Total Table Bill</span>
                      <span className="text-lg font-black text-slate-900 leading-none">₹{totalTableBill}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      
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