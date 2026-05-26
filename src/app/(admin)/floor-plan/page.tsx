"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

// ─── Dedup fetches: if same event fires twice within 600ms, collapse to one ───
function useSmartFetch() {
  const pendingRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastFetchRef = useRef<number>(0);

  const trigger = useCallback((fn: () => void, delay = 0) => {
    const sinceLastFetch = Date.now() - lastFetchRef.current;
    const wait = sinceLastFetch < 600 ? Math.max(delay, 600 - sinceLastFetch) : delay;

    if (pendingRef.current) clearTimeout(pendingRef.current);
    pendingRef.current = setTimeout(() => {
      lastFetchRef.current = Date.now();
      fn();
    }, wait);
  }, []);

  return trigger;
}

export default function SmartFloorPlan() {
  const router = useRouter();
  const [hotelId, setHotelId] = useState<string | null>(null);
  const [floorPlan, setFloorPlan] = useState<any[]>([]);
  const [activeOrders, setActiveOrders] = useState<any[]>([]);
  const [todaysRevenue, setTodaysRevenue] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState<"live" | "reconnecting" | "offline">("live");
  const [darkMode, setDarkMode] = useState(false);

  const [routingRule, setRoutingRule] = useState<string>("Loading...");
  const [processingOrders, setProcessingOrders] = useState<Record<string, boolean>>({});
  const [editingTable, setEditingTable] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [cancelPrompt, setCancelPrompt] = useState<{ isOpen: boolean; orderId: string; tableId: string; tableNum: number }>({ isOpen: false, orderId: "", tableId: "", tableNum: 0 });
  const [cancelReason, setCancelReason] = useState("");
  const [audioEnabled, setAudioEnabled] = useState(false);

  const audioEnabledRef = useRef(audioEnabled);
  const hotelIdRef = useRef<string | null>(null);
  const channelRef = useRef<any>(null);
  const toastShownOrderIds = useRef<Set<string>>(new Set()); // dedup toast per order ID
  const smartFetch = useSmartFetch();

  const dm = darkMode; // shorthand for conditional classes

  useEffect(() => { audioEnabledRef.current = audioEnabled; }, [audioEnabled]);
  useEffect(() => { hotelIdRef.current = hotelId; }, [hotelId]);

  const playBell = () => {
    if (!audioEnabledRef.current) return;
    try { new Audio("/bell.mp3").play().catch(() => {}); } catch (_) {}
  };

  // ─── Fetch floor plan + active orders only ────────────────────────────────
  const fetchFloorPlanAndOrders = useCallback(async (id: string) => {
    try {
      const [fpRes, ordRes] = await Promise.all([
        fetch(`${BACKEND_URL}/api/floor-plan?hotelId=${id}`, { cache: "no-store" }),
        fetch(`${BACKEND_URL}/api/orders?hotelId=${id}`, { cache: "no-store" }),
      ]);
      if (fpRes.ok) setFloorPlan(await fpRes.json());
      if (ordRes.ok) {
        const data = await ordRes.json();
        setActiveOrders(Array.isArray(data) ? data : []);
      }
    } catch (_) {}
  }, []);

  // ─── Revenue: fetch once on load, then only when an order is COMPLETED ────
  const fetchRevenue = useCallback(async (id: string) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/revenue?hotelId=${id}`, { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setTodaysRevenue(d.stats?.todayRevenue || 0);
      }
    } catch (_) {}
  }, []);

  const fetchHotelConfig = useCallback(async (id: string) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/hotel?hotelId=${id}`, { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setRoutingRule(d.dineInApprovalRule || "AUTO_ONLINE_ONLY");
      }
    } catch (_) { setRoutingRule("UNKNOWN"); }
  }, []);

  // ─── Realtime subscription ────────────────────────────────────────────────
  const subscribeRealtime = useCallback((id: string) => {
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    const channel = supabase
      .channel(`floor-plan-${id}-${Date.now()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "Order" }, (payload: any) => {
        // Toast ONLY for new orders, deduped by order ID
        if (payload.eventType === "INSERT") {
          const orderId = payload.new?.id;
          if (orderId && !toastShownOrderIds.current.has(orderId)) {
            toastShownOrderIds.current.add(orderId);
            // Auto-clear from set after 10s so memory doesn't grow
            setTimeout(() => toastShownOrderIds.current.delete(orderId), 10_000);
            playBell();
            toast(`🔔 New Order — Table ${payload.new?.tableNumber || "?"}`, {
              style: { background: "#10b981", color: "#fff", fontWeight: "bold", padding: "14px 18px", borderRadius: "14px" },
              position: "top-center",
              duration: 4000,
            });
          }
        }
        // Fetch on any Order change (INSERT, UPDATE, DELETE)
        smartFetch(() => fetchFloorPlanAndOrders(id), 300);
      })
      .subscribe((status: string) => {
        if (status === "SUBSCRIBED") {
          setConnectionStatus("live");
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          setConnectionStatus("reconnecting");
          setTimeout(() => {
            if (hotelIdRef.current) subscribeRealtime(hotelIdRef.current);
          }, 3000);
        }
      });

    channelRef.current = channel;
  }, [fetchFloorPlanAndOrders, smartFetch]);

  // ─── Init (runs once on mount) ────────────────────────────────────────────
  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.push("/login");

      const res = await fetch(`${BACKEND_URL}/api/setup-hotel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: session.user.email }),
      });
      const data = await res.json();

      if (data.hotelId) {
        setHotelId(data.hotelId);
        // Parallel: floor plan + orders + config + revenue (all on first load only)
        await Promise.all([
          fetchFloorPlanAndOrders(data.hotelId),
          fetchHotelConfig(data.hotelId),
          fetchRevenue(data.hotelId),
        ]);
        subscribeRealtime(data.hotelId);
      }
      setIsLoading(false);
    };
    init();
    return () => { if (channelRef.current) supabase.removeChannel(channelRef.current); };
  }, []);

  // ─── Network recovery only ──────────────────────────────────────────────────
  // Realtime WebSocket handles all order events. The CHANNEL_ERROR/TIMED_OUT
  // handler in subscribeRealtime covers dropped WebSocket connections.
  // The only extra case we handle: device network went fully offline and came back.
  useEffect(() => {
    const handleOnline = () => {
      if (hotelIdRef.current) {
        setConnectionStatus("reconnecting");
        setTimeout(() => {
          if (hotelIdRef.current) {
            subscribeRealtime(hotelIdRef.current);
            fetchFloorPlanAndOrders(hotelIdRef.current);
          }
        }, 1000);
      }
    };
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [fetchFloorPlanAndOrders, subscribeRealtime]);

    // ─── Fullscreen ───────────────────────────────────────────────────────────
  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
    else document.exitFullscreen?.();
  };

  // ─── Order actions ────────────────────────────────────────────────────────
  const updateOrderStatus = async (orderId: string, newStatus: string, tableUuid: string, tableNumber: number, reason?: string) => {
    setProcessingOrders((prev) => ({ ...prev, [orderId]: true }));
    try {
      await fetch(`${BACKEND_URL}/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, ...(reason && { cancelReason: reason }) }),
      });

      if (newStatus === "COMPLETED" || newStatus === "CANCELLED") {
        const remaining = activeOrders.filter((o: any) => String(o.tableNumber) === String(tableNumber) && o.id !== orderId);
        if (remaining.length === 0) {
          await fetch(`${BACKEND_URL}/api/floor-plan/edit-seats`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ tableId: tableUuid, capacity: floorPlan.find((t: any) => t.id === tableUuid)?.capacity, occupiedSeats: 0 }),
          });
        }
        // Revenue only changes on COMPLETED — fetch it then, not on every status change
        if (newStatus === "COMPLETED" && hotelIdRef.current) {
          fetchRevenue(hotelIdRef.current);
        }
      }

      if (newStatus === "CANCELLED") toast.success("Order Rejected & Cancelled");
      if (newStatus === "PREPARING") toast.success("Order Approved — Sent to Kitchen!");

      await fetchFloorPlanAndOrders(hotelId!);
    } catch (_) {
      toast.error("Sync failed — please try again.");
    } finally {
      setProcessingOrders((prev) => ({ ...prev, [orderId]: false }));
    }
  };

  const submitCancelOrder = async () => {
    if (!cancelPrompt.orderId) return;
    setCancelPrompt({ isOpen: false, orderId: "", tableId: "", tableNum: 0 });
    await updateOrderStatus(cancelPrompt.orderId, "CANCELLED", cancelPrompt.tableId, cancelPrompt.tableNum, cancelReason || "Rejected by Manager");
    setCancelReason("");
  };

  const handleSaveSeats = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingTable.occupiedSeats > editingTable.capacity) return toast.error("Occupied seats cannot exceed capacity!");
    setIsSubmitting(true);
    try {
      await fetch(`${BACKEND_URL}/api/floor-plan/edit-seats`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId: editingTable.id, capacity: editingTable.capacity, occupiedSeats: editingTable.occupiedSeats }),
      });
      await fetchFloorPlanAndOrders(hotelId!);
      setEditingTable(null);
      toast.success("Seating updated!");
    } catch (_) {
      toast.error("Failed to update seats");
    } finally {
      setIsSubmitting(false);
    }
  };

  const showRoutingInfo = () => {
    const map: Record<string, { title: string; desc: string; icon: string }> = {
      AUTO_ALL: { icon: "⚡", title: "Instant Auto-Route", desc: "All orders go instantly to the kitchen display." },
      MANUAL_ALL: { icon: "✋", title: "Strict Manual Approval", desc: "Waiters must manually approve every order." },
      AUTO_ONLINE_ONLY: { icon: "🔀", title: "Smart Hybrid", desc: "Online payments auto-route. Cash orders need approval." },
    };
    const info = map[routingRule] || { icon: "🔀", title: routingRule, desc: "Custom routing rule active." };

    toast((t) => (
      <div className="flex flex-col gap-2 w-full">
        <p className="font-black text-sm text-slate-800 flex items-center gap-1.5">{info.icon} {info.title}</p>
        <p className="text-[11px] font-bold text-slate-500 leading-snug">{info.desc}</p>
        <div className="flex gap-2 mt-2 pt-2 border-t border-slate-100">
          <button onClick={() => toast.dismiss(t.id)} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-colors">Close</button>
          <button onClick={() => { toast.dismiss(t.id); router.push("/settings"); }} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-colors shadow-sm">Change Settings</button>
        </div>
      </div>
    ), { duration: 6000, style: { minWidth: "300px", borderRadius: "16px", padding: "16px" } });
  };

  // ─── Loading ──────────────────────────────────────────────────────────────
  if (isLoading) return (
    <div className={`min-h-screen flex flex-col items-center justify-center ${dm ? "bg-slate-900" : "bg-slate-50"}`}>
      <div className="relative w-16 h-16 mb-5">
        <div className="absolute inset-0 rounded-2xl bg-emerald-500/10 animate-ping" />
        <div className={`relative w-16 h-16 rounded-2xl shadow-lg flex items-center justify-center border ${dm ? "bg-slate-800 border-slate-700" : "bg-white border-slate-100"}`}>
          <span className="text-2xl">🍽️</span>
        </div>
      </div>
      <p className={`font-bold uppercase tracking-[0.2em] text-[11px] ${dm ? "text-slate-500" : "text-slate-400"}`}>Loading Floor Plan…</p>
    </div>
  );

  // ─── Stats ────────────────────────────────────────────────────────────────
  const totalTables = floorPlan.length;
  const occupiedTables = floorPlan.filter((t: any) => activeOrders.some((o: any) => String(o.tableNumber) === String(t.number)) || t.occupiedSeats > 0).length;
  const currentRevenue = activeOrders.filter((o: any) => o.tableNumber != null).reduce((s: number, o: any) => s + (o.totalAmount || 0), 0);
  const totalChairs = floorPlan.reduce((s: number, t: any) => s + (t.capacity || 4), 0);
  const filledChairs = floorPlan.reduce((s: number, t: any) => s + (t.occupiedSeats || 0), 0);
  const emptyChairs = totalChairs - filledChairs;
  const pendingApprovalsCount = activeOrders.filter((o) => o.status === "UNCONFIRMED").length;
  const readyToServeCount = activeOrders.filter((o) => o.status === "READY").length;

  const LoadingSpinner = () => (
    <svg className="animate-spin h-3 w-3 text-current inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    </svg>
  );

  // ─── Dark mode shorthands ─────────────────────────────────────────────────
  const bg      = dm ? "bg-slate-900"   : "bg-[#f8f9fb]";
  const card    = dm ? "bg-slate-800 border-slate-700" : "bg-white border-slate-200/80";
  const cardHov = dm ? "hover:bg-slate-750" : "hover:shadow-md";
  const text    = dm ? "text-slate-100" : "text-slate-900";
  const subtext = dm ? "text-slate-400" : "text-slate-400";
  const border  = dm ? "border-slate-700" : "border-slate-200/80";
  const hdr     = dm ? "bg-slate-900/95 border-slate-700/80" : "bg-white/95 border-slate-200/80";

  return (
    <div className={`min-h-screen ${bg} ${text} font-sans pb-24 relative transition-colors duration-300`}>

      {/* ── Action banners ── */}
      {(pendingApprovalsCount > 0 || readyToServeCount > 0) && (
        <div className="flex flex-col sm:flex-row w-full z-50 relative shadow-sm">
          {pendingApprovalsCount > 0 && (
            <div className="flex-1 bg-gradient-to-r from-rose-500 to-rose-600 text-white px-4 py-2.5 flex items-center justify-center gap-3">
              <span className="w-2 h-2 bg-white rounded-full animate-ping flex-shrink-0" />
              <span className="font-black text-[10px] sm:text-xs uppercase tracking-widest">
                {pendingApprovalsCount} Order{pendingApprovalsCount > 1 ? "s" : ""} Need Approval
              </span>
            </div>
          )}
          {readyToServeCount > 0 && (
            <div className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 text-white px-4 py-2.5 flex items-center justify-center gap-3">
              <span className="w-2 h-2 bg-white rounded-full animate-ping flex-shrink-0" />
              <span className="font-black text-[10px] sm:text-xs uppercase tracking-widest">
                {readyToServeCount} Order{readyToServeCount > 1 ? "s" : ""} Ready to Serve
              </span>
            </div>
          )}
        </div>
      )}

      {/* ── Header ── */}
      <header className={`sticky top-0 z-40 ${hdr} backdrop-blur-xl border-b shadow-[0_1px_12px_rgba(0,0,0,0.06)]`}>
        <div className="max-w-[1600px] mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => router.push("/dashboard")}
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all font-black shadow-sm flex-shrink-0 text-sm ${dm ? "bg-slate-700 hover:bg-slate-600 text-slate-300" : "bg-slate-100 hover:bg-emerald-50 text-slate-500 hover:text-emerald-600"}`}
            >←</button>
            <h1 className={`font-black text-sm sm:text-base tracking-tight truncate ${text}`}>Active Dining</h1>

            <span className={`hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest border ml-1 transition-all ${
              connectionStatus === "live"
                ? dm ? "bg-emerald-900/50 text-emerald-400 border-emerald-700" : "bg-emerald-50 text-emerald-700 border-emerald-200"
                : connectionStatus === "reconnecting"
                ? dm ? "bg-amber-900/50 text-amber-400 border-amber-700" : "bg-amber-50 text-amber-700 border-amber-200"
                : dm ? "bg-slate-700 text-slate-400 border-slate-600" : "bg-slate-100 text-slate-500 border-slate-200"
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${
                connectionStatus === "live" ? "bg-emerald-500 animate-pulse" :
                connectionStatus === "reconnecting" ? "bg-amber-500 animate-ping" : "bg-slate-400"
              }`} />
              {connectionStatus === "live" ? "Live" : connectionStatus === "reconnecting" ? "Reconnecting…" : "Offline"}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Dark mode toggle */}
            <button
              onClick={() => setDarkMode(v => !v)}
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all shadow-sm active:scale-95 border text-base ${dm ? "bg-slate-700 border-slate-600 text-amber-400 hover:bg-slate-600" : "bg-slate-100 border-slate-200 text-slate-500 hover:bg-slate-200"}`}
              title="Toggle dark mode"
            >
              {dm ? "☀️" : "🌙"}
            </button>

            <button
              onClick={() => setAudioEnabled(v => !v)}
              className={`flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-lg text-[9px] sm:text-[10px] font-black uppercase tracking-widest border transition-all shadow-sm active:scale-95 ${
                audioEnabled
                  ? dm ? "bg-blue-900/50 text-blue-400 border-blue-700" : "bg-blue-50 text-blue-700 border-blue-200"
                  : dm ? "bg-slate-700 text-slate-400 border-slate-600 hover:bg-slate-600" : "bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200"
              }`}
            >
              {audioEnabled ? "🔊" : "🔇"} <span className="hidden sm:inline">Alerts</span>
            </button>

            <button
              onClick={showRoutingInfo}
              className={`flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-lg text-[9px] sm:text-[10px] font-black uppercase tracking-widest border transition-all shadow-sm active:scale-95 ${dm ? "bg-amber-900/40 text-amber-400 border-amber-800 hover:bg-amber-900/60" : "bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200"}`}
            >
              🔀 <span className="hidden sm:inline">Routing</span>
            </button>

            <button
              onClick={toggleFullscreen}
              className={`flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-lg text-[9px] sm:text-[10px] font-black uppercase tracking-widest border transition-all shadow-sm active:scale-95 ${dm ? "bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600" : "bg-white border-slate-200 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 hover:border-emerald-200"}`}
            >
              {isFullscreen ? "↙️" : "⛶"} <span className="hidden sm:inline">{isFullscreen ? "Exit" : "Full"}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1600px] mx-auto px-3 sm:px-6 mt-5 relative z-10">

        {/* ── Stats row ── */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-5">
          <div className={`${card} rounded-2xl border shadow-sm px-4 py-3 transition-all ${cardHov}`}>
            <p className={`text-[9px] font-black uppercase tracking-widest mb-1 ${subtext}`}>Chairs</p>
            <p className={`text-xl font-black leading-none ${text}`}>
              {filledChairs}<span className={`text-sm font-bold ${subtext}`}>/{totalChairs}</span>
            </p>
            <p className="text-[9px] text-emerald-500 font-bold mt-1">{emptyChairs} free</p>
          </div>

          <div className={`${card} rounded-2xl border shadow-sm px-4 py-3 transition-all ${cardHov}`}>
            <p className={`text-[9px] font-black uppercase tracking-widest mb-1 ${subtext}`}>Tables</p>
            <p className={`text-xl font-black leading-none ${text}`}>
              {occupiedTables}<span className={`text-sm font-bold ${subtext}`}>/{totalTables}</span>
            </p>
            <p className={`text-[9px] font-bold mt-1 ${subtext}`}>{totalTables - occupiedTables} available</p>
          </div>

          <div className="bg-gradient-to-br from-emerald-500 to-teal-500 rounded-2xl shadow-md px-4 py-3 relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.15),transparent_60%)]" />
            <p className="text-[9px] text-emerald-100 font-black uppercase tracking-widest mb-1 relative z-10">Revenue</p>
            <p className="text-xl font-black text-white leading-none relative z-10">₹{currentRevenue}</p>
            <p className="text-[9px] text-emerald-200 font-bold mt-1 relative z-10">₹{todaysRevenue} today</p>
          </div>
        </div>

        {/* ── Floor grid ── */}
        {floorPlan.length === 0 ? (
          <div className={`text-center py-24 ${card} rounded-2xl border shadow-sm`}>
            <span className="text-5xl mb-4 block opacity-30">🪑</span>
            <h2 className={`text-xl font-black mb-1 ${text}`}>No tables yet</h2>
            <p className={`text-sm mb-5 ${subtext}`}>Set up your floor plan to start managing orders.</p>
            <button onClick={() => router.push("/tables")} className="bg-emerald-600 text-white px-5 py-2.5 rounded-xl font-bold shadow-md hover:bg-emerald-700 transition-colors text-sm">
              Setup Tables →
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3">
            {floorPlan.map((table: any) => {
              const tableOrders = activeOrders.filter((o: any) => String(o.tableNumber) === String(table.number));
              const isAvailable = tableOrders.length === 0;
              const isPreparing = tableOrders.some((o: any) => o.status === "PREPARING");
              const isReady = tableOrders.some((o: any) => o.status === "READY");
              const isUnconfirmed = tableOrders.some((o: any) => o.status === "UNCONFIRMED");
              const totalTableBill = tableOrders.reduce((s: number, o: any) => s + (o.totalAmount || 0), 0);

              const cardClass = isAvailable
                ? `${card} shadow-sm hover:shadow-md hover:-translate-y-0.5`
                : isUnconfirmed
                ? dm ? "bg-amber-950/60 border-2 border-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.25)] animate-pulse"
                     : "bg-amber-50 border-2 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.35)] animate-pulse"
                : isReady
                ? dm ? "bg-sky-950/60 border-2 border-sky-500 shadow-[0_0_20px_rgba(56,189,248,0.25)] animate-pulse"
                     : "bg-sky-50 border-2 border-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.4)] animate-pulse"
                : isPreparing
                ? dm ? "bg-emerald-950/60 border-2 border-emerald-500 shadow-[0_0_16px_rgba(16,185,129,0.2)]"
                     : "bg-emerald-50/70 border-2 border-emerald-400 shadow-[0_0_16px_rgba(16,185,129,0.25)]"
                : dm ? "bg-slate-700 border-slate-600 shadow-md" : "bg-slate-50 border-slate-300 shadow-md";

              return (
                <div key={table.id} className={`relative flex flex-col rounded-2xl p-3 transition-all duration-300 min-h-[180px] border ${cardClass}`}>
                  <div className="flex justify-between items-start mb-1.5">
                    <h2 className={`text-3xl font-black leading-none tracking-tighter ${text}`}>{table.number}</h2>
                    <button
                      onClick={() => setEditingTable(table)}
                      className={`flex items-center gap-0.5 text-[10px] font-black px-2 py-1 rounded-lg transition-all shadow-sm border ${
                        isAvailable
                          ? dm ? "bg-slate-700 text-slate-400 border-slate-600 hover:bg-slate-600" : "bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200"
                          : dm ? "bg-slate-800/70 text-slate-300 border-slate-600/50 hover:bg-slate-700" : "bg-white/80 text-slate-700 border-white/60 hover:bg-white"
                      }`}
                      title="Edit Seats"
                    >
                      🪑 {table.occupiedSeats}/{table.capacity}
                    </button>
                  </div>

                  {isAvailable ? (
                    <div className="flex-1 flex items-center justify-center opacity-25">
                      <p className={`text-[10px] font-black uppercase tracking-widest ${subtext}`}>Available</p>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col gap-2 overflow-y-auto my-1.5 max-h-[150px] pr-0.5 custom-scrollbar">
                      {tableOrders.map((order: any) => {
                        const isOrdPreparing = order.status === "PREPARING";
                        const isOrdReady = order.status === "READY";
                        const isOrdServed = order.status === "SERVED";
                        const isOrdUnconfirmed = order.status === "UNCONFIRMED";
                        const isOnlinePaid = order.paymentStatus === "COMPLETED" || order.paymentMethod === "UPI" || order.paymentMethod === "CARD";
                        const isProcessing = processingOrders[order.id];

                        return (
                          <div
                            key={order.id}
                            className={`p-2.5 rounded-xl border flex flex-col gap-1.5 shadow-sm transition-all duration-300 ${
                              isOnlinePaid
                                ? dm ? "bg-emerald-950/50 border-emerald-800/60" : "bg-emerald-50/90 border-emerald-200/80"
                                : dm ? "bg-slate-700/80 border-slate-600/60" : "bg-white/90 border-slate-200/60"
                            } ${isProcessing ? "opacity-50 scale-[0.97] pointer-events-none grayscale-[20%]" : ""}`}
                          >
                            <div className="flex justify-between items-center">
                              <div className="flex items-center gap-1">
                                <span className={`text-[9px] font-black tracking-widest ${subtext}`}>#{order.id.slice(-4)}</span>
                                {isOnlinePaid
                                  ? <span className="text-[8px] bg-emerald-500 text-white px-1.5 py-0.5 rounded-md font-black tracking-widest shadow-sm">✓ Paid</span>
                                  : <span className="text-[8px] bg-amber-500 text-white px-1.5 py-0.5 rounded-md font-black tracking-widest shadow-sm">Cash</span>
                                }
                              </div>
                              <span className={`text-[8px] px-1.5 py-0.5 rounded-md font-black uppercase tracking-widest ${
                                isOrdUnconfirmed ? "bg-amber-100 text-amber-700 animate-pulse border border-amber-200" :
                                isOrdPreparing ? dm ? "bg-emerald-900/60 text-emerald-400" : "bg-emerald-100 text-emerald-700" :
                                isOrdReady ? "bg-sky-100 text-sky-700 animate-pulse" :
                                dm ? "bg-slate-600 text-slate-300" : "bg-slate-100 text-slate-600"
                              }`}>
                                {isOrdUnconfirmed ? "Needs OK" : order.status}
                              </span>
                            </div>

                            <div className={`text-[10px] font-semibold leading-tight flex flex-col gap-0.5 ${dm ? "text-slate-300" : "text-slate-700"}`}>
                              {order.items?.map((i: any) => (
                                <div key={i.id} className="leading-snug">
                                  <span className={`font-black ${text}`}>{i.quantity}×</span> {i.menuItem?.name}
                                  {i.menuItem?.promotionLabel === "Combo Deal" && i.menuItem?.promotionText && (
                                    <div className="text-[8px] text-purple-500 font-bold ml-3 leading-none mt-0.5 border-l border-purple-300/50 pl-1 uppercase tracking-wider">{i.menuItem.promotionText}</div>
                                  )}
                                </div>
                              ))}
                            </div>

                            <div className="flex gap-1.5 mt-0.5">
                              {isOrdUnconfirmed && (
                                <div className="flex gap-1.5 w-full">
                                  <button onClick={() => updateOrderStatus(order.id, "PREPARING", table.id, table.number)}
                                    className={`flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[9px] py-1.5 rounded-lg font-black uppercase tracking-widest transition-all shadow-sm flex justify-center items-center gap-1 ${isProcessing ? "cursor-wait opacity-80" : "active:scale-95"}`}>
                                    {isProcessing ? <LoadingSpinner /> : "Approve ✓"}
                                  </button>
                                  <button onClick={() => setCancelPrompt({ isOpen: true, orderId: order.id, tableId: table.id, tableNum: table.number })}
                                    className="bg-rose-100 hover:bg-rose-200 text-rose-700 px-2.5 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all shadow-sm active:scale-95 border border-rose-200">
                                    ✕
                                  </button>
                                </div>
                              )}
                              {isOrdPreparing && (
                                <button onClick={() => updateOrderStatus(order.id, "SERVED", table.id, table.number)}
                                  className={`flex-1 bg-amber-100 hover:bg-amber-200 text-amber-800 text-[9px] py-1.5 rounded-lg font-black uppercase tracking-widest transition-all border border-amber-200 shadow-sm flex justify-center items-center gap-1 ${isProcessing ? "cursor-wait opacity-80" : "active:scale-95"}`}>
                                  {isProcessing ? <><LoadingSpinner /> Syncing…</> : "Force Serve ⏩"}
                                </button>
                              )}
                              {isOrdReady && (
                                <button onClick={() => updateOrderStatus(order.id, "SERVED", table.id, table.number)}
                                  className={`flex-1 bg-sky-500 hover:bg-sky-600 text-white text-[9px] py-1.5 rounded-lg font-black uppercase tracking-widest transition-all shadow-sm flex justify-center items-center gap-1 ${isProcessing ? "cursor-wait opacity-80" : "active:scale-95"}`}>
                                  {isProcessing ? <><LoadingSpinner /> Syncing…</> : "Deliver ✓"}
                                </button>
                              )}
                              {isOrdServed && (
                                <button onClick={() => updateOrderStatus(order.id, "COMPLETED", table.id, table.number)}
                                  className={`flex-1 text-white text-[9px] py-1.5 rounded-lg font-black uppercase tracking-widest transition-all shadow-sm flex justify-center items-center gap-1 ${isOnlinePaid ? "bg-emerald-600 hover:bg-emerald-700" : "bg-slate-800 hover:bg-slate-900"} ${isProcessing ? "cursor-wait opacity-80" : "active:scale-95"}`}>
                                  {isProcessing ? <><LoadingSpinner /> Syncing…</> : isOnlinePaid ? "Paid — Clear ✓" : `Cash ₹${order.totalAmount}`}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {!isAvailable && (
                    <div className={`mt-auto pt-2 border-t flex justify-between items-end ${dm ? "border-slate-700/60" : "border-slate-200/60"}`}>
                      <span className={`text-[9px] font-black uppercase tracking-widest ${subtext}`}>Bill</span>
                      <span className={`text-lg font-black leading-none ${text}`}>₹{totalTableBill}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Reject modal ── */}
      {cancelPrompt.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-end sm:items-center justify-center p-4">
          <div className={`${dm ? "bg-slate-800 border-slate-700" : "bg-white border-slate-100"} rounded-[1.75rem] w-full max-w-sm p-6 shadow-2xl border animate-slide-up`}>
            <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center mb-4">
              <span className="text-lg">✕</span>
            </div>
            <h3 className={`text-xl font-black mb-1 tracking-tight ${text}`}>Reject Order</h3>
            <p className={`text-[10px] font-bold uppercase tracking-widest mb-5 ${subtext}`}>Provide a reason for the customer</p>
            <input
              type="text"
              autoFocus
              placeholder="e.g. Prank order, Customer left…"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submitCancelOrder()}
              className={`w-full border-2 rounded-xl px-4 py-3 text-sm font-semibold focus:outline-none mb-5 transition-colors ${dm ? "bg-slate-700 border-slate-600 text-slate-100 placeholder-slate-500 focus:border-rose-500" : "bg-slate-50 border-slate-100 text-slate-800 focus:border-rose-400 focus:bg-white"}`}
            />
            <div className="flex gap-3">
              <button
                onClick={() => { setCancelPrompt({ isOpen: false, orderId: "", tableId: "", tableNum: 0 }); setCancelReason(""); }}
                className={`flex-1 py-3.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-colors ${dm ? "bg-slate-700 text-slate-300 hover:bg-slate-600" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
              >Keep</button>
              <button onClick={submitCancelOrder}
                className="flex-1 bg-rose-600 text-white py-3.5 rounded-xl text-[11px] font-black uppercase tracking-widest hover:bg-rose-700 shadow-lg shadow-rose-500/25 transition-all active:scale-95">
                Reject Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Edit seats modal ── */}
      {editingTable && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-md z-50 flex items-end sm:items-center justify-center p-4">
          <div className={`${dm ? "bg-slate-800 border-slate-700" : "bg-white border-slate-100"} rounded-[1.75rem] shadow-2xl w-full max-w-sm overflow-hidden animate-slide-up border`}>
            <div className={`p-5 border-b flex justify-between items-center ${dm ? "border-slate-700" : "border-slate-100"}`}>
              <div>
                <h2 className={`font-black text-2xl tracking-tight ${text}`}>Table {editingTable.number}</h2>
                <p className={`text-[10px] font-black uppercase tracking-widest mt-0.5 ${subtext}`}>Manage Seating</p>
              </div>
              <button onClick={() => setEditingTable(null)}
                className={`w-8 h-8 flex items-center justify-center rounded-full font-black transition-colors text-lg ${dm ? "bg-slate-700 text-slate-400 hover:bg-slate-600 hover:text-slate-200" : "bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-700"}`}>×</button>
            </div>

            <form onSubmit={handleSaveSeats} className="p-6 space-y-5">
              <div>
                <label className={`block text-[10px] font-black uppercase tracking-widest mb-2 text-center ${subtext}`}>Total Chairs</label>
                <div className={`flex items-center justify-center gap-4 p-2 rounded-2xl border ${dm ? "bg-slate-700/50 border-slate-600" : "bg-slate-50 border-slate-100"}`}>
                  <button type="button" onClick={() => setEditingTable({ ...editingTable, capacity: Math.max(1, editingTable.capacity - 1) })}
                    className={`w-11 h-11 rounded-xl shadow-sm font-black text-2xl active:scale-90 transition-transform flex items-center justify-center border ${dm ? "bg-slate-700 text-slate-300 border-slate-600" : "bg-white text-slate-600 border-slate-200"}`}>−</button>
                  <div className={`w-14 text-center text-3xl font-black ${text}`}>{editingTable.capacity || 4}</div>
                  <button type="button" onClick={() => setEditingTable({ ...editingTable, capacity: editingTable.capacity + 1 })}
                    className={`w-11 h-11 rounded-xl shadow-sm font-black text-2xl active:scale-90 transition-transform flex items-center justify-center border ${dm ? "bg-slate-700 text-slate-300 border-slate-600" : "bg-white text-slate-600 border-slate-200"}`}>+</button>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2 px-1">
                  <label className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">People Sitting</label>
                  <button type="button" onClick={() => setEditingTable({ ...editingTable, occupiedSeats: editingTable.capacity })}
                    className="text-[10px] font-black text-white bg-emerald-500 px-3 py-1 rounded-full hover:bg-emerald-600 transition-colors active:scale-95 shadow-sm flex items-center gap-1">
                    Fill All ⚡
                  </button>
                </div>
                <div className={`flex items-center justify-center gap-4 p-2 rounded-2xl border ${dm ? "bg-emerald-950/30 border-emerald-800/40" : "bg-emerald-50/50 border-emerald-100"}`}>
                  <button type="button" onClick={() => setEditingTable({ ...editingTable, occupiedSeats: Math.max(0, editingTable.occupiedSeats - 1) })}
                    className={`w-11 h-11 rounded-xl shadow-sm font-black text-2xl active:scale-90 transition-transform flex items-center justify-center border ${dm ? "bg-slate-700 text-emerald-400 border-emerald-800/50" : "bg-white text-emerald-600 border-emerald-200"}`}>−</button>
                  <div className="w-14 text-center text-3xl font-black text-emerald-500">{editingTable.occupiedSeats || 0}</div>
                  <button type="button" onClick={() => setEditingTable({ ...editingTable, occupiedSeats: Math.min(editingTable.capacity, editingTable.occupiedSeats + 1) })}
                    className={`w-11 h-11 rounded-xl shadow-sm font-black text-2xl active:scale-90 transition-transform flex items-center justify-center border ${dm ? "bg-slate-700 text-emerald-400 border-emerald-800/50" : "bg-white text-emerald-600 border-emerald-200"}`}>+</button>
                </div>
              </div>

              <button type="submit" disabled={isSubmitting}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-xl text-sm font-black transition-all active:scale-95 shadow-lg shadow-emerald-500/25 disabled:opacity-50 uppercase tracking-widest">
                {isSubmitting ? "Saving…" : "Confirm Seating ✓"}
              </button>
            </form>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        .animate-slide-up { animation: slideUp 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes slideUp { from { transform: translateY(24px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        .custom-scrollbar::-webkit-scrollbar { width: 3px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #475569; border-radius: 99px; }
      ` }} />
    </div>
  );
}