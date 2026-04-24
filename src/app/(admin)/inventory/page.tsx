"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

// 🚨 ADDED: Your Golang Backend URL
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function InventoryDashboard() {
  const router = useRouter();
  const [hotelId, setHotelId] = useState<string | null>(null);
  
  const [items, setItems] = useState<any[]>([]);
  const [todaysSpend, setTodaysSpend] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Form State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [formData, setFormData] = useState({
    name: "", category: "Vegetables", customCategory: "", unit: "kg", quantity: "", totalCost: "", supplier: ""
  });

  // Edit Modal State
  const [editingItem, setEditingItem] = useState<any>(null);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.push("/login");
      
      // 🚨 UPDATED: Pointing to Go setup-hotel
      const res = await fetch(`${BACKEND_URL}/api/setup-hotel`, { 
        method: "POST", 
        headers: { "Content-Type": "application/json" }, 
        body: JSON.stringify({ email: session.user.email }) 
      });
      const data = await res.json();
      if (data.hotelId) {
        setHotelId(data.hotelId);
        await fetchInventory(data.hotelId);
      }
    };
    init();
  }, [router]);

  const fetchInventory = async (id: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/inventory?hotelId=${id}`);
      if (res.ok) {
        const data = await res.json();
        // 🚨 FIX: Force items to be an array even if the backend fails
        setItems(Array.isArray(data.items) ? data.items : []);
        setTodaysSpend(data.todaysSpend || 0);
      }
    } catch (error) {
      console.error("Failed to fetch inventory", error);
      setItems([]); // Fallback on error
    } finally {
      setIsLoading(false);
    }
  };
  // --- ACTIONS ---

  const handleAddStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hotelId || !formData.name || !formData.quantity || !formData.totalCost) return;
    setIsSubmitting(true);
    
    const finalCategory = isCustomCategory ? formData.customCategory : formData.category;

    try {
      // 🚨 UPDATED: Pointing to Go inventory POST
      const res = await fetch(`${BACKEND_URL}/api/inventory`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hotelId, ...formData, category: finalCategory })
      });
      if (res.ok) {
        setFormData({ ...formData, name: "", quantity: "", totalCost: "", supplier: "" });
        await fetchInventory(hotelId);
      } else alert("Failed to record stock.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to permanently delete ${name}?`)) return;
    try {
      // 🚨 UPDATED: Pointing to Go inventory DELETE
      await fetch(`${BACKEND_URL}/api/inventory?id=${id}`, { method: "DELETE" });
      await fetchInventory(hotelId!);
    } catch (e) {
      alert("Failed to delete.");
    }
  };

  const handleQuickAdjust = async (id: string, currentStock: number, adjustment: number) => {
    const newStock = Math.max(0, currentStock + adjustment); // Prevent negative stock
    // Optimistic UI update
    setItems(items.map(i => i.id === id ? { ...i, currentStock: newStock } : i));
    
    try {
      // 🚨 UPDATED: Pointing to Go inventory PATCH
      await fetch(`${BACKEND_URL}/api/inventory`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, currentStock: newStock })
      });
    } catch (e) {
      await fetchInventory(hotelId!); // Revert on failure
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      // 🚨 UPDATED: Pointing to Go inventory PATCH
      await fetch(`${BACKEND_URL}/api/inventory`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingItem)
      });
      setEditingItem(null);
      await fetchInventory(hotelId!);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- CALCULATIONS ---
  const totalValuation = items.reduce((sum, item) => {
    const lastPrice = item.logs?.[0]?.unitPrice || 0;
    return sum + (item.currentStock * lastPrice);
  }, 0);

  const filteredItems = items.filter(i => i.name.toLowerCase().includes(searchQuery.toLowerCase()) || i.category.toLowerCase().includes(searchQuery.toLowerCase()));
  const lowStockItems = items.filter(i => i.currentStock <= i.lowStockAlert);

  if (isLoading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-sm font-medium text-slate-500">
      <div className="w-8 h-8 border-2 border-slate-200 border-t-indigo-600 rounded-full animate-spin mb-3"></div>
      Loading store room...
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-20 relative">
      
      {/* --- TOP NAVIGATION --- */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => router.push("/dashboard")} className="text-slate-500 hover:text-indigo-600 text-sm font-bold transition-colors">
              &larr; <span className="hidden sm:inline">Dashboard</span>
            </button>
            <div className="h-6 w-[2px] bg-slate-200"></div>
            <h1 className="text-xl font-black text-slate-800 tracking-tight">Procurement & Store</h1>
          </div>
          
          <div className="flex gap-2 w-full sm:w-auto">
            <div className="flex-1 sm:flex-none bg-rose-50 border border-rose-200 px-4 py-2 rounded-lg text-center">
              <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest">Today's Spend</p>
              <p className="text-sm font-black text-rose-700">₹{todaysSpend}</p>
            </div>
            <div className="flex-1 sm:flex-none bg-indigo-50 border border-indigo-200 px-4 py-2 rounded-lg text-center">
              <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Total Stock Value</p>
              <p className="text-sm font-black text-indigo-700">₹{Math.floor(totalValuation)}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 mt-6 sm:mt-8">
        
        {/* Alerts */}
        {lowStockItems.length > 0 && (
          <div className="mb-6 bg-rose-50 border border-rose-200 rounded-xl p-4 flex gap-3 items-center shadow-sm animate-fade-in">
            <span className="text-xl">⚠️</span>
            <p className="text-sm font-bold text-rose-800">
              Low Stock Warning: <span className="font-medium text-rose-600">{lowStockItems.map(i => i.name).join(", ")}</span>
            </p>
          </div>
        )}

        {/* RESPONSIVE LAYOUT: Stacks on mobile, Side-by-side on large screens */}
        <div className="flex flex-col xl:flex-row gap-6 sm:gap-8 items-start">
          
          {/* LEFT: QUICK RECEIVE FORM */}
          <div className="w-full xl:w-96 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden xl:sticky xl:top-28 shrink-0">
            <div className="bg-slate-900 p-5 text-white">
              <h2 className="text-lg font-black tracking-wide">Quick Receive</h2>
              <p className="text-xs font-medium text-slate-400 mt-1">Log market bills instantly.</p>
            </div>
            
            <form onSubmit={handleAddStock} className="p-5 sm:p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">Item Name</label>
                <input 
                  type="text" required placeholder="e.g. Potato, Chicken" value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-semibold focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5">Category</label>
                  <select 
                    value={isCustomCategory ? "Custom" : formData.category} 
                    onChange={e => {
                      if (e.target.value === "Custom") setIsCustomCategory(true);
                      else { setIsCustomCategory(false); setFormData({...formData, category: e.target.value}); }
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-semibold outline-none"
                  >
                    <option value="Vegetables">Vegetables</option>
                    <option value="Meat/Poultry">Meat/Poultry</option>
                    <option value="Dairy">Dairy</option>
                    <option value="Grocery">Grocery / Spices</option>
                    <option value="Packaging">Packaging</option>
                    <option value="Custom">+ Add Custom...</option>
                  </select>
                  {isCustomCategory && (
                    <input 
                      type="text" required placeholder="Type category..." autoFocus
                      value={formData.customCategory} onChange={e => setFormData({...formData, customCategory: e.target.value})}
                      className="w-full mt-2 bg-indigo-50 border border-indigo-200 rounded-lg px-3 py-2 text-sm font-semibold text-indigo-700 outline-none"
                    />
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5">Unit</label>
                  <select 
                    value={formData.unit} onChange={e => setFormData({...formData, unit: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-semibold outline-none"
                  >
                    <option value="kg">Kilograms (kg)</option>
                    <option value="L">Liters (L)</option>
                    <option value="pcs">Pieces (pcs)</option>
                    <option value="pkt">Packets</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5">Quantity</label>
                  <input 
                    type="number" step="0.01" required placeholder="0.00" value={formData.quantity}
                    onChange={e => setFormData({...formData, quantity: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-black text-emerald-700 outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5">Total Paid (₹)</label>
                  <input 
                    type="number" step="0.01" required placeholder="0.00" value={formData.totalCost}
                    onChange={e => setFormData({...formData, totalCost: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-black text-rose-600 outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <button 
                type="submit" disabled={isSubmitting}
                className="w-full mt-2 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-lg text-sm font-black transition-transform active:scale-95 shadow-md disabled:opacity-50"
              >
                {isSubmitting ? "Saving..." : "Add to Store Room ↓"}
              </button>
            </form>
          </div>

          {/* RIGHT: INVENTORY LEDGER */}
          <div className="flex-1 w-full min-w-0">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              
              {/* Table Header & Search */}
              <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50/50">
                <div>
                  <h2 className="text-lg font-black text-slate-800">Current Stock</h2>
                  <p className="text-xs font-medium text-slate-500">{items.length} Items Tracked</p>
                </div>
                <div className="relative w-full sm:w-64">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">🔍</span>
                  <input 
                    type="text" placeholder="Search items..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>
              
              {/* Responsive Table Wrapper */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-white text-[10px] uppercase tracking-widest text-slate-400 border-b border-slate-100">
                      <th className="p-4 font-black pl-5">Item Details</th>
                      <th className="p-4 font-black text-center">Stock Level</th>
                      <th className="p-4 font-black text-right">Est. Value</th>
                      <th className="p-4 font-black text-right pr-5">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {filteredItems.length === 0 ? (
                      <tr><td colSpan={4} className="p-8 text-center text-sm font-bold text-slate-400">No items found.</td></tr>
                    ) : (
                      filteredItems.map(item => {
                        const isLow = item.currentStock <= item.lowStockAlert;
                        const lastPrice = item.logs?.[0]?.unitPrice || 0;
                        const stockVal = item.currentStock * lastPrice;

                        return (
                          <tr key={item.id} className="hover:bg-slate-50 transition-colors group">
                            <td className="p-4 pl-5">
                              <p className="font-bold text-slate-900 text-sm">{item.name}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="bg-slate-100 px-1.5 py-0.5 rounded text-[10px] font-semibold text-slate-500">{item.category}</span>
                                {lastPrice > 0 && <span className="text-[10px] text-slate-400 font-medium">Last: ₹{lastPrice.toFixed(2)}/{item.unit}</span>}
                              </div>
                            </td>
                            
                            {/* Quick Adjuster */}
                            <td className="p-4 text-center">
                              <div className={`inline-flex items-center gap-3 px-3 py-1.5 rounded-lg border ${isLow ? 'bg-rose-50 border-rose-200' : 'bg-white border-slate-200 shadow-sm'}`}>
                                <button onClick={() => handleQuickAdjust(item.id, item.currentStock, -1)} className="text-slate-400 hover:text-rose-600 font-black px-1">-</button>
                                <span className={`text-sm font-black w-12 text-center ${isLow ? 'text-rose-700' : 'text-slate-800'}`}>
                                  {item.currentStock.toFixed(1)} <span className="text-[10px] font-bold">{item.unit}</span>
                                </span>
                                <button onClick={() => handleQuickAdjust(item.id, item.currentStock, 1)} className="text-slate-400 hover:text-emerald-600 font-black px-1">+</button>
                              </div>
                            </td>

                            <td className="p-4 text-right">
                              <p className="text-sm font-bold text-slate-700">₹{Math.floor(stockVal)}</p>
                            </td>

                            <td className="p-4 pr-5 text-right">
                              <div className="flex items-center justify-end gap-2 opacity-100 lg:opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => setEditingItem(item)} className="px-3 py-1.5 bg-white border border-slate-200 rounded text-xs font-bold text-slate-600 hover:text-indigo-600 hover:border-indigo-200 transition-colors">Edit</button>
                                <button onClick={() => handleDelete(item.id, item.name)} className="px-3 py-1.5 bg-white border border-slate-200 rounded text-xs font-bold text-rose-500 hover:bg-rose-50 hover:border-rose-200 transition-colors">Del</button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* --- EDIT MODAL --- */}
      {editingItem && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="font-black text-lg text-slate-800">Edit Inventory Item</h2>
              <button onClick={() => setEditingItem(null)} className="text-slate-400 hover:text-slate-600 font-bold text-xl">&times;</button>
            </div>
            
            <form onSubmit={handleSaveEdit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Item Name</label>
                <input type="text" required value={editingItem.name} onChange={e => setEditingItem({...editingItem, name: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-semibold outline-none focus:border-indigo-500" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Category</label>
                  <input type="text" required value={editingItem.category} onChange={e => setEditingItem({...editingItem, category: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-semibold outline-none focus:border-indigo-500" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Unit Type</label>
                  <input type="text" required value={editingItem.unit} onChange={e => setEditingItem({...editingItem, unit: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-semibold outline-none focus:border-indigo-500" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Exact Stock Override</label>
                  <input type="number" step="0.01" required value={editingItem.currentStock} onChange={e => setEditingItem({...editingItem, currentStock: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-black text-emerald-600 outline-none focus:border-indigo-500" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Low Stock Alert Level</label>
                  <input type="number" step="0.01" required value={editingItem.lowStockAlert} onChange={e => setEditingItem({...editingItem, lowStockAlert: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-black text-rose-600 outline-none focus:border-indigo-500" />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 mt-6">
                <button type="button" onClick={() => setEditingItem(null)} className="px-5 py-2.5 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-100 transition-colors">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="px-5 py-2.5 rounded-lg text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors disabled:opacity-50">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Global CSS for Animations */}
      <style dangerouslySetInnerHTML={{__html: `.animate-fade-in { animation: fadeIn 0.2s ease-in-out; } @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }`}} />
    </div>
  );
}