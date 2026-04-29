"use client";

import React, { useState, useEffect } from "react";
import { Search, ShoppingCart, Banknote, QrCode, CheckCircle2, Printer, DivideSquare, X, History, CreditCard, Settings, ArrowLeft } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { useRouter } from "next/navigation";

const VegMark = () => <div className="w-4 h-4 border-2 border-emerald-500 flex items-center justify-center p-[2px] rounded-[4px] bg-white shrink-0"><div className="w-full h-full bg-emerald-500 rounded-[2px]"></div></div>;
const NonVegMark = () => <div className="w-4 h-4 border-2 border-rose-500 flex items-center justify-center p-[2px] rounded-[4px] bg-white shrink-0"><div className="w-full h-full bg-rose-500 rounded-[2px]"></div></div>;

const formatIST = (dateString: string, onlyTime = false) => {
  const d = new Date(dateString);
  if (onlyTime) return d.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });
  return d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};

export default function KioskMenu({ hotelId, hotelInfo, categories, itemsCache, setItemsCache, BACKEND_URL }: any) {
  const router = useRouter();
  const [activeCategoryId, setActiveCategoryId] = useState(categories?.[0]?.id || "");
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<{ [key: string]: any }>({});
  
  const [checkoutModal, setCheckoutModal] = useState(false);
  const [paymentMode, setPaymentMode] = useState<"CASH" | "UPI" | "RAZORPAY" | "SPLIT">("CASH");
  const [splitCash, setSplitCash] = useState<number | "">("");
  const [successOrder, setSuccessOrder] = useState<any>(null);

  const [txModal, setTxModal] = useState(false);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [txPage, setTxPage] = useState(1);
  const [hasMoreTx, setHasMoreTx] = useState(false);
  const [isLoadingTx, setIsLoadingTx] = useState(false);
  
  // 🚨 DRAWER BALANCE FIX
  const [todayKioskRevenue, setTodayKioskRevenue] = useState(0);
  const [terminalSettings, setTerminalSettings] = useState({ sendToKitchen: true });

  useEffect(() => {
    const saved = localStorage.getItem(`kiosk_settings_${hotelId}`);
    if (saved) setTerminalSettings(JSON.parse(saved));
    
    // Auto-fetch balance on mount so it never shows 0!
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
    try {
      const res = await fetch(`${BACKEND_URL}/api/orders?hotelId=${hotelId}&type=recent&page=${page}&limit=10`);
      if (res.ok) {
        const data = await res.json();
        if (page === 1) setRecentOrders(data.orders);
        else setRecentOrders(prev => [...prev, ...data.orders]);
        setHasMoreTx(data.hasMore);
        if (data.todayKioskRevenue !== undefined) setTodayKioskRevenue(data.todayKioskRevenue);
      }
    } catch (e) { if (!isSilent) toast.error("Failed to load transactions", { id: "tx-err" }); }
    setIsLoadingTx(false);
  };

  // ✅ MISSING FUNCTION RESTORED HERE:
  const openTransactions = () => {
    setTxPage(1); 
    fetchTransactions(1, false); 
    setTxModal(true);
  };

  // 🚨 OPTIMISTIC UI FIX: Instant update without waiting for backend!
  const confirmManualPayment = async (orderId: string) => {
    const order = recentOrders.find(o => o.id === orderId);
    if (!order) return;

    // 1. Instantly update UI (Blazing Fast)
    setRecentOrders(prev => prev.map(o => o.id === orderId ? { ...o, paymentStatus: 'COMPLETED' } : o));
    setTodayKioskRevenue(prev => prev + order.totalAmount);
    toast.success("Payment Confirmed!", { id: "pay-success", duration: 2000, position: 'bottom-center' });

    // 2. Sync with Backend silently
    try {
      await fetch(`${BACKEND_URL}/api/orders/${orderId}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus: "COMPLETED" }),
      });
    } catch (error) { 
      toast.error("Sync failed, please refresh.", { id: "sync-err" }); 
    }
  };

  const cartArray = Object.values(cart);
  const totalItems = cartArray.reduce((sum, c) => sum + c.quantity, 0);
  const cartSubtotal = cartArray.reduce((sum, c) => sum + (c.item.price * c.quantity), 0);
  const tax = Math.round(cartSubtotal * 0.05); 
  const grandTotal = cartSubtotal + tax;

  const addToCart = (item: any) => setCart(prev => ({ ...prev, [item.id]: { item, quantity: ((prev[item.id]?.quantity || 0) + 1) } }));
  const removeFromCart = (id: string) => setCart(prev => { const newCart = { ...prev }; if (newCart[id]?.quantity > 1) newCart[id].quantity -= 1; else delete newCart[id]; return newCart; });

  const processOrder = async (overrideStatus: "PENDING" | "COMPLETED" = "COMPLETED") => {
    const isSplit = paymentMode === "SPLIT";
    const cashAmt = paymentMode === "CASH" ? grandTotal : (isSplit ? Number(splitCash) : 0);
    const onlineAmt = (paymentMode === "UPI" || paymentMode === "RAZORPAY") ? grandTotal : (isSplit ? (grandTotal - Number(splitCash)) : 0);
    const finalPaymentStatus = (onlineAmt > 0 && overrideStatus !== "COMPLETED") ? "PENDING" : overrideStatus;

    const payload = {
      hotelId, totalAmount: grandTotal, orderType: "KIOSK", paymentMethod: paymentMode,
      paymentStatus: finalPaymentStatus, isSplitPayment: isSplit, cashAmount: cashAmt, onlineAmount: onlineAmt,
      skipKitchen: !terminalSettings.sendToKitchen,
      items: cartArray.map(c => ({ menuItemId: c.item.id, quantity: c.quantity }))
    };

    try {
      const res = await fetch(`${BACKEND_URL}/api/orders`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (res.ok) {
        const orderData = await res.json();
        setSuccessOrder({ ...orderData, cashAmt, onlineAmt });
        setCheckoutModal(false);
        toast.success("Order Created!", { duration: 2000, id: "order-success" });
        
        // Optimistically update drawer if fully paid
        if (finalPaymentStatus === "COMPLETED") {
           setTodayKioskRevenue(prev => prev + grandTotal);
        }
      }
    } catch (e) { toast.error("Failed to place order.", { duration: 2000 }); }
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
          handler: function () { toast.success("Razorpay Success!", { duration: 2000 }); processOrder("COMPLETED"); },
          prefill: { name: "Walk-in Customer", contact: "9999999999" }, theme: { color: "#10b981" }
        };
        new (window as any).Razorpay(options).open();
      };
      document.body.appendChild(script);
    }
  };

  const generateUpiQr = (amount: number) => `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(`upi://pay?pa=${hotelInfo?.upiId || "restaurant@upi"}&pn=${encodeURIComponent(hotelInfo?.name || "Hotel")}&am=${amount}`)}`;

  const printBill = () => {
    const billWindow = window.open('', '_blank');
    if (!billWindow) return;
    let qrHtml = "";
    if (successOrder.onlineAmt > 0) {
      qrHtml = `<div style="text-align:center; border-top: 1px dashed #000; padding-top: 15px; margin-top: 15px;"><p style="font-size: 14px; font-weight: bold; margin-bottom: 5px;">Scan to Pay Online</p><img src="${generateUpiQr(successOrder.onlineAmt)}" width="150" height="150" style="display:block; margin: 0 auto;" /><p style="font-size: 16px; font-weight: 900; margin-top: 5px;">Amount: Rs.${successOrder.onlineAmt}</p></div>`;
    }

    const html = `<html><head><title>Receipt - ${successOrder.id}</title><style>body { font-family: monospace; padding: 10px; width: 300px; margin: 0 auto; color: #000; } .center { text-align: center; } h1 { font-size: 20px; margin: 0 0 5px 0; } .dashed { border-bottom: 1px dashed #000; margin: 10px 0; } table { width: 100%; font-size: 12px; } td { padding: 4px 0; } .right { text-align: right; } .bold { font-weight: bold; }</style></head><body><div class="center"><h1>${hotelInfo?.name || "RESTAURANT"}</h1><p style="font-size:12px; margin:0;">TAX INVOICE</p><p style="font-size:10px; margin:5px 0;">Order: #${successOrder.id.substring(successOrder.id.length - 6).toUpperCase()}</p></div><div class="dashed"></div><table>${cartArray.map((c: any) => `<tr><td style="width: 30px;" class="bold">${c.quantity}x</td><td>${c.item.name}</td><td class="right">Rs.${c.item.price * c.quantity}</td></tr>`).join('')}</table><div class="dashed"></div><table><tr><td class="bold">Subtotal</td><td class="right bold">Rs.${successOrder.totalAmount - tax}</td></tr><tr><td class="bold">Taxes</td><td class="right bold">Rs.${tax}</td></tr><tr><td class="bold" style="font-size:16px;">TOTAL</td><td class="right bold" style="font-size:16px;">Rs.${successOrder.totalAmount}</td></tr></table><div class="dashed"></div><p style="font-size:12px; margin:2px 0;">Payment: ${successOrder.paymentMethod}</p><p style="font-size:12px; margin:2px 0;">Status: ${successOrder.paymentStatus === 'COMPLETED' ? 'PAID' : 'PENDING'}</p>${successOrder.isSplitPayment ? `<p style="font-size:10px; margin:2px 0;">Cash: Rs.${successOrder.cashAmt} | Online: Rs.${successOrder.onlineAmt}</p>` : ''}${qrHtml}<div class="center" style="margin-top:20px; font-size:12px;">Thank You!</div><script>window.onload = () => { setTimeout(() => { window.print(); }, 500); }</script></body></html>`;
    billWindow.document.write(html); billWindow.document.close();
  };

  const activeItems = itemsCache[activeCategoryId] || [];
  const displayItems = searchQuery ? activeItems.filter((i:any) => i.name.toLowerCase().includes(searchQuery.toLowerCase())) : activeItems;
  const onlineSplitAmt = grandTotal - Number(splitCash || 0);

  return (
    <div className="flex h-[100dvh] w-full bg-slate-100 overflow-hidden font-sans selection:bg-emerald-200">
      <Toaster position="top-center" toastOptions={{ duration: 2500 }} />

      {/* RECENT TRANSACTIONS MODAL */}
      {txModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-end animate-fade-in" onClick={() => setTxModal(false)}>
          <div className="bg-white h-full w-[450px] shadow-2xl flex flex-col animate-slide-left" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-900 text-white shrink-0">
              <h2 className="font-black text-xl flex items-center gap-2"><History size={20}/> Transactions</h2>
              <button onClick={() => setTxModal(false)} className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center hover:bg-slate-700 transition-all"><X size={16}/></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar bg-slate-50">
              {recentOrders.map(order => (
                <div key={order.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-black text-slate-800">#{order.id.substring(order.id.length - 6).toUpperCase()}</span>
                    <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded ${order.status === 'COMPLETED' ? 'bg-slate-100 text-slate-500' : 'bg-amber-100 text-amber-700'}`}>
                      KDS: {order.status}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-end border-t border-slate-100 pt-3 mt-3">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{order.paymentMethod}</span>
                        <span className="text-[9px] font-black text-slate-300">{formatIST(order.createdAt, true)}</span>
                      </div>
                      <span className="text-xl font-black text-slate-900">₹{order.totalAmount}</span>
                    </div>
                    
                    {order.paymentStatus === "PENDING" ? (
                       <button onClick={() => confirmManualPayment(order.id)} className="bg-emerald-100 hover:bg-emerald-200 text-emerald-700 px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest active:scale-95 transition-all shadow-sm border border-emerald-200">
                          Verify Payment
                       </button>
                    ) : (
                       <span className="bg-emerald-500 text-white px-3 py-1.5 rounded text-[10px] font-black uppercase tracking-widest flex items-center gap-1 shadow-sm">
                         <CheckCircle2 size={12}/> PAID
                       </span>
                    )}
                  </div>
                </div>
              ))}
              {hasMoreTx && (
                <button onClick={() => { setTxPage(p => p + 1); fetchTransactions(txPage + 1); }} disabled={isLoadingTx} className="w-full py-3 mt-4 bg-white border border-slate-200 rounded-xl text-emerald-600 font-black text-xs uppercase tracking-widest hover:bg-slate-50 active:scale-95 disabled:opacity-50 transition-all shadow-sm">
                  {isLoadingTx ? "Loading..." : "Load More Transactions"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CHECKOUT & SPLIT PAYMENT MODAL */}
      {checkoutModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[50] flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col animate-slide-up">
             <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
               {/* 🚨 ADDED CLEAR BACK BUTTON FOR CASHIER */}
               <button onClick={() => setCheckoutModal(false)} className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border border-slate-200 hover:bg-slate-100 shadow-sm active:scale-95 transition-all">
                  <ArrowLeft size={14}/> Back
               </button>
               <h2 className="font-black text-xl text-slate-900">Payment Collection</h2>
               <button onClick={() => setCheckoutModal(false)} className="w-8 h-8 bg-white border border-slate-200 rounded-full flex items-center justify-center hover:bg-slate-100 text-slate-400"><X size={16}/></button>
             </div>
             
             <div className="flex flex-row">
                <div className="flex-1 p-8 border-r border-slate-100">
                  <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-1">Total Due</p>
                  <p className="text-5xl font-black text-emerald-600 tracking-tight mb-8">₹{grandTotal}</p>

                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <button onClick={() => setPaymentMode("CASH")} className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 font-black transition-all ${paymentMode === "CASH" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-500"}`}><Banknote size={24}/> Full Cash</button>
                    <button onClick={() => setPaymentMode("UPI")} className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 font-black transition-all ${paymentMode === "UPI" ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-slate-200 text-slate-500"}`}><QrCode size={24}/> Bill QR (UPI)</button>
                    <button onClick={() => setPaymentMode("RAZORPAY")} className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 font-black transition-all ${paymentMode === "RAZORPAY" ? "border-blue-500 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-500"}`}><CreditCard size={24}/> Razorpay</button>
                    <button onClick={() => setPaymentMode("SPLIT")} className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 font-black transition-all ${paymentMode === "SPLIT" ? "border-amber-500 bg-amber-50 text-amber-700" : "border-slate-200 text-slate-500"}`}><DivideSquare size={24}/> Split Bill</button>
                  </div>
                </div>

                <div className="flex-1 p-8 bg-slate-50 flex flex-col justify-center items-center">
                  {(paymentMode === "UPI" || paymentMode === "SPLIT") && (
                    <div className="w-full animate-fade-in flex flex-col items-center">
                      {paymentMode === "SPLIT" && (
                        <div className="w-full bg-white p-4 rounded-xl border border-slate-200 mb-6 flex gap-4">
                          <div className="flex-1">
                            <label className="text-[10px] font-black uppercase text-amber-600 block mb-1">Cash Received</label>
                            <input type="number" placeholder="0" value={splitCash} onChange={(e) => setSplitCash(e.target.value ? Number(e.target.value) : "")} className="w-full bg-amber-50 text-xl font-black p-2 rounded-lg border border-amber-200 outline-none" />
                          </div>
                          <div className="flex-1">
                            <label className="text-[10px] font-black uppercase text-indigo-600 block mb-1">Online Due</label>
                            <div className="w-full bg-indigo-50 text-xl font-black p-2 rounded-lg border border-indigo-200 text-indigo-700">₹{onlineSplitAmt}</div>
                          </div>
                        </div>
                      )}
                      <div className="text-center">
                         <QrCode size={48} className="text-indigo-500 mx-auto mb-4"/>
                         <h3 className="text-xl font-black text-slate-900 mb-2">Print & Scan</h3>
                         <p className="text-sm font-bold text-slate-500 mb-6 max-w-xs mx-auto">Bill will print with QR. Verify payment later in the History tab!</p>
                      </div>
                    </div>
                  )}

                  {paymentMode === "RAZORPAY" && (
                    <div className="text-center animate-fade-in">
                       <CreditCard size={48} className="text-blue-500 mx-auto mb-4"/>
                       <h3 className="text-xl font-black text-slate-900 mb-2">Razorpay Gateway</h3>
                       <p className="text-sm font-bold text-slate-500 mb-6 max-w-xs mx-auto">Screen popup for instant payment confirmation.</p>
                    </div>
                  )}

                  <button 
                    onClick={handlePaymentClick}
                    disabled={paymentMode === "SPLIT" && (!splitCash || Number(splitCash) >= grandTotal)}
                    className="w-full mt-auto bg-slate-900 text-white font-black py-5 rounded-2xl text-[15px] uppercase tracking-widest active:scale-95 transition-all shadow-xl disabled:opacity-50"
                  >
                    {paymentMode === "CASH" ? "Complete Cash Order ✓" : (paymentMode === "RAZORPAY" ? "Open Razorpay Gateway" : "Generate Printed Bill ➔")}
                  </button>
                </div>
             </div>
          </div>
        </div>
      )}

      {/* 🚨 SLEEK, NON-BLOCKING SUCCESS MODAL */}
      {successOrder && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[70] flex items-end justify-center p-4 sm:p-8 animate-fade-in" onClick={() => { setCart({}); setSuccessOrder(null); setSplitCash(""); }}>
          <div className="bg-white rounded-[2rem] w-full max-w-md p-6 shadow-2xl flex flex-col items-center text-center animate-slide-up" onClick={e => e.stopPropagation()}>
             <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-4">
                <CheckCircle2 size={40} className="text-emerald-500" />
             </div>
             <h2 className="text-3xl font-black text-slate-900 mb-1">Order Saved!</h2>
             <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-8">Amount: ₹{successOrder.totalAmount}</p>

             <div className="w-full flex flex-col gap-3">
               <button onClick={printBill} className="w-full bg-slate-900 text-white font-black py-4 rounded-xl uppercase tracking-widest shadow-lg active:scale-95 transition-all flex justify-center items-center gap-2">
                 <Printer size={18}/> Print Bill
               </button>
               <button onClick={() => { setCart({}); setSuccessOrder(null); setSplitCash(""); }} className="w-full bg-white border border-slate-200 text-slate-700 font-black py-4 rounded-xl uppercase tracking-widest hover:bg-slate-50 active:scale-95 transition-all">
                 Next Customer ➔
               </button>
             </div>
          </div>
        </div>
      )}

      {/* POS 3-COLUMN UI */}
      <div className="w-[80px] lg:w-[250px] bg-white border-r border-slate-200 flex flex-col z-10 shadow-sm">
        <div className="p-4 lg:p-6 bg-slate-900 text-white flex flex-col lg:flex-row justify-between items-center gap-2">
          
          <div className="flex items-center gap-4">
             <h1 className="hidden lg:block text-xl font-black tracking-tight leading-tight">{hotelInfo?.name || "POS"}</h1>
             <div className="hidden lg:flex bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700 flex-col items-center">
                <span className="text-[8px] font-bold text-emerald-400 uppercase tracking-widest mb-0.5">Drawer Balance</span>
                <span className="text-sm font-black text-white leading-none">₹{todayKioskRevenue}</span>
             </div>
          </div>
          
          <div className="flex gap-2">
            <button onClick={() => router.push(`/kiosk/${hotelId}/settings`)} className="w-10 h-10 lg:w-8 lg:h-8 bg-slate-800 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700 transition-all border border-slate-700">
              <Settings size={14}/>
            </button>
           <button onClick={openTransactions} className="w-10 h-10 lg:w-auto lg:px-3 lg:h-8 bg-slate-800 rounded-lg flex items-center justify-center gap-2 text-emerald-400 hover:bg-slate-700 transition-all border border-slate-700 shadow-[0_0_15px_rgba(52,211,153,0.1)]">
              <History size={16}/> <span className="hidden lg:block text-[10px] font-black uppercase tracking-widest">History</span>
            </button>
          </div>

        </div>
        <div className="flex-1 overflow-y-auto p-2 lg:p-3 space-y-2 custom-scrollbar">
          {categories?.map((c: any) => (
            <button key={c.id} onClick={() => setActiveCategoryId(c.id)} className={`w-full text-center lg:text-left p-3 lg:px-5 lg:py-4 rounded-xl font-black transition-all ${activeCategoryId === c.id ? 'bg-emerald-100 text-emerald-700 shadow-inner' : 'bg-white text-slate-600 hover:bg-slate-50'}`}>
              <span className="hidden lg:block text-lg">{c.name}</span>
              <span className="lg:hidden text-xs">{c.name.substring(0,3)}..</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col bg-[#f8faf9] relative">
        <div className="p-4 bg-white border-b border-slate-200 shadow-sm flex gap-4 sticky top-0 z-10">
          <div className="relative flex-1 max-w-xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" placeholder="Search..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-slate-100 rounded-2xl py-3 pl-12 pr-6 text-base font-black outline-none focus:ring-2 focus:ring-emerald-500/50" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4 lg:p-6 custom-scrollbar">
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {displayItems.map((item: any) => (
              <div key={item.id} onClick={() => addToCart(item)} className="bg-white p-3 rounded-2xl shadow-sm border border-slate-200 flex flex-col cursor-pointer active:scale-95 transition-all">
                <div className="w-full aspect-[4/3] rounded-xl bg-slate-100 overflow-hidden relative mb-3">
                  {item.imageUrl ? <img src={item.imageUrl} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center opacity-10">🍽️</div>}
                  <div className="absolute top-2 left-2 bg-white/90 p-1 rounded shadow-sm">{item.isVeg ? <VegMark /> : <NonVegMark />}</div>
                </div>
                <div className="flex-1 flex flex-col justify-between">
                  <h3 className="font-black text-[14px] leading-tight text-slate-800 line-clamp-2">{item.name}</h3>
                  <div className="flex items-center justify-between mt-3">
                    <span className="font-black text-lg text-emerald-600">₹{item.price}</span>
                    {cart[item.id] && <span className="bg-slate-900 text-white font-black px-2 py-0.5 rounded text-xs">{cart[item.id].quantity}x</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="w-[300px] lg:w-[400px] bg-white border-l border-slate-200 flex flex-col z-20 shadow-[-10px_0_30px_rgba(0,0,0,0.03)]">
        <div className="p-4 lg:p-6 bg-white border-b border-slate-100 flex justify-between items-center">
          <h2 className="text-xl lg:text-2xl font-black text-slate-900 flex items-center gap-2"><ShoppingCart /> Bill</h2>
          <button onClick={() => setCart({})} className="text-rose-500 font-bold text-[10px] uppercase tracking-widest bg-rose-50 px-3 py-1.5 rounded-lg">Clear</button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 custom-scrollbar">
          {totalItems === 0 ? (
            <div className="h-full flex flex-col items-center justify-center opacity-40">
              <ShoppingCart size={40} className="mb-2" />
              <p className="font-black text-sm">Cart is empty</p>
            </div>
          ) : (
            cartArray.map((c: any) => (
              <div key={c.item.id} className="bg-white p-2 lg:p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                <div className="flex-1 pr-2">
                  <p className="font-black text-[11px] lg:text-sm text-slate-800 line-clamp-1">{c.item.name}</p>
                  <p className="text-emerald-600 font-bold text-xs">₹{c.item.price}</p>
                </div>
                <div className="flex items-center bg-slate-100 rounded-lg border border-slate-200 h-8 lg:h-10">
                  <button onClick={(e) => { e.stopPropagation(); removeFromCart(c.item.id); }} className="px-3 lg:px-4 font-black text-lg active:bg-slate-200">−</button>
                  <span className="w-6 lg:w-8 text-center font-black bg-white h-full flex items-center justify-center border-x text-sm">{c.quantity}</span>
                  <button onClick={(e) => { e.stopPropagation(); addToCart(c.item); }} className="px-3 lg:px-4 font-black text-lg active:bg-slate-200">+</button>
                </div>
              </div>
            ))
          )}
        </div>
        <div className="p-4 lg:p-6 bg-white border-t border-slate-200 shadow-xl">
          <div className="flex justify-between text-sm lg:text-base font-bold text-slate-500 mb-1"><span>Subtotal</span><span>₹{cartSubtotal}</span></div>
          <div className="flex justify-between text-[11px] lg:text-sm font-bold text-slate-400 mb-4 pb-4 border-b border-slate-100"><span>Taxes (5%)</span><span>₹{tax}</span></div>
          <div className="flex justify-between text-2xl lg:text-3xl font-black text-slate-900 mb-6"><span>Total</span><span className="text-emerald-600">₹{grandTotal}</span></div>
          <button disabled={totalItems === 0} onClick={() => setCheckoutModal(true)} className="w-full bg-emerald-600 text-white font-black py-4 lg:py-5 rounded-2xl text-[13px] lg:text-xl uppercase tracking-widest active:scale-95 disabled:opacity-50 transition-all shadow-[0_5px_15px_rgba(16,185,129,0.3)]">
            Collect Payment ➔
          </button>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .animate-fade-in { animation: fadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-slide-up { animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-slide-left { animation: slideLeft 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes slideLeft { from { transform: translateX(100%); } to { transform: translateX(0); } }
      `}} />
    </div>
  );
}