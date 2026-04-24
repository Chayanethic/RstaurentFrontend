"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

// 🚨 ADDED: Your Golang Backend URL
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function LiveOrdersDashboard() {
  const router = useRouter();
  const [hotelId, setHotelId] = useState<string | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Audio Alert State
  const [audioEnabled, setAudioEnabled] = useState(false);
  const audioEnabledRef = useRef(audioEnabled);

  // Keep the ref synced with the state so the WebSocket can access the latest value
  useEffect(() => {
    audioEnabledRef.current = audioEnabled;
  }, [audioEnabled]);

  // Safe Audio Player Function
  const playBell = () => {
    try {
      // Pointing directly to the public folder file
      const bell = new Audio("/bell.mp3"); 
      bell.play().catch(e => console.warn("Audio play blocked by browser:", e));
    } catch (error) {
      console.warn("Audio not supported:", error);
    }
  };

  // 1. Initial Setup & Fetch
  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.push("/login");

      // 🚨 UPDATED: Pointing to Go setup-hotel
      const res = await fetch(`${BACKEND_URL}/api/setup-hotel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: session.user.email }),
      });
      const data = await res.json();
      
      if (data.hotelId) {
        setHotelId(data.hotelId);
        await fetchLiveOrders(data.hotelId);
      }
      setIsLoading(false);
    };
    init();
  }, [router]);

  const fetchLiveOrders = async (id: string) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/orders?hotelId=${id}`);
      if (res.ok) {
        const data = await res.json();
        // 🚨 FIX: If data is null/undefined, default to an empty array []
        setOrders(Array.isArray(data) ? data : []); 
      }
    } catch (err) {
      console.error("Failed to fetch", err);
      setOrders([]); // Fallback to empty array on network error
    }
  };

  // 2. THE WEBSOCKET LISTENER (Zero-Lag + Audio Bell)
  // Note: This still uses Supabase Realtime to listen to Postgres directly. Perfect architecture!
  useEffect(() => {
    if (!hotelId) return;

    const orderChannel = supabase
      .channel('live-restaurant-orders')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'Order', filter: `hotelId=eq.${hotelId}` },
        (payload) => {
          console.log("WebSocket Ping! New database change detected", payload);
          
          // RING THE BELL ONLY ON NEW ORDERS (INSERT)
          if (payload.eventType === 'INSERT' && audioEnabledRef.current) {
            playBell();
          }
          
          fetchLiveOrders(hotelId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(orderChannel);
    };
  }, [hotelId]);

  // 3. Update Order Status (Chef's Button)
  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      // 🚨 UPDATED: Sending status update to Go
      await fetch(`${BACKEND_URL}/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      fetchLiveOrders(hotelId!); 
    } catch (error) {
      console.error("Failed to update order", error);
      alert("Error updating order status.");
    }
  };

  // Audio Toggle Handler
  const handleAudioToggle = () => {
    const newState = !audioEnabled;
    setAudioEnabled(newState);
    
    // Play a test sound when turning it on so the chef knows it works
    if (newState) {
      playBell();
    }
  };

  if (isLoading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-500 font-medium">
      <div className="w-10 h-10 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
      Connecting to Live Kitchen...
    </div>
  );

  return (
    <div className="bg-slate-50 min-h-screen font-sans pb-20">
      
      {/* --- KITCHEN COMMAND BAR (Sticky) --- */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-[1600px] mx-auto px-6 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => router.push("/dashboard")} className="text-slate-500 hover:text-blue-600 text-sm font-bold transition-colors">
              &larr; Dashboard
            </button>
            <div className="h-6 w-[2px] bg-slate-200"></div>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Kitchen Display</h1>
          </div>
          
          <div className="flex items-center gap-6">
            {/* Audio Toggle */}
            <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 px-4 py-2 rounded-lg">
              <span className="text-xl">{audioEnabled ? "🔊" : "🔇"}</span>
              <div>
                <p className="text-xs font-bold text-slate-800 uppercase tracking-widest">Order Bell</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer ml-2">
                <input type="checkbox" className="sr-only peer" checked={audioEnabled} onChange={handleAudioToggle} />
                <div className="w-10 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {/* Sync Indicator */}
            <div className="bg-emerald-50 px-4 py-2 rounded-lg border border-emerald-100 flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.6)]"></span>
              <p className="text-emerald-700 font-bold text-xs uppercase tracking-widest">Live Sync</p>
            </div>
          </div>
        </div>
      </div>

      {/* --- ORDERS GRID --- */}
      <div className="max-w-[1600px] mx-auto px-6 mt-8">
        {orders.length === 0 ? (
          <div className="text-center py-32 bg-white rounded-2xl shadow-sm border border-slate-200">
            <p className="text-4xl mb-4">🍽️</p>
            <h2 className="text-2xl font-black text-slate-800">The kitchen is clear.</h2>
            <p className="text-slate-500 mt-2 font-medium">Waiting for new orders to arrive...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {orders.map((order) => {
              const isPreparing = order.status === "PREPARING";
              
              return (
                <div 
                  key={order.id} 
                  className={`bg-white rounded-xl shadow-sm border flex flex-col overflow-hidden transition-all duration-300 ${
                    isPreparing ? 'border-l-8 border-blue-500 border-y-slate-200 border-r-slate-200' : 'border-l-8 border-emerald-500 border-y-slate-200 border-r-slate-200 opacity-80'
                  }`}
                >
                  {/* TICKET HEADER */}
                  <div className="bg-slate-50 px-5 py-4 flex justify-between items-center border-b border-slate-200">
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Order #{order.id.slice(-4).toUpperCase()}</p>
                      <h2 className="text-2xl font-black text-slate-900">Table {order.tableNumber}</h2>
                    </div>
                    <span className={`px-3 py-1 rounded text-[10px] font-black uppercase tracking-widest shadow-sm border ${
                      isPreparing ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}>
                      {order.status}
                    </span>
                  </div>
                  
                  {/* TICKET ITEMS */}
                  <div className="p-5 flex-1 flex flex-col bg-white">
                    <ul className="space-y-3 flex-1 mb-4">
                      {order.items?.map((orderItem: any) => (
                        <li key={orderItem.id} className="flex justify-start items-start border-b border-slate-100 pb-2 last:border-0">
                          <span className="text-xl font-black text-blue-600 mr-3 w-6">{orderItem.quantity}</span>
                          <span className="text-lg font-bold text-slate-800 leading-snug">
                            {orderItem.menuItem.name}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="pt-4 border-t border-slate-100 flex justify-between items-end">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Total Bill</span>
                      <span className="text-xl font-black text-slate-900">₹{order.totalAmount}</span>
                    </div>
                  </div>

                  {/* TICKET ACTION BUTTON */}
                  <div className="p-4 bg-slate-50 border-t border-slate-200">
                    {isPreparing ? (
                      <button 
                        type="button" 
                        onClick={() => updateOrderStatus(order.id, "READY")}
                        className="w-full bg-blue-600 text-white py-3.5 rounded-lg text-sm font-bold hover:bg-blue-700 transition-transform active:scale-95 shadow-sm"
                      >
                        Mark Food Ready ✓
                      </button>
                    ) : (
                      <div className="w-full bg-emerald-50 text-emerald-700 py-3.5 rounded-lg text-sm font-bold text-center border border-emerald-200">
                        Waiting for Waiter Pickup
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}