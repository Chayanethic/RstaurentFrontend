"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function LiveOrdersDashboard() {
  const router = useRouter();
  const [hotelId, setHotelId] = useState<string | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Tracks exactly which order is currently talking to the server
  const [processingOrders, setProcessingOrders] = useState<Record<string, boolean>>({});
  
  const [audioEnabled, setAudioEnabled] = useState(false);
  const audioEnabledRef = useRef(audioEnabled);

  useEffect(() => {
    audioEnabledRef.current = audioEnabled;
  }, [audioEnabled]);

  const playBell = () => {
    try {
      const bell = new Audio("/bell.mp3"); 
      bell.play().catch(e => console.warn("Audio play blocked by browser:", e));
    } catch (error) {
      console.warn("Audio not supported:", error);
    }
  };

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
        await fetchLiveOrders(data.hotelId);
      }
      setIsLoading(false);
    };
    init();
  }, [router]);

  const fetchLiveOrders = async (id: string) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/orders?hotelId=${id}&_t=${Date.now()}_${Math.random()}`, {
        cache: 'no-store' 
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(Array.isArray(data) ? data : []); 
      }
    } catch (err) {
      console.error("Failed to fetch", err);
      setOrders([]); 
    }
  };

  useEffect(() => {
    if (!hotelId) return;

    const handleRealtimePing = (payload: any) => {
      if (payload.table === 'Order' || payload.table === 'orders') {
        // 🚨 PREVENT SPAM RINGS: Only play the bell if a NEW order arrives and it is NOT unconfirmed.
        // Waiter approval will trigger an UPDATE event, not an INSERT event.
        if (payload.eventType === 'INSERT' && audioEnabledRef.current) {
           if (payload.new && payload.new.status !== 'UNCONFIRMED') {
              playBell();
           }
        }
        // If it's an UPDATE (e.g. Waiter approved it), play the bell!
        if (payload.eventType === 'UPDATE' && audioEnabledRef.current) {
           if (payload.new && payload.new.status === 'PREPARING' && payload.old && payload.old.status === 'UNCONFIRMED') {
              playBell();
           }
        }
        fetchLiveOrders(hotelId);
      }
    };

    const orderChannel = supabase
      .channel(`kitchen-sync-${hotelId}`)
      .on('postgres_changes', { event: '*', schema: 'public' }, handleRealtimePing)
      .subscribe((status: any) => { 
        if (status === 'SUBSCRIBED') console.log("✅ Kitchen Live Sync Connected!");
      });

    return () => {
      supabase.removeChannel(orderChannel);
    };
  }, [hotelId]);

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    setProcessingOrders(prev => ({ ...prev, [orderId]: true }));
    try {
      await fetch(`${BACKEND_URL}/api/orders/${orderId}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      await fetchLiveOrders(hotelId!); 
    } catch (error) {
      alert("Error updating order status.");
    } finally {
      setProcessingOrders(prev => ({ ...prev, [orderId]: false }));
    }
  };

  const handleAudioToggle = () => {
    const newState = !audioEnabled;
    setAudioEnabled(newState);
    if (newState) playBell();
  };

  if (isLoading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-500 font-medium">
      <div className="w-10 h-10 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
      Connecting to Live Kitchen...
    </div>
  );

  // 🚨 THE ANTI-SCAM FIX: Completely hide UNCONFIRMED orders from the chef!
  const visibleOrders = orders.filter((o: any) => 
    o.status !== "SERVED" && 
    o.status !== "COMPLETED" && 
    o.status !== "UNCONFIRMED" 
  );

  const LoadingSpinner = () => (
    <svg className="animate-spin h-4 w-4 text-current inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  );

  return (
    <div className="bg-slate-50 min-h-screen font-sans pb-20">
      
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

            <div className="bg-emerald-50 px-4 py-2 rounded-lg border border-emerald-100 flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.6)]"></span>
              <p className="text-emerald-700 font-bold text-xs uppercase tracking-widest">Live Sync</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-[1600px] mx-auto px-6 mt-8">
        {visibleOrders.length === 0 ? (
          <div className="text-center py-32 bg-white rounded-2xl shadow-sm border border-slate-200">
            <p className="text-4xl mb-4">🍽️</p>
            <h2 className="text-2xl font-black text-slate-800">The kitchen is clear.</h2>
            <p className="text-slate-500 mt-2 font-medium">Waiting for new orders to arrive...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {visibleOrders.map((order: any) => { 
              const isPreparing = order.status === "PREPARING";
              const isReady = order.status === "READY";
              const isProcessing = processingOrders[order.id];
              
              return (
                <div 
                  key={order.id} 
                  className={`bg-white rounded-xl shadow-sm border flex flex-col overflow-hidden transition-all duration-300 ease-out origin-top ${
                    isPreparing ? 'border-l-8 border-blue-500 border-y-slate-200 border-r-slate-200' : 'border-l-8 border-emerald-500 border-y-slate-200 border-r-slate-200 opacity-90'
                  } ${isProcessing ? 'opacity-50 scale-[0.97] shadow-none pointer-events-none grayscale-[30%]' : ''}`}
                >
                  <div className="bg-slate-50 px-5 py-4 flex justify-between items-center border-b border-slate-200">
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Order #{order.id.slice(-4).toUpperCase()}</p>
                      <h2 className="text-2xl font-black text-slate-900">Table {order.tableNumber || "Kiosk"}</h2>
                    </div>
                    <span className={`px-3 py-1 rounded text-[10px] font-black uppercase tracking-widest shadow-sm border ${
                      isPreparing ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200 animate-pulse'
                    }`}>
                      {order.status}
                    </span>
                  </div>
                  
                  <div className="p-5 flex-1 flex flex-col bg-white">
                    <ul className="space-y-4 flex-1 mb-4">
                      {order.items?.map((orderItem: any) => {
                        // 🚨 COMBO PARSING LOGIC
                        let subItems: string[] = [];
                        const promoLabel = orderItem.menuItem?.promotionLabel || "";
                        const promoText = orderItem.menuItem?.promotionText || "";
                        
                        if (promoLabel === "Combo Deal" && promoText.toLowerCase().includes("includes")) {
                           const rawList = promoText.replace(/includes:\s*/i, '');
                           subItems = rawList.split('+').map((s: string) => s.trim()).filter(Boolean);
                        }

                        return (
                          <li key={orderItem.id} className="flex justify-start items-start border-b border-slate-100 pb-4 last:border-0 last:pb-0">
                            <span className="text-2xl font-black text-blue-600 mr-3 w-6">{orderItem.quantity}</span>
                            <div className="flex flex-col w-full">
                              <span className="text-lg font-bold text-slate-800 leading-snug">
                                {orderItem.menuItem.name}
                              </span>
                              
                              {/* Show checklist if it's a combo */}
                              {subItems.length > 0 ? (
                                <div className="mt-2 bg-indigo-50/50 border border-indigo-100 rounded-lg p-3 w-full">
                                  <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-1.5">Prepare Sub-Items:</p>
                                  <ul className="flex flex-col gap-1.5">
                                    {subItems.map((sub, idx) => (
                                      <li key={idx} className="text-sm font-black text-indigo-900 flex items-center gap-2">
                                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0 shadow-sm"></span> {sub}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              ) : (
                                // Show normal promo text if it exists and isn't a combo
                                promoText && promoLabel !== "Combo Deal" && (
                                  <span className="text-[10px] font-black text-slate-400 leading-tight mt-1 inline-block w-max">
                                    {promoText}
                                  </span>
                                )
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>

                    <div className="pt-4 border-t border-slate-100 flex justify-between items-end">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Total Bill</span>
                      <span className="text-xl font-black text-slate-900">₹{order.totalAmount}</span>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 border-t border-slate-200">
                    {isPreparing && (
                      <button 
                        type="button" 
                        onClick={() => updateOrderStatus(order.id, "READY")}
                        className={`w-full bg-blue-600 text-white py-3.5 rounded-lg text-sm font-bold hover:bg-blue-700 transition-all shadow-sm flex justify-center items-center gap-2 ${isProcessing ? 'cursor-wait opacity-80' : 'active:scale-95'}`}
                      >
                        {isProcessing ? <><LoadingSpinner/> Syncing...</> : "Mark Food Ready ✓"}
                      </button>
                    )}
                    {isReady && (
                      <div className="flex gap-2">
                        <div className="flex-1 bg-emerald-50 text-emerald-700 py-3 rounded-lg text-[10px] font-bold text-center border border-emerald-200 flex items-center justify-center uppercase tracking-widest">
                          Waiting for Waiter
                        </div>
                        <button 
                          onClick={() => updateOrderStatus(order.id, "SERVED")}
                          className={`bg-slate-900 hover:bg-black text-white px-5 rounded-lg font-black shadow-sm transition-all text-[10px] uppercase tracking-widest flex justify-center items-center gap-1 ${isProcessing ? 'cursor-wait opacity-80' : 'active:scale-95'}`}
                        >
                          {isProcessing ? <><LoadingSpinner/> Syncing...</> : "Sent 📤"}
                        </button>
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