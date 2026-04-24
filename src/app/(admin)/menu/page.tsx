"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, Plus, X, Image as ImageIcon, Search, PowerOff, Power } from "lucide-react";
import toast from "react-hot-toast";

// 🚨 ADDED: Your Golang Backend URL
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

// Advanced Types
type MenuItem = { 
  id: string; 
  name: string; 
  price: number; 
  description: string | null; 
  categoryId: string;
  imageUrl: string | null;
  isVeg: boolean;
  isAvailable: boolean;
};
type Category = { id: string; name: string; items: MenuItem[] };

export default function AdvancedMenuManager() {
  const router = useRouter();
  const [realHotelId, setRealHotelId] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // --- NEW: Search & Filter States ---
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | "VEG" | "NON_VEG">("ALL");

  // Modal States
  const [isCategoryModalOpen, setCategoryModalOpen] = useState(false);
  const [isItemModalOpen, setItemModalOpen] = useState(false);
  
  // Form States
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [formData, setFormData] = useState({ 
    name: "", price: "", description: "", categoryId: "", imageUrl: "", isVeg: true, isAvailable: true 
  });
  const [categoryName, setCategoryName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 1. Initialize Data
  const fetchData = async (hotelId: string) => {
    try {
      // 🚨 CTO FIX: BULLETPROOF CACHE-BUSTER!
      // 1. cache: 'no-store' tells Next.js to skip cache
      // 2. &_t=${Date.now()} forces the browser to treat this as a brand new URL every single time
      const res = await fetch(`${BACKEND_URL}/api/menu?hotelId=${hotelId}&_t=${Date.now()}`, {
        cache: "no-store",
        headers: {
          "Pragma": "no-cache",
          "Cache-Control": "no-cache"
        }
      });
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setCategories(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error("Error fetching menu data");
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user?.email) return router.push("/login");

        // 🚨 UPDATED: Pointing to Go setup-hotel route
        const res = await fetch(`${BACKEND_URL}/api/setup-hotel`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: session.user.email }),
        });
        const data = await res.json();
        
        if (data.hotelId) {
          setRealHotelId(data.hotelId);
          await fetchData(data.hotelId);
        }
      } catch (error) {
        console.error("Init error:", error);
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, [router]);

  // 2. Form Handlers
  const openItemModal = (item: MenuItem | null = null) => {
    if (categories.length === 0 && !item) {
      return toast.error("Please create a category first!");
    }

    if (item) {
      setEditingItem(item);
      setFormData({ 
        name: item.name, 
        price: item.price.toString(), 
        description: item.description || "", 
        categoryId: item.categoryId,
        imageUrl: item.imageUrl || "",
        isVeg: item.isVeg !== false, 
        isAvailable: item.isAvailable !== false 
      });
    } else {
      setEditingItem(null);
      setFormData({ 
        name: "", price: "", description: "", categoryId: categories[0]?.id || "", imageUrl: "", isVeg: filterType === "NON_VEG" ? false : true, isAvailable: true 
      });
    }
    setItemModalOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!realHotelId) return;
    setIsSubmitting(true);

    // 🚨 UPDATED: Go handles Updates at /api/items/:id, and Creation at /api/menu!
    const url = editingItem ? `${BACKEND_URL}/api/items/${editingItem.id}` : `${BACKEND_URL}/api/menu`;
    const method = editingItem ? "PUT" : "POST";

    try {
      await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, hotelId: realHotelId }),
      });
      setItemModalOpen(false);
      toast.success(editingItem ? "Item updated!" : "Item added successfully!");
      // Because we added the cache-buster to fetchData, this will now instantly pull the new item!
      fetchData(realHotelId);
    } catch (error) {
      toast.error("Failed to save item.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- NEW: 1-Click Fast Availability Toggle ---
  const handleQuickToggle = async (item: MenuItem) => {
    const originalState = item.isAvailable;
    // Optimistic UI Update for speed
    setCategories(prev => prev.map(cat => ({
      ...cat,
      items: cat.items.map(i => i.id === item.id ? { ...i, isAvailable: !originalState } : i)
    })));

    try {
      // 🚨 UPDATED: Go updates item status natively
      const res = await fetch(`${BACKEND_URL}/api/items/${item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...item, isAvailable: !originalState, hotelId: realHotelId }),
      });
      if (!res.ok) throw new Error();
      toast.success(originalState ? `${item.name} marked Sold Out` : `${item.name} is back in stock!`);
    } catch (error) {
      toast.error("Failed to update status.");
      fetchData(realHotelId!); // Revert on failure
    }
  };

  const handleDeleteItem = async (id: string) => {
    if (!confirm("Are you sure you want to delete this item?")) return;
    try {
      // 🚨 UPDATED: Go Deletes item natively
      await fetch(`${BACKEND_URL}/api/items/${id}`, { method: "DELETE" });
      toast.success("Item deleted");
      if (realHotelId) fetchData(realHotelId);
    } catch (error) {
      toast.error("Failed to delete item.");
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!realHotelId) return;
    setIsSubmitting(true);

    try {
      // 🚨 UPDATED: Go handles categories natively
      await fetch(`${BACKEND_URL}/api/categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: categoryName, hotelId: realHotelId }),
      });
      setCategoryName("");
      setCategoryModalOpen(false);
      toast.success("Category created!");
      fetchData(realHotelId);
    } catch (error) {
      toast.error("Failed to create category.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Indian Dietary Marks
  const VegMark = () => (
    <div className="w-3.5 h-3.5 border-2 border-emerald-600 flex items-center justify-center p-[1px] rounded-sm bg-white shadow-sm">
      <div className="w-full h-full bg-emerald-600 rounded-full"></div>
    </div>
  );
  
  const NonVegMark = () => (
    <div className="w-3.5 h-3.5 border-2 border-rose-600 flex items-center justify-center p-[1px] rounded-sm bg-white shadow-sm">
      <div className="w-full h-full bg-rose-600 rounded-full"></div>
    </div>
  );

  // --- COMPACT ITEM CARD ---
  const FoodItemCard = ({ item }: { item: MenuItem }) => (
    <div className={`bg-white rounded-xl shadow-sm border ${item.isAvailable ? 'border-slate-100 hover:border-emerald-200' : 'border-slate-200 bg-slate-50/50 opacity-80'} overflow-hidden group transition-all duration-200 flex flex-col`}>
      
      {/* 📸 Compact Image Box */}
      <div className="h-28 w-full bg-slate-100 relative overflow-hidden flex-shrink-0 border-b border-slate-100">
        {item.imageUrl ? (
          <img src={item.imageUrl} alt={item.name} className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${!item.isAvailable && 'grayscale opacity-60'}`} />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 bg-slate-50">
            <ImageIcon size={28} className="mb-1 opacity-50" />
          </div>
        )}
        
        <div className="absolute top-2 left-2 flex gap-1 z-10">
          {item.isVeg ? <VegMark /> : <NonVegMark />}
        </div>
        
        {!item.isAvailable && (
          <div className="absolute top-2 right-2 bg-slate-800 text-white text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded shadow-md z-10 backdrop-blur-sm">Sold Out</div>
        )}
      </div>

      {/* Content */}
      <div className="p-3 flex flex-col flex-1">
        <div className="flex justify-between items-start mb-1 gap-2">
          <h3 className={`font-black text-sm leading-tight line-clamp-1 ${item.isAvailable ? 'text-slate-900' : 'text-slate-500 line-through'}`} title={item.name}>{item.name}</h3>
          <span className="font-black text-slate-900 text-sm">₹{item.price}</span>
        </div>
        
        <p className="text-[10px] text-slate-500 line-clamp-2 leading-relaxed mb-3 flex-1" title={item.description || ""}>
          {item.description || "No description."}
        </p>

        {/* Compact Actions with Quick Toggle */}
        <div className="flex justify-between items-center pt-2 border-t border-slate-100">
          <button 
            type="button" 
            onClick={() => handleQuickToggle(item)}
            className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold transition-colors ${item.isAvailable ? 'text-slate-500 hover:text-rose-600 hover:bg-rose-50' : 'text-emerald-600 bg-emerald-50 hover:bg-emerald-100'}`}
            title={item.isAvailable ? "Mark as Sold Out" : "Mark as Available"}
          >
            {item.isAvailable ? <PowerOff size={12} /> : <Power size={12} />}
            {item.isAvailable ? 'Sold Out' : 'Available'}
          </button>

          <div className="flex gap-1">
            <button type="button" onClick={() => openItemModal(item)} className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors">
              <Pencil size={14} />
            </button>
            <button type="button" onClick={() => handleDeleteItem(item.id)} className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors">
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  if (isLoading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
      <div className="w-12 h-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mb-4 shadow-sm"></div>
      <p className="text-emerald-700 font-bold uppercase tracking-widest text-[10px] animate-pulse">Loading Menu...</p>
    </div>
  );

  // --- SMART FILTERING LOGIC ---
  const filteredMenu = categories.map(category => {
    // 1. 🚨 FIX: Safe fallback to empty array if items is null
    const safeItems = category.items || [];
    
    // 2. Filter by Search Query
    let filteredItems = safeItems.filter(item => 
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    // 3. Filter by Veg/Non-Veg Tab
    if (filterType === "VEG") filteredItems = filteredItems.filter(item => item.isVeg);
    if (filterType === "NON_VEG") filteredItems = filteredItems.filter(item => !item.isVeg);

    return { ...category, items: filteredItems };
  }).filter(category => (category.items || []).length > 0);
  
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-24 relative overflow-hidden">
      <div className="absolute top-0 left-1/4 w-[600px] h-[400px] bg-emerald-400/10 rounded-full blur-[100px] pointer-events-none -translate-y-1/2"></div>
      
      {/* --- SLEEK HEADER --- */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-xl border-b border-slate-200 shadow-sm">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push("/dashboard")} className="w-8 h-8 bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-600 rounded-lg flex items-center justify-center transition-colors font-black shadow-sm">
              &larr;
            </button>
            <h1 className="font-black text-xl tracking-tight text-slate-900 hidden sm:block">Menu Manager</h1>
          </div>
          
          <div className="flex gap-2 sm:gap-3">
            <button type="button" onClick={() => setCategoryModalOpen(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-lg shadow-sm hover:bg-slate-50 font-bold text-xs transition-all active:scale-95">
              <Plus size={14} /> <span className="hidden sm:inline">New Category</span><span className="sm:hidden">Category</span>
            </button>
            <button type="button" onClick={() => openItemModal(null)} className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white rounded-lg shadow-sm shadow-emerald-500/20 hover:bg-emerald-700 font-black text-xs transition-all active:scale-95">
              <Plus size={14} /> Add Food
            </button>
          </div>
        </div>

        {/* --- SMART COMMAND BAR (SEARCH & FILTERS) --- */}
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row gap-3 items-center justify-between border-t border-slate-100">
          
          {/* Search Box */}
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Search dishes to update availability..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-100/50 border border-slate-200 rounded-full text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all shadow-inner"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 font-black text-xs">&times;</button>
            )}
          </div>

          {/* Smart Toggles */}
          <div className="flex bg-slate-100/80 p-1 rounded-full w-full sm:w-auto border border-slate-200 shadow-inner">
            <button onClick={() => setFilterType("ALL")} className={`flex-1 sm:flex-none px-4 py-1.5 rounded-full text-xs font-black transition-all ${filterType === "ALL" ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>All</button>
            <button onClick={() => setFilterType("VEG")} className={`flex-1 sm:flex-none px-4 py-1.5 rounded-full text-xs font-black transition-all flex items-center justify-center gap-1.5 ${filterType === "VEG" ? 'bg-emerald-50 text-emerald-700 shadow-sm border border-emerald-100' : 'text-slate-500 hover:text-emerald-600'}`}>
              <div className="w-2 h-2 rounded-full bg-emerald-500"></div> Veg
            </button>
            <button onClick={() => setFilterType("NON_VEG")} className={`flex-1 sm:flex-none px-4 py-1.5 rounded-full text-xs font-black transition-all flex items-center justify-center gap-1.5 ${filterType === "NON_VEG" ? 'bg-rose-50 text-rose-700 shadow-sm border border-rose-100' : 'text-slate-500 hover:text-rose-600'}`}>
              <div className="w-2 h-2 rounded-full bg-rose-500"></div> Non-Veg
            </button>
          </div>
        </div>
      </header>

      {/* --- MENU DISPLAY SECTION --- */}
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 mt-6 relative z-10">
        {filteredMenu.length === 0 ? (
          <div className="text-center py-20 bg-white/80 backdrop-blur-xl rounded-2xl border border-slate-200 shadow-sm animate-slide-up">
            <span className="text-5xl mb-3 block opacity-50">🔍</span>
            <h2 className="text-xl font-black text-slate-800 mb-1">{searchQuery ? "No dishes found." : "Your menu is empty."}</h2>
            <p className="text-slate-500 font-medium text-sm mb-4">
              {searchQuery ? "Try a different search term or clear filters." : "Start by creating a category and adding food."}
            </p>
            {!searchQuery && <button type="button" onClick={() => setCategoryModalOpen(true)} className="bg-emerald-600 text-white px-5 py-2.5 rounded-lg font-bold shadow-sm hover:bg-emerald-700 transition-colors text-sm">Create Category ➔</button>}
          </div>
        ) : (
          <div className="space-y-10">
            {filteredMenu.map((category, index) => (
              <div key={category.id} className="animate-slide-up" style={{ animationDelay: `${index * 0.05}s` }}>
                
                {/* Category Header */}
                <div className="flex items-end justify-between mb-4 border-b-2 border-slate-200 pb-2">
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">{category.name}</h2>
                  <span className="text-[10px] font-black text-slate-500 bg-white px-2 py-1 rounded-full border border-slate-200 shadow-sm uppercase tracking-widest">
     {(category.items || []).length}
  </span>
                  </div>

                {/* High Density Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
                  {category.items.map(item => <FoodItemCard key={item.id} item={item} />)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* --- ADD/EDIT ITEM MODAL --- */}
      {isItemModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-slide-up border border-slate-100 my-8">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div>
                <h2 className="font-black text-xl text-slate-900 tracking-tight">{editingItem ? "Edit Recipe" : "Add to Menu"}</h2>
              </div>
              <button onClick={() => setItemModalOpen(false)} className="w-7 h-7 flex items-center justify-center bg-white border border-slate-200 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-800 font-black transition-colors shadow-sm">&times;</button>
            </div>
            
            <form onSubmit={handleSaveItem} className="p-5 space-y-4">
              
              {/* Type Toggle */}
              <div className="flex gap-3 mb-1">
                <label className="flex-1 cursor-pointer">
                  <div className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border-2 transition-all ${formData.isVeg ? 'border-emerald-500 bg-emerald-50 shadow-sm' : 'border-slate-100 bg-slate-50 hover:border-emerald-200'}`} onClick={() => setFormData({...formData, isVeg: true})}>
                    <VegMark /> <span className={`font-black text-xs ${formData.isVeg ? 'text-emerald-700' : 'text-slate-500'}`}>Pure Veg</span>
                  </div>
                </label>
                <label className="flex-1 cursor-pointer">
                  <div className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border-2 transition-all ${!formData.isVeg ? 'border-rose-500 bg-rose-50 shadow-sm' : 'border-slate-100 bg-slate-50 hover:border-rose-200'}`} onClick={() => setFormData({...formData, isVeg: false})}>
                    <NonVegMark /> <span className={`font-black text-xs ${!formData.isVeg ? 'text-rose-700' : 'text-slate-500'}`}>Non-Veg</span>
                  </div>
                </label>
              </div>

              <div>
                <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Item Name</label>
                <input required type="text" placeholder="e.g., Butter Naan" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-3 py-2 border-2 border-slate-100 rounded-lg bg-slate-50 text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors font-bold text-sm shadow-inner" />
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Price (₹)</label>
                  <input required type="number" min="0" step="0.01" placeholder="0.00" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} className="w-full px-3 py-2 border-2 border-slate-100 rounded-lg bg-slate-50 text-emerald-700 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors font-black text-sm shadow-inner" />
                </div>
                <div>
                  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Category</label>
                  <select required value={formData.categoryId} onChange={e => setFormData({...formData, categoryId: e.target.value})} className="w-full px-3 py-2 border-2 border-slate-100 rounded-lg bg-slate-50 text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors font-bold text-xs appearance-none shadow-inner">
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Image URL (Optional)</label>
                <input type="url" placeholder="https://example.com/image.jpg" value={formData.imageUrl} onChange={e => setFormData({...formData, imageUrl: e.target.value})} className="w-full px-3 py-2 border-2 border-slate-100 rounded-lg bg-slate-50 text-slate-600 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors text-[10px] font-mono shadow-inner" />
              </div>
              
              <div>
                <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Description (Optional)</label>
                <textarea rows={2} placeholder="A short description..." value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full px-3 py-2 border-2 border-slate-100 rounded-lg bg-slate-50 text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors font-medium text-xs resize-none shadow-inner" />
              </div>

              {/* Availability Toggle */}
              <label className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer hover:bg-white transition-colors shadow-sm">
                <input type="checkbox" checked={formData.isAvailable} onChange={(e) => setFormData({...formData, isAvailable: e.target.checked})} className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-gray-300" />
                <div>
                  <p className="text-xs font-black text-slate-900 leading-none">Item is Available</p>
                  <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">Uncheck for "Sold Out"</p>
                </div>
              </label>
              
              <button type="submit" disabled={isSubmitting} className="w-full py-3 bg-emerald-600 text-white rounded-xl font-black hover:bg-emerald-700 mt-2 transition-transform active:scale-95 shadow-md shadow-emerald-500/20 disabled:opacity-50 uppercase tracking-widest text-sm">
                {isSubmitting ? "Saving..." : (editingItem ? "Update Item ✓" : "Add to Menu 🍽️")}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --- ADD CATEGORY MODAL --- */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-slide-up border border-slate-100">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div>
                <h2 className="font-black text-xl text-slate-900 tracking-tight">New Category</h2>
              </div>
              <button onClick={() => setCategoryModalOpen(false)} className="w-7 h-7 flex items-center justify-center bg-white border border-slate-200 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-800 font-black transition-colors shadow-sm">&times;</button>
            </div>
            
            <form onSubmit={handleSaveCategory} className="p-5 space-y-4">
              <div>
                <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Category Name</label>
                <input required type="text" placeholder="e.g., Main Course" value={categoryName} onChange={e => setCategoryName(e.target.value)} className="w-full px-3 py-2 border-2 border-slate-100 rounded-lg bg-slate-50 text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors font-bold text-sm shadow-inner" />
              </div>
              <button type="submit" disabled={isSubmitting} className="w-full py-3 bg-slate-900 text-white rounded-lg font-black hover:bg-black mt-2 transition-transform active:scale-95 shadow-md disabled:opacity-50 uppercase tracking-widest text-xs">
                {isSubmitting ? "Creating..." : "Create Category ✓"}
              </button>
            </form>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{__html: `
        .animate-slide-up { animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) backwards; }
        @keyframes slideUp { from { transform: translateY(15px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
      `}} />
    </div> 
  );
}