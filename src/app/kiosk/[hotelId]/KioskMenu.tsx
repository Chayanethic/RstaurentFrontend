"use client";

import React, { useState, useEffect } from "react";
import { Search, ShoppingCart, Banknote, QrCode, CheckCircle2, Printer, DivideSquare, X, History, CreditCard, Settings, ArrowLeft, RefreshCw, Loader2, ChevronRight, AlertCircle } from "lucide-react";
import { useRouter } from "next/navigation";

const VegMark = () => <div className="w-4 h-4 border-2 border-emerald-500 flex items-center justify-center p-[2px] rounded-[4px] bg-white shrink-0"><div className="w-full h-full bg-emerald-500 rounded-[2px]"></div></div>;
const NonVegMark = () => <div className="w-4 h-4 border-2 border-rose-500 flex items-center justify-center p-[2px] rounded-[4px] bg-white shrink-0"><div className="w-full h-full bg-rose-500 rounded-[2px]"></div></div>;

const formatRawTime = (dateString: string, onlyTime = false) => {
  const d = new Date(dateString);
  if (onlyTime) return d.toLocaleTimeString('en-IN', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit' });
  return d.toLocaleString('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};

const SpinIcon = ({ size = 16, className = "" }) => <Loader2 size={size} className={`animate-spin ${className}`} />;

type CustomTax = { name: string; rate: number };

export default function KioskMenu({ hotelId, hotelInfo, categories, itemsCache, setItemsCache, BACKEND_URL }: any) {
  const router = useRouter();
  const [activeCategoryId, setActiveCategoryId] = useState(categories?.[0]?.id || "");
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<{ [key: string]: any }>({});
  
  const [checkoutModal, setCheckoutModal] = useState(false);
  const [paymentMode, setPaymentMode] = useState<"CASH" | "UPI" | "RAZORPAY" | "SPLIT">("CASH");
  const [splitCash, setSplitCash] = useState<number | "">("");
  const [successOrder, setSuccessOrder] = useState<any>(null);

  const [isProcessingOrder, setIsProcessingOrder] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const [txModal, setTxModal] = useState(false);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [txPage, setTxPage] = useState(1);
  const [hasMoreTx, setHasMoreTx] = useState(false);
  const [isLoadingTx, setIsLoadingTx] = useState(false);
  const [processingPaymentId, setProcessingPaymentId] = useState<string | null>(null);
  
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);
  const [todayKioskRevenue, setTodayKioskRevenue] = useState(0);
  const [isSyncingDrawer, setIsSyncingDrawer] = useState(false);
  
  const [terminalSettings, setTerminalSettings] = useState({ sendToKitchen: true });
  const [kioskConfig, setKioskConfig] = useState({ gst: 5, taxes: [] as CustomTax[], isSmartBypassEnabled: false, excludedItems: [] as string[] });

  const cartArray = Object.values(cart);
  const totalItems = cartArray.reduce((sum, c) => sum + c.quantity, 0);
  const cartSubtotal = cartArray.reduce((sum, c) => sum + (c.item.price * c.quantity), 0);
  
  const gstAmt = Math.round(cartSubtotal * (kioskConfig.gst / 100));
  const customTaxesAmt = kioskConfig.taxes.reduce((sum, t) => sum + Math.round(cartSubtotal * (t.rate / 100)), 0);
  const totalTax = gstAmt + customTaxesAmt;
  const grandTotal = cartSubtotal + totalTax;

  useEffect(() => {
    const saved = localStorage.getItem(`kiosk_settings_${hotelId}`);
    if (saved) setTerminalSettings({ sendToKitchen: JSON.parse(saved).sendToKitchen !== false });
    
    const fetchConfig = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/kiosk/settings?hotelId=${hotelId}`);
        if (res.ok) {
           const data = await res.json();
           setKioskConfig({ 
               gst: data.gstPercentage ?? 5, 
               taxes: JSON.parse(data.customTaxes || "[]"),
               isSmartBypassEnabled: data.isSmartBypassEnabled ?? false,
               excludedItems: JSON.parse(data.excludedItems || "[]")
           });
        }
      } catch (e) {}
    };
    fetchConfig();
    fetchTransactions(1, true); 
  }, [hotelId]);

  useEffect(() => {
    if (!activeCategoryId || itemsCache[activeCategoryId]) return;
    const fetchItems = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/admin/categories/${activeCategoryId}/items`);
        if (res.ok) {
           const data = await res.json();
           setItemsCache((prev: any) => ({ ...prev, [activeCategoryId]: data }));
        }
      } catch (e) {}
    };
    fetchItems();
  }, [activeCategoryId]);

  const fetchTransactions = async (page: number, isSilent = false) => {
    if (!isSilent) setIsLoadingTx(true);
    if (isSilent && page === 1) setIsSyncingDrawer(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/orders?hotelId=${hotelId}&type=recent&page=${page}&limit=10`);
      if (res.ok) {
        const data = await res.json();
        if (page === 1) setRecentOrders(data.orders);
        else setRecentOrders(prev => [...prev, ...data.orders]);
        setHasMoreTx(data.hasMore);
        if (data.todayKioskRevenue !== undefined) setTodayKioskRevenue(data.todayKioskRevenue);
      }
    } catch (e) {} 
    setIsLoadingTx(false);
    setIsSyncingDrawer(false);
  };

  const openTransactions = () => { setTxPage(1); fetchTransactions(1, false); setTxModal(true); };

  const confirmManualPayment = async (orderId: string) => {
    const order = recentOrders.find(o => o.id === orderId);
    if (!order) return;
    setProcessingPaymentId(orderId);
    try {
      const res = await fetch(`${BACKEND_URL}/api/orders/${orderId}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ paymentStatus: "COMPLETED" }),
      });
      if (res.ok) {
        setRecentOrders(prev => prev.map(o => o.id === orderId ? { ...o, paymentStatus: 'COMPLETED' } : o));
        setTodayKioskRevenue(prev => prev + order.totalAmount);
      }
    } catch (error) {} finally { setProcessingPaymentId(null); }
  };

  const addToCart = (item: any) => setCart(prev => ({ ...prev, [item.id]: { item, quantity: ((prev[item.id]?.quantity || 0) + 1) } }));
  const removeFromCart = (id: string) => setCart(prev => { const newCart = { ...prev }; if (newCart[id]?.quantity > 1) newCart[id].quantity -= 1; else delete newCart[id]; return newCart; });

  const processOrder = async (overrideStatus: "PENDING" | "COMPLETED" = "COMPLETED") => {
    const isSplit = paymentMode === "SPLIT";
    const cashAmt = paymentMode === "CASH" ? grandTotal : (isSplit ? Number(splitCash) : 0);
    const onlineAmt = (paymentMode === "UPI" || paymentMode === "RAZORPAY") ? grandTotal : (isSplit ? (grandTotal - Number(splitCash)) : 0);
    const finalPaymentStatus = (onlineAmt > 0 && overrideStatus !== "COMPLETED") ? "PENDING" : overrideStatus;

    const allItemsExcluded = cartArray.length > 0 && cartArray.every(c => {
       const id = c.item.id;
       const baseId = c.item.baseItemId;
       const menuId = c.item.menuItemId;
       return kioskConfig.excludedItems.includes(id) || 
             (baseId && kioskConfig.excludedItems.includes(baseId)) || 
             (menuId && kioskConfig.excludedItems.includes(menuId));
    });
    const finalSkipKitchen = kioskConfig.isSmartBypassEnabled && allItemsExcluded;

    const payload = {
      hotelId, totalAmount: grandTotal, orderType: "KIOSK", paymentMethod: paymentMode,
      paymentStatus: finalPaymentStatus, isSplitPayment: isSplit, cashAmount: cashAmt, onlineAmount: onlineAmt,
      skipKitchen: finalSkipKitchen,
      items: cartArray.map(c => ({ menuItemId: c.item.id, quantity: c.quantity }))
    };

    setCheckoutError(null);
    setIsProcessingOrder(true); 

    try {
      const res = await fetch(`${BACKEND_URL}/api/orders`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (res.ok) {
        const orderData = await res.json();
        setTimeout(() => {
           setSuccessOrder({ ...orderData, cashAmt, onlineAmt });
           setIsProcessingOrder(false);
           setCheckoutModal(false);
           if (finalPaymentStatus === "COMPLETED") setTodayKioskRevenue(prev => prev + grandTotal);
           fetchTransactions(1, true); 
        }, 600);
      } else {
         throw new Error("Failed to process order.");
      }
    } catch (e) { 
      setIsProcessingOrder(false);
      setCheckoutError("Connection failed. Please try again.");
    } 
  };

  const handlePaymentClick = async () => {
    if (paymentMode === "CASH") processOrder("COMPLETED");
    else if (paymentMode === "UPI" || paymentMode === "SPLIT") processOrder("PENDING");
    else if (paymentMode === "RAZORPAY") {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => {
        const options = {
          key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_test_Shr9jAx6FTQBh6", amount: Math.round(grandTotal * 100), currency: "INR",
          name: hotelInfo?.name || "Kiosk POS", description: "Counter Order",
          handler: function () { processOrder("COMPLETED"); },
          prefill: { name: "Walk-in Customer", contact: "9999999999" }, theme: { color: "#10b981" }
        };
        new (window as any).Razorpay(options).open();
      };
      document.body.appendChild(script);
    }
  };

  const generateUpiQr = (amount: number) => `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(`upi://pay?pa=${hotelInfo?.upiId || "restaurant@upi"}&pn=${encodeURIComponent(hotelInfo?.name || "Hotel")}&am=${amount}`)}`;
  
  const printAnyBill = (order: any, isFromCart = false) => {
    const billWindow = window.open('', '_blank');
    if (!billWindow) return;
    
    const oAmt = order.onlineAmount || order.onlineAmt || 0;
    const cAmt = order.cashAmount || order.cashAmount || 0;
    
    let qrHtml = "";
    if (oAmt > 0 && order.paymentStatus === 'PENDING') {
      qrHtml = `<div style="text-align:center; border-top: 1px dashed #000; padding-top: 15px; margin-top: 15px;"><p style="font-size: 14px; font-weight: bold; margin-bottom: 5px;">Scan to Pay Online</p><img src="${generateUpiQr(oAmt)}" width="150" height="150" style="display:block; margin: 0 auto;" /><p style="font-size: 16px; font-weight: 900; margin-top: 5px;">Amount: Rs.${oAmt}</p></div>`;
    }

    let payType = "ONLINE";
    if (order.paymentMethod === "CASH" || order.paymentMethod === "SPLIT") { payType = order.paymentMethod; }

    let itemsHtml = "";

    // 🚨 CASE-SENSITIVITY FIX: Correctly maps lower-case Go JSON struct properties (order.items & i.menuItem.name)
    const itemsList = isFromCart 
      ? cartArray.map(c => ({
          qty: c.quantity, 
          name: c.item.name || "Custom Item", 
          price: (c.item.price || 0) * c.quantity
        })) 
      : (order.items || order.Items || []).map((i:any) => ({
          qty: i.quantity, 
          name: i.menuItem?.name || i.MenuItem?.name || i.name || "Custom Item", 
          price: (i.menuItem?.price || i.MenuItem?.price || i.price || 0) * i.quantity
        }));

    itemsList.forEach((c: any) => { 
       const safeName = c.name && c.name.trim() !== "" ? c.name : "Custom Item";
       itemsHtml += `<tr><td style="width: 30px; vertical-align: top;" class="bold">${c.qty}x</td><td style="padding-right: 5px;">${safeName}</td><td class="right" style="vertical-align: top;">Rs.${c.price}</td></tr>`; 
    });
    
    const totalTaxPercentage = kioskConfig.gst + kioskConfig.taxes.reduce((s, t) => s + t.rate, 0);
    const printedSubtotal = Math.round(order.totalAmount / (1 + (totalTaxPercentage / 100)));
    const printedGst = Math.round(printedSubtotal * (kioskConfig.gst / 100));

    let taxHtml = `<tr><td class="bold">GST (${kioskConfig.gst}%)</td><td class="right bold">Rs.${printedGst}</td></tr>`;
    kioskConfig.taxes.forEach(t => {
       taxHtml += `<tr><td class="bold">${t.name} (${t.rate}%)</td><td class="right bold">Rs.${Math.round(printedSubtotal * (t.rate / 100))}</td></tr>`;
    });

    const html = `<html><head><title>Receipt - ${order.id}</title><style>body { font-family: monospace; padding: 10px; width: 300px; margin: 0 auto; color: #000; } .center { text-align: center; } h1 { font-size: 20px; margin: 0 0 5px 0; } .dashed { border-bottom: 1px dashed #000; margin: 10px 0; } table { width: 100%; font-size: 12px; } td { padding: 4px 0; } .right { text-align: right; } .bold { font-weight: bold; }</style></head><body>
      <div class="center">
        <h1>${hotelInfo?.name || "RESTAURANT"}</h1>
        <p style="font-size:12px; margin:0;">TAX INVOICE</p>
        <p style="font-size:10px; margin:5px 0;">Order: #${order.id.substring(order.id.length - 6).toUpperCase()}</p>
      </div>
      <div class="dashed"></div>
      <table>${itemsHtml}</table>
      <div class="dashed"></div>
      <table>
        <tr><td class="bold">Subtotal</td><td class="right bold">Rs.${printedSubtotal}</td></tr>
        ${taxHtml}
        <tr><td class="bold" style="font-size:16px;">TOTAL</td><td class="right bold" style="font-size:16px;">Rs.${order.totalAmount}</td></tr>
      </table>
      <div class="dashed"></div>
      <p style="font-size:12px; font-weight:bold; margin:2px 0;">Payment Method: ${payType}</p>
      ${order.isSplitPayment ? `<div style="margin: 8px 0; padding: 6px; border: 1px dashed #000; text-align: center; font-size: 11px; font-weight: bold;">SPLIT PAYMENT<br/>Cash: Rs.${cAmt} | Online: Rs.${oAmt}</div>` : ''}
      ${qrHtml}
      <div class="center" style="margin-top:20px; font-size:12px;">Thank You!</div>
      <script>window.onload = () => { setTimeout(() => { window.print(); }, 500); }</script>
    </body></html>`;
    
    billWindow.document.write(html); billWindow.document.close();
  };

  const activeItems = itemsCache[activeCategoryId] || [];
  const displayItems = searchQuery ? activeItems.filter((i:any) => i.name.toLowerCase().includes(searchQuery.toLowerCase())) : activeItems;
  const onlineSplitAmt = grandTotal - Number(splitCash || 0);

  return (
    <div className="flex flex-col lg:flex-row h-[100dvh] w-full bg-[#f8faf9] overflow-hidden font-sans selection:bg-emerald-200 text-slate-900 relative">
      
      {/* 🚨 PREMIUM FULLSCREEN PROCESSING OVERLAY */}
      {isProcessingOrder && (
        <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center animate-fade-in pointer-events-auto">
           <div className="w-24 h-24 bg-white/10 rounded-[2rem] shadow-2xl flex items-center justify-center mb-6 border border-white/20">
              <div className="w-10 h-10 border-4 border-slate-600 border-t-emerald-400 rounded-full animate-spin"></div>
           </div>
           <h2 className="text-2xl font-black text-white tracking-tight mb-2">Processing Order</h2>
           <p className="text-emerald-400 font-bold text-[10px] uppercase tracking-widest flex items-center gap-2">
             <SpinIcon size={12}/> Securing Payment
           </p>
        </div>
      )}

      {/* ================= MODALS ================= */}

      {/* 1. TRANSACTION HISTORY MODAL */}
      {txModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-end animate-fade-in" onClick={() => setTxModal(false)}>
          <div className="bg-white h-full w-full sm:w-[420px] shadow-2xl flex flex-col animate-slide-left" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-900 text-white shrink-0">
              <h2 className="font-black text-lg flex items-center gap-2"><History size={18} className="text-emerald-400"/> Ledger</h2>
              <button onClick={() => setTxModal(false)} className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center hover:bg-slate-700 transition-all"><X size={16}/></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar bg-slate-50">
              {isLoadingTx && txPage === 1 ? (
                 <div className="h-full flex flex-col items-center justify-center text-slate-400"><SpinIcon size={24} className="mb-2 text-emerald-500"/></div>
              ) : recentOrders.length === 0 ? (
                 <div className="h-full flex flex-col items-center justify-center text-slate-400"><History size={32} className="mb-2 opacity-20"/><p className="text-[11px] uppercase tracking-widest font-black">No transactions today</p></div>
              ) : (
                recentOrders.map(order => (
                  <div key={order.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200/60 hover:border-slate-300 transition-colors">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-black text-slate-800">#{order.id.substring(order.id.length - 6).toUpperCase()}</span>
                      <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md ${order.status === 'COMPLETED' ? 'bg-slate-100 text-slate-500' : 'bg-amber-100 text-amber-700'}`}>KDS: {order.status}</span>
                    </div>
                    
                    <div className="flex justify-between items-end border-t border-slate-100 pt-3 mt-3">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{order.paymentMethod}</span>
                          <span className="text-[9px] font-black text-slate-300">• {formatRawTime(order.createdAt, true)}</span>
                        </div>
                        <span className="text-lg font-black text-slate-900 tracking-tight">₹{order.totalAmount}</span>
                      </div>
                      
                      <div className="flex flex-col items-end gap-2">
                        <div className="flex items-center gap-2">
                           {order.paymentStatus === "PENDING" ? (
                              <button onClick={() => confirmManualPayment(order.id)} disabled={processingPaymentId === order.id} className="bg-indigo-50 hover:bg-indigo-100 text-indigo-600 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all shadow-sm border border-indigo-100 flex items-center gap-2 disabled:opacity-50">
                                 {processingPaymentId === order.id ? <SpinIcon /> : "Verify Pay"}
                              </button>
                           ) : (
                              <span className="bg-emerald-50 text-emerald-600 border border-emerald-200 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest flex items-center gap-1 shadow-sm">
                                <CheckCircle2 size={12}/> PAID
                              </span>
                           )}
                        </div>
                        <button onClick={() => printAnyBill(order, false)} className="text-slate-400 hover:text-slate-600 flex items-center gap-1 text-[9px] font-black uppercase tracking-widest transition-colors"><Printer size={10}/> Re-print Bill</button>
                      </div>
                    </div>
                  </div>
                ))
              )}
              {hasMoreTx && (
                <button onClick={() => { setTxPage(p => p + 1); fetchTransactions(txPage + 1); }} disabled={isLoadingTx} className="w-full py-4 mt-2 bg-white border border-slate-200 rounded-2xl text-slate-600 font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 active:scale-95 disabled:opacity-50 transition-all flex items-center justify-center gap-2">
                  {isLoadingTx ? <SpinIcon /> : "Load More"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. ADVANCED CHECKOUT MODAL */}
      {checkoutModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md z-[80] flex items-center justify-center p-4 lg:p-8 animate-fade-in">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col h-[90dvh] lg:h-[75vh] animate-slide-up relative">
             
             <div className="p-4 lg:p-5 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0 z-10 shrink-0">
               <button onClick={() => setCheckoutModal(false)} className="flex items-center gap-2 bg-slate-50 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border border-slate-200 hover:bg-slate-100 text-slate-600 active:scale-95 transition-all">
                  <ArrowLeft size={14}/> Back
               </button>
               <h2 className="font-black text-lg text-slate-900 tracking-tight uppercase">Checkout</h2>
               <div className="w-20"></div>
             </div>
             
             {checkoutError && (
               <div className="bg-rose-50 border-b border-rose-100 px-6 py-3 flex items-center gap-2 text-rose-600 text-[10px] font-black uppercase tracking-widest shrink-0 animate-fade-in">
                 <AlertCircle size={14}/> {checkoutError}
               </div>
             )}

             <div className="flex flex-col lg:flex-row flex-1 overflow-y-auto">
                <div className="flex-1 p-6 lg:p-10 border-b lg:border-b-0 lg:border-r border-slate-100 bg-white">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Grand Total</p>
                  <p className="text-5xl font-black text-emerald-600 tracking-tighter mb-8">₹{grandTotal}</p>

                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Select Method</p>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { id: "CASH", icon: Banknote, label: "Cash", color: "emerald" },
                      { id: "UPI", icon: QrCode, label: "Scan QR", color: "indigo" },
                      { id: "RAZORPAY", icon: CreditCard, label: "Online", color: "blue" },
                      { id: "SPLIT", icon: DivideSquare, label: "Split", color: "amber" }
                    ].map(mode => {
                       const Icon = mode.icon;
                       const isActive = paymentMode === mode.id;
                       return (
                         <button key={mode.id} onClick={() => setPaymentMode(mode.id as any)} className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all active:scale-95 ${isActive ? `border-${mode.color}-500 bg-${mode.color}-50 text-${mode.color}-700 shadow-sm` : "border-slate-100 bg-slate-50 text-slate-500 hover:border-slate-300"}`}>
                           <Icon size={24} className={isActive ? "" : "opacity-60"}/>
                           <span className="font-black text-[10px] uppercase tracking-widest">{mode.label}</span>
                         </button>
                       );
                    })}
                  </div>
                </div>

                <div className="flex-1 p-6 lg:p-10 bg-slate-50 flex flex-col justify-center items-center relative">
                  {(paymentMode === "UPI" || paymentMode === "SPLIT") && (
                    <div className="w-full animate-fade-in flex flex-col items-center max-w-sm mx-auto">
                      {paymentMode === "SPLIT" && (
                        <div className="w-full bg-white p-4 rounded-2xl border border-slate-200 mb-6 flex gap-4 shadow-sm">
                          <div className="flex-1">
                            <label className="text-[9px] font-black uppercase tracking-widest text-amber-600 block mb-2">Cash Rcvd</label>
                            <input type="number" placeholder="0" value={splitCash} onChange={(e) => setSplitCash(e.target.value ? Number(e.target.value) : "")} className="w-full bg-amber-50 text-xl font-black p-3 rounded-xl border border-amber-200 outline-none focus:ring-2 focus:ring-amber-500/30 transition-all text-amber-900 placeholder-amber-300" />
                          </div>
                          <div className="flex-1">
                            <label className="text-[9px] font-black uppercase tracking-widest text-indigo-600 block mb-2">Online Due</label>
                            <div className="w-full bg-indigo-50 text-xl font-black p-3 rounded-xl border border-indigo-200 text-indigo-700 flex items-center">₹{onlineSplitAmt}</div>
                          </div>
                        </div>
                      )}
                      
                      <div className="text-center bg-white p-6 rounded-3xl shadow-sm border border-slate-100 w-full">
                         <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-indigo-100">
                           <QrCode size={32} className="text-indigo-500"/>
                         </div>
                         <h3 className="text-lg font-black text-slate-900 mb-2 tracking-tight">Print & Scan</h3>
                         <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 leading-relaxed max-w-xs mx-auto">Receipt prints with QR. Verify payment in Ledger later.</p>
                      </div>
                    </div>
                  )}

                  {paymentMode === "RAZORPAY" && (
                    <div className="text-center animate-fade-in bg-white p-8 rounded-3xl shadow-sm border border-slate-100 w-full max-w-sm mx-auto">
                       <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6 border border-blue-100">
                         <CreditCard size={40} className="text-blue-500"/>
                       </div>
                       <h3 className="text-xl font-black text-slate-900 mb-2 tracking-tight">Razorpay POS</h3>
                       <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 leading-relaxed max-w-xs mx-auto">Opens secure web checkout. Marks bill as paid instantly.</p>
                    </div>
                  )}

                  {paymentMode === "CASH" && (
                    <div className="text-center animate-fade-in bg-white p-8 rounded-3xl shadow-sm border border-slate-100 w-full max-w-sm mx-auto">
                       <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-6 border border-emerald-100">
                         <Banknote size={40} className="text-emerald-500"/>
                       </div>
                       <h3 className="text-xl font-black text-slate-900 mb-2 tracking-tight">Cash Drawer</h3>
                       <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 leading-relaxed max-w-xs mx-auto">Collect physical cash and mark order as paid instantly.</p>
                    </div>
                  )}

                  <button 
                    onClick={handlePaymentClick}
                    disabled={paymentMode === "SPLIT" && (!splitCash || Number(splitCash) >= grandTotal)}
                    className="w-full max-w-sm mt-8 lg:mt-auto bg-slate-900 text-white font-black py-4.5 rounded-2xl text-[11px] uppercase tracking-widest active:scale-95 transition-all shadow-xl disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center gap-2"
                  >
                    {paymentMode === "CASH" ? "Complete Cash Order" : (paymentMode === "RAZORPAY" ? "Launch Razorpay" : "Print QR Bill")} <ChevronRight size={14}/>
                  </button>
                </div>
             </div>
          </div>
        </div>
      )}

      {/* 3. SLEEK SUCCESS MODAL */}
      {successOrder && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[90] flex items-center justify-center p-4 sm:p-8 animate-fade-in" onClick={() => { setCart({}); setSuccessOrder(null); setSplitCash(""); }}>
          <div className="bg-white rounded-[2rem] w-full max-w-sm p-8 shadow-2xl flex flex-col items-center text-center animate-slide-up" onClick={e => e.stopPropagation()}>
             <div className="relative mb-6">
                <div className="absolute inset-0 bg-emerald-400 rounded-full blur-xl opacity-30 animate-pulse"></div>
                <div className="w-24 h-24 bg-emerald-50 border-4 border-white rounded-full flex items-center justify-center relative z-10 shadow-lg">
                  <CheckCircle2 size={48} className="text-emerald-500" />
                </div>
             </div>
             <h2 className="text-3xl font-black text-slate-900 mb-1 tracking-tight">Order Saved!</h2>
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-8 bg-slate-50 px-4 py-1.5 rounded-full border border-slate-100">Amt: ₹{successOrder.totalAmount}</p>

             <div className="w-full flex flex-col gap-3">
               <button onClick={() => printAnyBill(successOrder, true)} className="w-full bg-slate-900 text-white font-black py-4 rounded-2xl text-[11px] uppercase tracking-widest shadow-[0_5px_15px_rgba(15,23,42,0.2)] active:scale-95 transition-all flex justify-center items-center gap-2">
                 <Printer size={16}/> Print Receipt
               </button>
               <button onClick={() => { setCart({}); setSuccessOrder(null); setSplitCash(""); }} className="w-full bg-white border-2 border-slate-100 text-slate-500 font-black py-4 rounded-2xl text-[11px] uppercase tracking-widest hover:bg-slate-50 hover:text-slate-700 active:scale-95 transition-all">
                 Next Customer ➔
               </button>
             </div>
          </div>
        </div>
      )}

      {/* ================= MAIN LAYOUT ================= */}

      {/* MOBILE TOP BAR */}
      <div className="lg:hidden bg-slate-900 text-white p-4 flex justify-between items-center z-20 shrink-0 shadow-md">
         <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center border border-slate-700">
               <span className="font-black text-lg">P</span>
            </div>
            <div>
               <h1 className="font-black tracking-tight leading-none text-lg">{hotelInfo?.name || "POS"}</h1>
               <div className="flex items-center gap-1 mt-1 opacity-70">
                  <RefreshCw size={10} className={isSyncingDrawer ? "animate-spin text-emerald-400" : ""} onClick={() => fetchTransactions(1, true)}/>
                  <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400">₹{todayKioskRevenue}</span>
               </div>
            </div>
         </div>
         <div className="flex gap-2">
            <button onClick={openTransactions} className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center text-slate-300 border border-slate-700"><History size={18}/></button>
            <button onClick={() => setIsMobileCartOpen(true)} className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white relative shadow-lg">
               <ShoppingCart size={18}/>
               {totalItems > 0 && <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white text-[9px] font-black w-5 h-5 flex items-center justify-center rounded-full border-2 border-slate-900">{totalItems}</span>}
            </button>
         </div>
      </div>

      {/* COLUMN 1: SIDEBAR (Desktop Categories) */}
      <div className="hidden lg:flex w-[260px] bg-white border-r border-slate-200 flex-col z-10 shadow-sm shrink-0">
        <div className="p-5 bg-slate-900 text-white flex flex-col gap-4 border-b-4 border-emerald-500">
          <div className="flex justify-between items-start">
             <div>
               <h1 className="text-xl font-black tracking-tight leading-tight">{hotelInfo?.name || "Terminal"}</h1>
               <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">Smart POS System</p>
             </div>
             <button onClick={() => router.push(`/kiosk/${hotelId}/settings`)} className="w-8 h-8 bg-slate-800 rounded-lg flex items-center justify-center text-slate-400 hover:text-white transition-colors"><Settings size={14}/></button>
          </div>
          
          <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/50 flex justify-between items-center relative overflow-hidden group cursor-pointer" onClick={() => fetchTransactions(1, true)}>
             <div className="absolute right-0 top-0 w-16 h-full bg-gradient-to-l from-emerald-500/10 to-transparent pointer-events-none"></div>
             <div>
               <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest flex items-center gap-1 mb-0.5">
                  Drawer <RefreshCw size={10} className={isSyncingDrawer ? "animate-spin" : "opacity-0 group-hover:opacity-100 transition-opacity"}/>
               </span>
               <span className="text-xl font-black text-white tracking-tighter">₹{todayKioskRevenue}</span>
             </div>
             <button onClick={(e) => { e.stopPropagation(); openTransactions(); }} className="w-9 h-9 bg-slate-700/50 rounded-xl flex items-center justify-center text-slate-300 hover:bg-slate-700 transition-colors"><History size={14}/></button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1.5 custom-scrollbar bg-slate-50/50">
          {categories?.map((c: any) => {
             const isActive = activeCategoryId === c.id;
             return (
               <button key={c.id} onClick={() => setActiveCategoryId(c.id)} className={`w-full text-left px-4 py-3.5 rounded-2xl font-black transition-all flex items-center justify-between group ${isActive ? 'bg-slate-900 text-white shadow-md' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'}`}>
                 <span className="text-[11px] uppercase tracking-widest">{c.name}</span>
                 {isActive && <ChevronRight size={14} className="text-emerald-400"/>}
               </button>
             );
          })}
        </div>
      </div>

      {/* MOBILE CATEGORIES SCROLLER */}
      <div className="lg:hidden w-full bg-white border-b border-slate-200 p-3 flex overflow-x-auto gap-2 custom-scrollbar shrink-0 z-10 shadow-sm">
         {categories?.map((c: any) => (
           <button key={c.id} onClick={() => setActiveCategoryId(c.id)} className={`px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest whitespace-nowrap transition-all ${activeCategoryId === c.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500'}`}>
             {c.name}
           </button>
         ))}
      </div>

      {/* COLUMN 2: MAIN GRID */}
      <div className="flex-1 flex flex-col bg-slate-100 relative min-w-0">
        <div className="p-4 bg-slate-100 flex gap-4 shrink-0 z-10">
          <div className="relative flex-1 max-w-2xl mx-auto lg:mx-0">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16}/>
            <input type="text" placeholder="Search menu..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-white border border-slate-200 rounded-2xl py-3 pl-10 pr-6 text-sm font-black outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all shadow-sm placeholder-slate-400 text-slate-800" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-24 lg:px-4 lg:pb-4 custom-scrollbar">
          {!itemsCache[activeCategoryId] ? (
             <div className="h-full flex flex-col items-center justify-center text-slate-400">
               <SpinIcon size={24} className="mb-3 text-emerald-500"/>
               <p className="text-[9px] font-black uppercase tracking-widest">Loading Items...</p>
             </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3">
              {displayItems.map((item: any) => {
                 const qty = cart[item.id]?.quantity || 0;
                 return (
                  <div key={item.id} onClick={() => addToCart(item)} className="bg-white p-3 rounded-[1.2rem] shadow-sm border border-slate-200 flex flex-col cursor-pointer active:scale-95 lg:hover:-translate-y-1 lg:hover:shadow-md transition-all relative group overflow-hidden">
                    <div className="w-full aspect-[4/3] rounded-xl bg-slate-50 overflow-hidden relative mb-3 border border-slate-100">
                      {item.imageUrl ? <img src={item.imageUrl} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" /> : <div className="w-full h-full flex items-center justify-center opacity-5"><ShoppingCart size={32}/></div>}
                      <div className="absolute top-2 left-2 bg-white/90 backdrop-blur p-1 rounded-md shadow-sm">{item.isVeg ? <VegMark /> : <NonVegMark />}</div>
                      <div className="hidden lg:flex absolute inset-0 bg-slate-900/10 items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                         <div className="w-10 h-10 bg-white/90 backdrop-blur rounded-full flex items-center justify-center shadow-lg text-slate-900 font-black text-xl">+</div>
                      </div>
                    </div>
                    <div className="flex-1 flex flex-col justify-between">
                      <h3 className="font-black text-[11px] lg:text-[12px] leading-snug text-slate-800 line-clamp-2 mb-2">{item.name}</h3>
                      <div className="flex items-center justify-between">
                        <span className="font-black text-sm text-emerald-600 tracking-tight">₹{item.price}</span>
                        {qty > 0 && <span className="bg-slate-900 text-white font-black px-2 py-0.5 rounded-lg text-[9px] shadow-md animate-fade-in-up">{qty}x</span>}
                      </div>
                    </div>
                  </div>
                 );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Dark Overlay */}
      {isMobileCartOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-30 lg:hidden animate-fade-in" onClick={() => setIsMobileCartOpen(false)} />
      )}

      {/* COLUMN 3: CART SIDEBAR */}
      <div className={`fixed bottom-0 w-full h-[85dvh] z-40 lg:static lg:h-full lg:w-[320px] xl:w-[360px] bg-white lg:border-l border-slate-200 flex flex-col shadow-[0_-20px_40px_rgba(0,0,0,0.1)] lg:shadow-none rounded-t-[2rem] lg:rounded-none transition-transform duration-300 ${isMobileCartOpen ? "translate-y-0" : "translate-y-full lg:translate-y-0"}`}>
        
        <div className="p-4 lg:p-5 bg-white border-b border-slate-100 flex justify-between items-center shrink-0 rounded-t-[2rem] lg:rounded-none">
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2 tracking-tight uppercase">
             <ShoppingCart size={18} className="text-emerald-500"/> Current Bill
          </h2>
          <div className="flex gap-2">
             <button onClick={() => setCart({})} className="text-rose-500 font-bold text-[9px] uppercase tracking-widest bg-rose-50 hover:bg-rose-100 px-3 py-2 rounded-lg transition-colors">Clear</button>
             <button onClick={() => setIsMobileCartOpen(false)} className="lg:hidden w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center text-slate-500"><X size={14}/></button>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 custom-scrollbar">
          {totalItems === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-300">
              <ShoppingCart size={40} className="mb-4 opacity-50" />
              <p className="font-black text-[11px] uppercase tracking-widest">Cart is empty</p>
              <p className="text-[9px] font-bold mt-2">Tap items to add</p>
            </div>
          ) : (
            cartArray.map((c: any) => (
              <div key={c.item.id} className="bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between shadow-sm animate-fade-in-up">
                <div className="flex-1 pr-2">
                  <p className="font-black text-[11px] text-slate-800 leading-snug line-clamp-2 mb-0.5">{c.item.name}</p>
                  <p className="text-emerald-600 font-black text-[11px] tracking-tight">₹{c.item.price}</p>
                </div>
                <div className="flex items-center bg-slate-100 rounded-lg border border-slate-200 h-8 shrink-0 p-1">
                  <button onClick={(e) => { e.stopPropagation(); removeFromCart(c.item.id); }} className="w-7 h-full flex items-center justify-center font-black text-sm text-slate-600 hover:bg-white rounded-md transition-colors">−</button>
                  <span className="w-6 text-center font-black text-[11px]">{c.quantity}</span>
                  <button onClick={(e) => { e.stopPropagation(); addToCart(c.item); }} className="w-7 h-full flex items-center justify-center font-black text-sm text-slate-600 hover:bg-white rounded-md transition-colors">+</button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-5 bg-white border-t border-slate-200 shadow-[0_-10px_20px_rgba(0,0,0,0.02)] shrink-0">
          <div className="space-y-1 mb-5">
            <div className="flex justify-between text-[11px] font-bold text-slate-500 uppercase tracking-widest pb-1"><span>Subtotal</span><span>₹{cartSubtotal}</span></div>
            <div className="flex justify-between text-[9px] font-bold text-slate-400 uppercase tracking-widest"><span>GST ({kioskConfig.gst}%)</span><span>₹{gstAmt}</span></div>
            {kioskConfig.taxes.map((t, i) => (
               <div key={i} className="flex justify-between text-[9px] font-bold text-indigo-400/80 uppercase tracking-widest"><span>{t.name} ({t.rate}%)</span><span>₹{Math.round(cartSubtotal * (t.rate / 100))}</span></div>
            ))}
            
            <div className="pt-3 mt-3 border-t border-slate-100 flex justify-between items-end">
               <span className="text-[11px] font-black text-slate-900 uppercase tracking-widest">Total</span>
               <span className="text-3xl font-black text-emerald-600 tracking-tighter leading-none">₹{grandTotal}</span>
            </div>
          </div>
          <button disabled={totalItems === 0} onClick={() => { setIsMobileCartOpen(false); setCheckoutModal(true); }} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-black py-4 rounded-xl text-[11px] uppercase tracking-widest active:scale-95 disabled:opacity-50 transition-all shadow-lg flex items-center justify-center gap-2">
            Collect Payment <ChevronRight size={16}/>
          </button>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .animate-fade-in { animation: fadeIn 0.2s ease-out forwards; }
        .animate-fade-in-up { animation: fadeInUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-slide-up { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-slide-left { animation: slideLeft 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes slideLeft { from { transform: translateX(100%); } to { transform: translateX(0); } }
      `}} />
    </div>
  );
}