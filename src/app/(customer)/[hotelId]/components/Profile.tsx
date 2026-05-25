"use client";
import React, { useState } from "react";
import {
  User,
  Receipt,
  RefreshCw,
  ChevronRight,
  Printer,
  ShoppingBag,
  Clock,
  Package,
  RotateCcw,
} from "lucide-react";
import toast from "react-hot-toast";

/* ─────────────────────────────────────────────────────────────
   TYPES
───────────────────────────────────────────────────────────── */
interface ProfileProps {
  customer:        any;
  customerStats:   any;           // { visits, spent }
  pastOrders:      any[];         // order.items[] = { id, quantity, price, menuItem:{} }
  refreshOrders:   () => void;
  isFetchingMore:  boolean;
  hasMoreOrders:   boolean;
  loadMoreOrders:  () => void;
  comboDeals:      any[];
  cart:            any;
  setCart:         any;
  addToCart:       any;
  setActiveTab:    (tab: string) => void;
  getDisplayPrice: (item: any, isCombo: boolean) => number;
  hotelInfo:       any;
  tableNumber:     any;
}

/* ─────────────────────────────────────────────────────────────
   ADVANCED BILL PRINTER
   Now accepts exact computedData from the UI so it never calculates 
   incorrectly. It prints exactly what is shown on screen.
───────────────────────────────────────────────────────────── */
function printBill(order: any, hotelInfo: any, tableNumber: any, customer: any, computedData: any) {
  const win = window.open("", "_blank", "width=420,height=720");
  if (!win) { toast.error("Allow popups to print the bill."); return; }

  /* ── meta ── */
  const shortId  = order.id ? `#${order.id.slice(-8).toUpperCase()}` : "#—";
  const dateStr  = order.createdAt
    ? new Date(order.createdAt).toLocaleString("en-IN", {
        day: "2-digit", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit", hour12: true,
      })
    : new Date().toLocaleString("en-IN", {
        day: "2-digit", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit", hour12: true,
      });

  const payLabel =
    order.paymentMethod === "CASH" ? "Cash on Table" :
    order.paymentMethod === "UPI"  ? "UPI / Online"  :
    order.paymentMethod            ? order.paymentMethod : "—";

  /* ── item rows HTML ── */
  const itemRowsHtml = computedData.items.map((oi: any) => {
    const isCombo  = oi.isCombo;
    const name     = oi.menuItem?.name ?? "Item";
    const qty      = oi.quantity ?? 1;
    const unit     = oi.actualPrice ?? 0;
    const line     = unit * qty;
    const vegDot   = oi.menuItem?.isVeg
      ? `<span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#16a34a;margin-right:4px;vertical-align:middle;"></span>`
      : `<span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#dc2626;margin-right:4px;vertical-align:middle;"></span>`;
    const comboBadge = isCombo
      ? `<span style="font-size:7px;background:#ede9fe;color:#7c3aed;padding:1px 4px;border-radius:3px;margin-left:4px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;">Combo</span>`
      : "";
    let addons = "";
    if (isCombo && oi.menuItem?.promotionText) {
      addons = `<div style="font-size:9px;color:#888;padding-left:11px;margin-top:1px;">+ ${oi.menuItem.promotionText.replace("Includes: ", "")}</div>`;
    }
    return `
      <tr>
        <td style="padding:5px 0;vertical-align:top;width:52%;line-height:1.35;">
          ${vegDot}${name}${comboBadge}
          ${addons}
        </td>
        <td style="padding:5px 0;text-align:center;vertical-align:top;width:10%;">${qty}</td>
        <td style="padding:5px 0;text-align:right;vertical-align:top;width:19%;">₹${unit.toFixed(2)}</td>
        <td style="padding:5px 0;text-align:right;vertical-align:top;width:19%;font-weight:700;">₹${line.toFixed(2)}</td>
      </tr>`;
  }).join("");

  /* ── tax & discount HTML ── */
  const taxRowsHtml = computedData.taxes.map((t: any) =>
    `<div style="display:flex;justify-content:space-between;font-size:11px;color:#555;margin-bottom:5px;">
      <span>${t.name} (${t.rate}%)</span><span>₹${t.amount.toFixed(2)}</span>
    </div>`
  ).join("");

  const discountHtml = computedData.discount > 0
    ? `<div style="display:flex;justify-content:space-between;font-size:11px;color:#059669;font-weight:700;margin-bottom:5px;">
        <span>Special Discount</span><span>-₹${computedData.discount.toFixed(2)}</span>
      </div>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>Bill – ${hotelInfo?.name ?? "Restaurant"}</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{
      font-family:'Courier New',Courier,monospace;
      font-size:12px;color:#111;background:#fff;
      max-width:320px;margin:0 auto;padding:20px 14px 28px;
    }
    .dashes{border-top:1px dashed #bbb;margin:10px 0}
    .solid {border-top:2px solid #111;margin:8px 0}
    table{width:100%;border-collapse:collapse}
    th{
      font-size:9px;font-weight:900;letter-spacing:.14em;
      text-transform:uppercase;color:#888;
      padding:3px 0;border-bottom:1px solid #ddd;text-align:left;
    }
    th.r{text-align:right}
    th.c{text-align:center}
    @media print{body{max-width:100%;padding:0}}
  </style>
</head>
<body>

  <!-- HEADER -->
  <div style="text-align:center;margin-bottom:4px;">
    <div style="font-size:20px;font-weight:900;text-transform:uppercase;letter-spacing:.05em;">${hotelInfo?.name ?? "RESTAURANT"}</div>
    ${hotelInfo?.address ? `<div style="font-size:10px;color:#555;margin-top:2px;">${hotelInfo.address}</div>` : ""}
    ${hotelInfo?.phone   ? `<div style="font-size:10px;color:#555;">📞 ${hotelInfo.phone}</div>` : ""}
    ${hotelInfo?.gstin   ? `<div style="font-size:10px;color:#555;">GSTIN: ${hotelInfo.gstin}</div>` : ""}
  </div>

  <div style="text-align:center;margin:6px 0;">
    <span style="background:#111;color:#fff;font-size:9px;font-weight:900;letter-spacing:.15em;text-transform:uppercase;padding:3px 12px;border-radius:20px;">TAX INVOICE</span>
  </div>

  <div class="dashes"></div>

  <!-- ORDER META -->
  <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;">
    <span style="color:#888;">Order ID</span>
    <strong>${shortId}</strong>
  </div>
  <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;">
    <span style="color:#888;">Date &amp; Time</span>
    <strong>${dateStr}</strong>
  </div>
  <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;">
    <span style="color:#888;">Table</span>
    <strong>${tableNumber ?? "—"}</strong>
  </div>
  <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;">
    <span style="color:#888;">Customer</span>
    <strong>${customer?.name ?? "Guest"}</strong>
  </div>
  ${customer?.phone ? `
  <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;">
    <span style="color:#888;">Phone</span>
    <strong>${customer.phone}</strong>
  </div>` : ""}
  <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;">
    <span style="color:#888;">Payment</span>
    <strong>${payLabel}</strong>
  </div>
  ${order.status ? `
  <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;">
    <span style="color:#888;">Status</span>
    <strong>${order.status}</strong>
  </div>` : ""}

  <div class="dashes"></div>

  <!-- ITEMS TABLE -->
  <div style="font-size:9px;font-weight:900;letter-spacing:.16em;text-transform:uppercase;color:#888;margin-bottom:4px;">Items Ordered</div>
  <table>
    <thead>
      <tr>
        <th>Item</th>
        <th class="c">Qty</th>
        <th class="r">Rate</th>
        <th class="r">Amt</th>
      </tr>
    </thead>
    <tbody style="font-size:11px;">
      ${itemRowsHtml || `<tr><td colspan="4" style="text-align:center;color:#aaa;padding:8px 0;">No items</td></tr>`}
    </tbody>
  </table>

  <div class="dashes"></div>

  <!-- BILL SUMMARY -->
  <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:6px;">
    <span>Item Total</span><span>₹${computedData.subtotal.toFixed(2)}</span>
  </div>
  ${taxRowsHtml}
  ${discountHtml}

  <div class="solid"></div>

  <div style="display:flex;justify-content:space-between;font-size:16px;font-weight:900;margin-bottom:6px;">
    <span>GRAND TOTAL</span><span>₹${computedData.grandTotal.toFixed(2)}</span>
  </div>

  <!-- PAYMENT PILL -->
  <div style="text-align:center;margin-top:6px;">
    <span style="display:inline-block;background:#ecfdf5;border:1px solid #6ee7b7;color:#065f46;font-size:10px;font-weight:900;letter-spacing:.08em;padding:4px 14px;border-radius:20px;">
      💳 ${payLabel}
    </span>
  </div>

  <div class="dashes"></div>

  <!-- FOOTER -->
  <div style="text-align:center;font-size:11px;color:#666;line-height:1.8;">
    <div>Thank you for dining with us!</div>
    <div>Please visit again 🙏</div>
    <div style="margin-top:4px;font-size:9px;color:#bbb;letter-spacing:.1em;">Powered by Fastnorder</div>
  </div>

  <script>window.onload = () => { setTimeout(() => window.print(), 400); }</script>
</body>
</html>`;

  win.document.write(html);
  win.document.close();
}

/* ─────────────────────────────────────────────────────────────
   HELPERS
───────────────────────────────────────────────────────────── */
function statusPill(status: string) {
  const s = status?.toUpperCase();
  if (s === "COMPLETED" || s === "DELIVERED")
    return "text-emerald-700 bg-emerald-50 border-emerald-200";
  if (s === "PENDING" || s === "PREPARING")
    return "text-amber-700 bg-amber-50 border-amber-200";
  if (s === "CANCELLED")
    return "text-rose-700 bg-rose-50 border-rose-200";
  return "text-slate-500 bg-slate-50 border-slate-200";
}

function fmtDate(d: string) {
  if (!d) return "—";
  return new Date(d).toLocaleString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

/* ─────────────────────────────────────────────────────────────
   COMPONENT
───────────────────────────────────────────────────────────── */
export default function Profile({
  customer,
  customerStats,
  pastOrders,
  refreshOrders,
  isFetchingMore,
  hasMoreOrders,
  loadMoreOrders,
  comboDeals,
  cart,
  setCart,
  addToCart,
  setActiveTab,
  getDisplayPrice,
  hotelInfo,
  tableNumber,
}: ProfileProps) {

  const [expandedId, setExpandedId] = useState<string | null>(null);

  /* stats from customerStats — shape: { visits, spent } */
  const visits = customerStats?.visits ?? customerStats?.streakVisits ?? 0;
  const spent  = customerStats?.spent  ?? customerStats?.totalSpent   ?? 0;

  /* reorder handler — same logic as the old MenuScreen PAST_ORDERS tab */
  const handleReorder = (order: any) => {
    let hasMissingCombos = false;
    let itemsAdded       = false;

    if (typeof setCart === "function") {
      const newCart = { ...(cart || {}) };
      (order.items || []).forEach((oi: any) => {
        if (!oi.menuItem?.isAvailable) return;
        const isCombo  = oi.menuItem?.promotionLabel === "Combo Deal";
        if (isCombo && !comboDeals?.some((c: any) => c.id === oi.menuItem.id)) {
          hasMissingCombos = true; return;
        }
        itemsAdded = true;
        const key  = isCombo ? `${oi.menuItem.id}_combo` : oi.menuItem.id;
        newCart[key] = {
          item:         oi.menuItem,
          isComboContext: isCombo,
          pricePaid:    getDisplayPrice(oi.menuItem, isCombo),
          quantity:    (newCart[key]?.quantity || 0) + (oi.quantity ?? 1),
        };
      });
      setCart(newCart);
    } else {
      (order.items || []).forEach((oi: any) => {
        if (!oi.menuItem?.isAvailable) return;
        const isCombo = oi.menuItem?.promotionLabel === "Combo Deal";
        if (isCombo && !comboDeals?.some((c: any) => c.id === oi.menuItem.id)) {
          hasMissingCombos = true; return;
        }
        itemsAdded = true;
        for (let i = 0; i < (oi.quantity ?? 1); i++) addToCart(oi.menuItem, isCombo);
      });
    }

    if (hasMissingCombos)  toast.error("Some combos are no longer active.", { duration: 4000 });
    else if (itemsAdded)   toast.success("Items added to cart!");
    else                   toast.error("No active items to reorder.");
    setActiveTab("MENU");
  };

  return (
    <div className="flex flex-col gap-3 px-3 pt-3 pb-32 animate-fade-in">

      {/* ── PROFILE CARD ── */}
      <div className="bg-gradient-to-br from-emerald-800 to-slate-900 rounded-2xl p-4 relative overflow-hidden shadow-lg">
        <div className="absolute -top-6 -right-6 w-28 h-28 bg-emerald-400/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center gap-3">
          {/* Avatar */}
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-md border-2 border-white/15 shrink-0 text-white font-black text-lg">
            {customer?.name ? customer.name.charAt(0).toUpperCase() : <User size={20} />}
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-[8px] font-black uppercase tracking-[.22em] text-emerald-300 mb-0.5">Welcome Back</p>
            <h2 className="text-[15px] font-black text-white leading-tight truncate">
              {customer?.name || "Guest"}
            </h2>
            {customer?.phone && (
              <p className="text-[9px] font-bold text-slate-300 mt-0.5">{customer.phone}</p>
            )}
          </div>

          {/* Refresh */}
          <button
            onClick={refreshOrders}
            disabled={isFetchingMore}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center border border-white/10 active:scale-90 transition-all shrink-0"
          >
            <RefreshCw size={14} className={`text-white ${isFetchingMore ? "animate-spin" : ""}`} />
          </button>
        </div>

        {/* Stats — only visits + spent, correctly sourced */}
        <div className="relative z-10 mt-3 grid grid-cols-2 gap-2">
          {[
            { label: "All-Time Visits", value: visits,    emoji: "⭐" },
            { label: "All-Time Spent",  value: `₹${spent}`, emoji: "💰" },
          ].map((s) => (
            <div key={s.label} className="bg-white/10 border border-white/10 rounded-xl p-2.5 text-center">
              <p className="text-base leading-none">{s.emoji}</p>
              <p className="text-[14px] font-black text-white mt-1.5 leading-none">{s.value}</p>
              <p className="text-[8px] font-bold text-slate-300 mt-0.5 uppercase tracking-widest">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── ORDER HISTORY HEADER ── */}
      <div className="flex items-center justify-between px-0.5 mt-1">
        <h3 className="text-[10px] font-black text-slate-600 uppercase tracking-widest flex items-center gap-1.5">
          <Receipt size={12} className="text-emerald-500" />
          Past Orders
        </h3>
        {pastOrders?.length > 0 && (
          <span className="text-[8px] font-black text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
            {pastOrders.length} orders
          </span>
        )}
      </div>

      {/* ── SHIMMER ── */}
      {isFetchingMore && (!pastOrders || pastOrders.length === 0) && (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-[1.25rem] border border-slate-100 p-4 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-100 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-slate-100 rounded-full w-2/3" />
                  <div className="h-2.5 bg-slate-100 rounded-full w-1/3" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── EMPTY STATE ── */}
      {(!pastOrders || pastOrders.length === 0) && !isFetchingMore && (
        <div className="bg-white rounded-[1.25rem] border border-slate-100 shadow-sm p-8 flex flex-col items-center text-center">
          <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center mb-3 border border-slate-100">
            <ShoppingBag size={22} className="text-slate-300" />
          </div>
          <h4 className="text-sm font-black text-slate-700 mb-1">No orders yet</h4>
          <p className="text-[9px] font-bold text-slate-400 max-w-[170px] leading-relaxed">
            Your past orders will appear here.
          </p>
          <button
            onClick={() => setActiveTab("MENU")}
            className="mt-4 bg-emerald-600 text-white text-[9px] font-black uppercase tracking-widest px-5 py-2.5 rounded-xl active:scale-95 transition-all shadow-sm"
          >
            Browse Menu
          </button>
        </div>
      )}

      {/* ── ORDER CARDS ── */}
      <div className="space-y-2.5">
        {pastOrders?.map((order: any) => {
          const isExpanded = expandedId === order.id;
          const shortId    = order.id ? `#${order.id.slice(-8).toUpperCase()}` : "#—";

          /* items array: [{ id, quantity, price, menuItem: { id, name, isVeg, promotionLabel, promotionText } }] */
          const orderItems: any[] = Array.isArray(order.items) ? order.items : [];

          /* preview: first 2 item names */
          const preview = orderItems
            .slice(0, 2)
            .map((oi: any) => oi.menuItem?.name ?? "Item")
            .join(", ") + (orderItems.length > 2 ? ` +${orderItems.length - 2} more` : "");

          /* bill-eligible: completed or payment done */
          const canPrint =
            order.status === "COMPLETED" ||
            order.status === "DELIVERED"  ||
            order.paymentStatus === "COMPLETED";

          return (
            <div
              key={order.id}
              className="bg-white rounded-[1.25rem] border border-slate-100 shadow-sm overflow-hidden"
            >
              {/* ── Card header – tap to expand ── */}
              <button
                type="button"
                onClick={() => setExpandedId(isExpanded ? null : order.id)}
                className="w-full p-3.5 flex items-center gap-3 text-left active:bg-slate-50 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                  <Package size={16} className="text-emerald-500" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-black text-slate-900">{shortId}</span>
                    {order.status && (
                      <span className={`text-[7px] font-black uppercase tracking-widest border rounded-full px-1.5 py-[2px] ${statusPill(order.status)}`}>
                        {order.status}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <Clock size={8} className="text-slate-400" />
                    <span className="text-[9px] font-bold text-slate-400">{fmtDate(order.createdAt)}</span>
                  </div>
                  {/* item names preview */}
                  <p className="text-[9px] font-bold text-slate-500 mt-0.5 truncate">{preview || "No items"}</p>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="text-[13px] font-black text-slate-900">₹{order.totalAmount}</span>
                  <ChevronRight
                    size={13}
                    className={`text-slate-400 transition-transform duration-200 ${isExpanded ? "rotate-90" : ""}`}
                  />
                </div>
              </button>

             {/* ── Expanded detail panel ── */}
{isExpanded && (() => {

  /* 🚨 ENRICH ITEMS WITH EXACT PRICE LOGIC FOR BOTH UI AND PRINT */
  const enrichedItems = orderItems.map((oi: any) => {
    const isCombo = oi.menuItem?.promotionLabel === "Combo Deal";
    const actualPrice = oi.price ?? getDisplayPrice(oi.menuItem, isCombo) ?? 0;
    return { ...oi, isCombo, actualPrice };
  });

  /* 🚨 SAME CHECKOUTSCREEN PRICE LOGIC */
  const recalculatedSubtotal = enrichedItems.reduce((sum: number, oi: any) => {
    return sum + oi.actualPrice * (oi.quantity ?? 1);
  }, 0);

  /* 🚨 TAX LOGIC */
  let activeTaxes: any[] = [];

  if (hotelInfo?.customTaxes) {
    if (Array.isArray(hotelInfo.customTaxes)) {
      activeTaxes = hotelInfo.customTaxes;
    } else {
      try {
        activeTaxes = JSON.parse(hotelInfo.customTaxes);
      } catch {}
    }
  }

  if (
    (!activeTaxes || activeTaxes.length === 0) &&
    hotelInfo?.taxName
  ) {
    activeTaxes = [{
      name: hotelInfo.taxName,
      rate: hotelInfo.taxPercentage || 5,
    }];
  }

  if (!activeTaxes || activeTaxes.length === 0) {
    activeTaxes = [{ name: "GST", rate: 5 }];
  }

  const taxBreakdown = activeTaxes.map((tax: any) => ({
    ...tax,
    amount: Math.round(
      recalculatedSubtotal *
      (parseFloat(tax.rate || 0) / 100)
    ),
  }));

  const totalTax = taxBreakdown.reduce(
    (s: number, t: any) => s + t.amount,
    0
  );

  /* 🚨 DISCOUNT DETECTION */
  const computedTotal = recalculatedSubtotal + totalTax;
  const totalPaid = Number(order.totalAmount || 0);

  const specialDiscount = Math.max(
    0,
    computedTotal - totalPaid
  );

  /* PRE-PACKAGE THE EXACT UI VALUES SO PRINTBILL DOES NOT RECALCULATE */
  const computedDataForPrint = {
    items: enrichedItems,
    subtotal: recalculatedSubtotal,
    taxes: taxBreakdown,
    discount: specialDiscount,
    grandTotal: totalPaid
  };

  return (
    <div className="border-t border-slate-100 animate-fade-in">

      {/* 🚨 BIG REORDER BUTTON */}
      <div className="p-4 pb-0">
        <button
          type="button"
          onClick={() => handleReorder(order)}
          className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-emerald-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
        >
          <RotateCcw size={14} />
          Reorder These Items
        </button>
      </div>

      {/* ITEMS */}
      <div className="px-4 pt-4 pb-2">
        <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 mb-3">
          Items Ordered
        </p>

        <div className="space-y-3">
          {enrichedItems.map((oi: any, idx: number) => {

            const isCombo = oi.isCombo;
            const actualPrice = oi.actualPrice;
            const qty = oi.quantity ?? 1;

            return (
              <div
                key={oi.id ?? idx}
                className="flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2 flex-1 min-w-0">

                  <span
                    className={`mt-[4px] w-2 h-2 rounded-full shrink-0 ${
                      oi.menuItem?.isVeg
                        ? "bg-emerald-500"
                        : "bg-rose-500"
                    }`}
                  />

                  <div className="min-w-0 flex flex-col">

                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-[10px] font-black text-slate-800 truncate">
                        {oi.menuItem?.name || "Item"}
                      </span>

                      {isCombo && (
                        <span className="text-[7px] bg-purple-100 text-purple-700 px-1 py-[2px] rounded uppercase tracking-widest font-black">
                          Combo
                        </span>
                      )}
                    </div>

                    {isCombo && oi.menuItem?.promotionText && (
                      <p className="text-[8px] text-slate-400 font-bold mt-0.5">
                        + {oi.menuItem.promotionText.replace(
                          "Includes: ",
                          ""
                        )}
                      </p>
                    )}

                    {/* 🚨 SAME CHECKOUTSCREEN PRICE LINE */}
                    <div className="text-[8px] font-black text-slate-400 mt-1">
                      ₹{actualPrice}

                      {isCombo
                        ? " per combo"
                        : " each"}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end shrink-0">
                  <span className="text-[9px] font-black text-slate-400">
                    ×{qty}
                  </span>

                  <span className="text-[11px] font-black text-slate-900 mt-0.5">
                    ₹{(actualPrice * qty).toFixed(2)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 🚨 BILL SUMMARY */}
      <div className="mx-4 mt-3 rounded-2xl border border-slate-100 overflow-hidden bg-slate-50/40">

        <div className="px-4 py-3 border-b border-slate-100 bg-white">
          <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">
            Bill Summary
          </p>
        </div>

        <div className="p-4 space-y-2.5">

          {/* ITEM TOTAL */}
          <div className="flex justify-between text-[11px] font-bold text-slate-600">
            <span>Item Total</span>
            <span>₹{recalculatedSubtotal}</span>
          </div>

          {/* TAXES */}
          {taxBreakdown.map((tax: any, idx: number) => (
            <div
              key={idx}
              className="flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest"
            >
              <span>
                {tax.name} ({tax.rate}%)
              </span>

              <span>
                ₹{tax.amount}
              </span>
            </div>
          ))}

          {/* SPECIAL DISCOUNT */}
          {specialDiscount > 0 && (
            <div className="flex justify-between items-center text-[10px] font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded-xl border border-emerald-100">
              <span>
                Special Discount
              </span>

              <span>
                -₹{specialDiscount}
              </span>
            </div>
          )}

          {/* TO PAY */}
          <div className="pt-2 border-t border-dashed border-slate-200 flex justify-between items-center">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-700">
              To Pay
            </span>

            <span className="text-[20px] font-black text-emerald-600 leading-none">
              ₹{totalPaid}
            </span>
          </div>
        </div>
      </div>

      {/* ACTION BAR */}
      <div className="bg-slate-50 border-t border-slate-100 px-4 py-3 mt-4 flex items-center justify-between gap-3">

        <span className="text-[9px] font-bold text-slate-500">
          {order.paymentMethod === "CASH"
            ? "Cash · Paid at Table"
            : order.paymentMethod === "UPI"
            ? "UPI / Online"
            : order.paymentMethod || ""}
        </span>

        {canPrint ? (
          <button
            type="button"
            onClick={() =>
              printBill(
                order,
                hotelInfo,
                tableNumber,
                customer,
                computedDataForPrint /* 🚨 PASSING THE EXACT UI DATA HERE */
              )
            }
            className="flex items-center gap-1.5 bg-slate-900 text-white text-[9px] font-black uppercase tracking-widest px-3.5 py-2.5 rounded-xl active:scale-95 transition-all shadow-md"
          >
            <Printer size={11} />
            Print Bill
          </button>
        ) : (
          <span className="text-[7px] font-black text-amber-600 bg-amber-50 px-2 py-1.5 rounded border border-amber-100 uppercase tracking-widest text-right leading-snug">
            Pay at counter
            <br />
            for bill
          </span>
        )}
      </div>
    </div>
  );
})()}
            </div>
          );
        })}
      </div>

      {/* ── LOAD MORE ── */}
      {hasMoreOrders && (
        <button
          onClick={loadMoreOrders}
          disabled={isFetchingMore}
          className="w-full py-3 rounded-xl border border-slate-200 bg-white text-[9px] font-black uppercase tracking-widest text-slate-600 flex items-center justify-center gap-2 active:scale-95 transition-all shadow-sm disabled:opacity-50"
        >
          {isFetchingMore
            ? <><RefreshCw size={11} className="animate-spin" /> Loading...</>
            : <>Show More <ChevronRight size={12} /></>}
        </button>
      )}
    </div>
  );
}