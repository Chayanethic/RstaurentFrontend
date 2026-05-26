"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, Plus, Image as ImageIcon, Search, PowerOff, Power, AlertOctagon, ChevronRight, Loader2, FolderOpen, Library, ChevronDown } from "lucide-react";
import toast from "react-hot-toast";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

type MenuItem = { id: string; name: string; price: number; description: string | null; categoryId: string; imageUrl: string | null; isVeg: boolean; isAvailable: boolean; };
type Category = { id: string; name: string; imageUrl?: string; };

export default function EnterpriseMenuManager() {
  const router = useRouter();
  const [realHotelId, setRealHotelId] = useState<string | null>(null);
  const [isAppLoading, setIsAppLoading] = useState(true);

  const [categories, setCategories] = useState<Category[]>([]); 
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  
  const [itemsCache, setItemsCache] = useState<Record<string, MenuItem[]>>({});
  const [isFetchingItems, setIsFetchingItems] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | "VEG" | "NON_VEG">("ALL");

  const [isCategoryModalOpen, setCategoryModalOpen] = useState(false);
  const [isItemModalOpen, setItemModalOpen] = useState(false);
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; type: "category" | "item" | null; id: string; name: string; }>({ isOpen: false, type: null, id: "", name: "" });

  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  // 🚨 NEW: Editing Category State
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const [formData, setFormData] = useState({ name: "", price: "", description: "", categoryId: "", imageUrl: "", isVeg: true, isAvailable: true });
  const [categoryName, setCategoryName] = useState("");
  const [categoryImageUrl, setCategoryImageUrl] = useState(""); // 🚨 NEW: Category image URL state
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 🚨 ASSET LIBRARY STATE
  const [isAssetLibraryOpen, setIsAssetLibraryOpen] = useState(false);
  const [globalAssets, setGlobalAssets] = useState<any[]>([]);
  const [isLoadingAssets, setIsLoadingAssets] = useState(false);
  const [assetSearch, setAssetSearch] = useState("");
  const [assetCategoryFilter, setAssetCategoryFilter] = useState("ALL");

  useEffect(() => {
    const initApp = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user?.email) return router.push("/login");

        const setupRes = await fetch(`${BACKEND_URL}/api/setup-hotel`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: session.user.email }),
        });
        const setupData = await setupRes.json();
        
        if (setupData.hotelId) {
          setRealHotelId(setupData.hotelId);
          const catRes = await fetch(`${BACKEND_URL}/api/admin/categories?hotelId=${setupData.hotelId}`);
          if (catRes.ok) {
            const catData = await catRes.json();
            setCategories(catData || []);
          }
        }
      } catch (error) {
        toast.error("Failed to initialize dashboard");
      } finally {
        setIsAppLoading(false);
      }
    };
    initApp();
  }, [router]);

  const handleCategoryClick = async (categoryId: string) => {
    setActiveCategoryId(categoryId);
    setSearchQuery(""); 

    if (itemsCache[categoryId]) return; 

    setIsFetchingItems(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/categories/${categoryId}/items`);
      if (!res.ok) throw new Error();
      const items = await res.json();
      
      setItemsCache(prev => ({ ...prev, [categoryId]: items || [] }));
    } catch (error) {
      toast.error("Failed to load items");
    } finally {
      setIsFetchingItems(false);
    }
  };

  const openItemModal = (item: MenuItem | null = null) => {
    if (categories.length === 0 && !item) {
      return toast.error("Please create a category first!");
    }

    if (item) {
      setEditingItem(item);
      setFormData({ 
        name: item.name, price: item.price.toString(), description: item.description || "", 
        categoryId: item.categoryId, imageUrl: item.imageUrl || "", isVeg: item.isVeg !== false, isAvailable: item.isAvailable !== false 
      });
    } else {
      setEditingItem(null);
      setFormData({ 
        name: "", price: "", description: "", categoryId: activeCategoryId || (categories[0]?.id || ""), 
        imageUrl: "", isVeg: filterType === "NON_VEG" ? false : true, isAvailable: true 
      });
    }
    setItemModalOpen(true);
  };

  // 🚨 NEW: Open Category Modal for both Create AND Edit
  const openCategoryModal = (category: Category | null = null) => {
    if (category) {
      setEditingCategory(category);
      setCategoryName(category.name);
      setCategoryImageUrl(category.imageUrl || ""); // 🚨 NEW: pre-fill image URL when editing
    } else {
      setEditingCategory(null);
      setCategoryName("");
      setCategoryImageUrl(""); // 🚨 NEW: reset image URL for new category
    }
    setCategoryModalOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!realHotelId) return;
    setIsSubmitting(true);

    const url = editingItem ? `${BACKEND_URL}/api/items/${editingItem.id}` : `${BACKEND_URL}/api/menu`;
    const payload = { ...formData, price: parseFloat(formData.price) || 0, hotelId: realHotelId };

    try {
      const res = await fetch(url, { method: editingItem ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!res.ok) throw new Error();
      const responseData = await res.json();
      const savedItem = responseData.item || payload; 

      setItemsCache(prev => {
        const catCache = prev[formData.categoryId] || [];
        if (editingItem) {
          return { ...prev, [formData.categoryId]: catCache.map(i => i.id === editingItem.id ? savedItem : i) };
        } else {
          return { ...prev, [formData.categoryId]: [...catCache, savedItem] };
        }
      });

      setItemModalOpen(false);
      toast.success(editingItem ? "Item updated!" : "Item added!");
      
      if (activeCategoryId !== formData.categoryId) {
        handleCategoryClick(formData.categoryId);
      }
    } catch (error) {
      toast.error("Failed to save item."); 
    } finally {
      setIsSubmitting(false);
    }
  };

  // 🚨 UPDATED: Handle Both Create & Edit Category (now includes imageUrl)
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!realHotelId) return;
    setIsSubmitting(true);

    try {
      if (editingCategory) {
        const res = await fetch(`${BACKEND_URL}/api/categories/${editingCategory.id}`, {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: categoryName, imageUrl: categoryImageUrl }), // 🚨 NEW: send imageUrl on update
        });
        if (!res.ok) throw new Error();
        
        setCategories(prev => prev.map(c => c.id === editingCategory.id ? { ...c, name: categoryName, imageUrl: categoryImageUrl } : c)); // 🚨 NEW: update imageUrl in local state
        toast.success("Category updated!");
      } else {
        const res = await fetch(`${BACKEND_URL}/api/categories`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: categoryName, imageUrl: categoryImageUrl, hotelId: realHotelId }), // 🚨 NEW: send imageUrl on create
        });
        if (!res.ok) throw new Error();
        const newCategory = await res.json();
        
        setCategories(prev => [...prev, newCategory]);
        handleCategoryClick(newCategory.id);
        toast.success("Category created!");
      }
      setCategoryName("");
      setCategoryImageUrl(""); // 🚨 NEW: reset image URL after save
      setCategoryModalOpen(false);
    } catch (error) {
      toast.error(editingCategory ? "Failed to update category." : "Failed to create category."); 
    } finally {
      setIsSubmitting(false);
    }
  };

  const executeDelete = async () => {
    if (!deleteModal.id || !deleteModal.type) return;
    setIsSubmitting(true);

    try {
      const url = deleteModal.type === "category" ? `${BACKEND_URL}/api/categories/${deleteModal.id}` : `${BACKEND_URL}/api/items/${deleteModal.id}`;
      const res = await fetch(url, { method: "DELETE" });
      if (!res.ok) throw new Error();

      if (deleteModal.type === "category") {
        setCategories(prev => prev.filter(c => c.id !== deleteModal.id));
        if (activeCategoryId === deleteModal.id) setActiveCategoryId(null);
      } else {
        setItemsCache(prev => ({ ...prev, [activeCategoryId!]: prev[activeCategoryId!].filter(i => i.id !== deleteModal.id) }));
      }

      toast.success(`${deleteModal.name} deleted!`);
      setDeleteModal({ isOpen: false, type: null, id: "", name: "" }); 
    } catch (error) {
      toast.error("Error deleting data");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickToggle = async (item: MenuItem) => {
    const originalState = item.isAvailable;
    
    setItemsCache(prev => ({
      ...prev, [item.categoryId]: prev[item.categoryId].map(i => i.id === item.id ? { ...i, isAvailable: !originalState } : i)
    }));

    try {
      const res = await fetch(`${BACKEND_URL}/api/items/${item.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...item, isAvailable: !originalState, hotelId: realHotelId }),
      });
      if (!res.ok) throw new Error();
      toast.success(originalState ? `${item.name} Sold Out` : `${item.name} Available`);
    } catch (error) {
      toast.error("Failed to update status.");
      setItemsCache(prev => ({
        ...prev, [item.categoryId]: prev[item.categoryId].map(i => i.id === item.id ? { ...i, isAvailable: originalState } : i)
      }));
    }
  };

  // 🚨 ASSET LIBRARY LOGIC
  const openAssetLibrary = async () => {
    setAssetLibraryTarget("item"); // 🚨 NEW: mark target as item
    setIsAssetLibraryOpen(true);
    if (globalAssets.length === 0) {
      setIsLoadingAssets(true);
      try {
        const res = await fetch(`${BACKEND_URL}/api/assets`); // Must match your Go route
        const json = await res.json();
        if (res.ok) setGlobalAssets(json.assets || []);
      } catch (error) {
        toast.error("Failed to connect to Global Library");
      } finally {
        setIsLoadingAssets(false);
      }
    }
  };

  const selectAsset = (url: string) => {
    setFormData({ ...formData, imageUrl: url });
    setIsAssetLibraryOpen(false);
    toast.success("Image selected from library!");
  };

  // 🚨 NEW: Track whether asset library was opened for category or item
  const [assetLibraryTarget, setAssetLibraryTarget] = useState<"item" | "category">("item");

  const openAssetLibraryForCategory = async () => {
    setAssetLibraryTarget("category");
    setIsAssetLibraryOpen(true);
    if (globalAssets.length === 0) {
      setIsLoadingAssets(true);
      try {
        const res = await fetch(`${BACKEND_URL}/api/assets`);
        const json = await res.json();
        if (res.ok) setGlobalAssets(json.assets || []);
      } catch (error) {
        toast.error("Failed to connect to Global Library");
      } finally {
        setIsLoadingAssets(false);
      }
    }
  };

  const handleAssetSelect = (url: string) => {
    if (assetLibraryTarget === "category") {
      setCategoryImageUrl(url); // 🚨 NEW: Set category image
    } else {
      setFormData({ ...formData, imageUrl: url });
    }
    setIsAssetLibraryOpen(false);
    toast.success("Image selected from library!");
  };

  const VegMark = () => (
    <div className="w-3.5 h-3.5 sm:w-4 sm:h-4 border-2 border-emerald-600 flex items-center justify-center p-[1px] rounded-sm bg-white shadow-sm shrink-0">
      <div className="w-full h-full bg-emerald-600 rounded-full"></div>
    </div>
  );
  
  const NonVegMark = () => (
    <div className="w-3.5 h-3.5 sm:w-4 sm:h-4 border-2 border-rose-600 flex items-center justify-center p-[1px] rounded-sm bg-white shadow-sm shrink-0">
      <div className="w-full h-full bg-rose-600 rounded-full"></div>
    </div>
  );

  if (isAppLoading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#f2f9f5]">
      <Loader2 className="w-12 h-12 text-emerald-600 animate-spin mb-4" />
      <p className="text-emerald-700 font-bold uppercase tracking-widest text-[10px] animate-pulse">Initializing Workspace...</p>
    </div>
  );

  const activeItems = (activeCategoryId ? itemsCache[activeCategoryId] : []) || [];
  const filteredItems = activeItems.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesVeg = filterType === "ALL" ? true : filterType === "VEG" ? item.isVeg : !item.isVeg;
    return matchesSearch && matchesVeg;
  });

  const assetCategories = ["ALL", ...Array.from(new Set(globalAssets.map(a => a.category)))];
  const filteredAssets = globalAssets.filter(a => 
    (assetCategoryFilter === "ALL" || a.category === assetCategoryFilter) && 
    a.name.toLowerCase().includes(assetSearch.toLowerCase())
  );

  return (
    <div className="h-screen bg-[#f2f9f5] flex flex-col overflow-hidden font-sans">
      
      {/* 🚨 RESPONSIVE HEADER */}
      <header className="h-16 flex-shrink-0 bg-[#f9fdfa] border-b border-emerald-100 shadow-sm flex items-center justify-between px-3 sm:px-6 z-20">
        <div className="flex items-center gap-3 sm:gap-4">
          <button onClick={() => router.push("/dashboard")} className="w-8 h-8 sm:w-10 sm:h-10 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg flex items-center justify-center transition-colors font-black shrink-0">
            &larr;
          </button>
          <h1 className="font-black text-lg sm:text-xl text-emerald-950 tracking-tight truncate max-w-[120px] sm:max-w-none">Menu</h1>
        </div>
        <div className="flex gap-2 sm:gap-3">
          <button onClick={() => openCategoryModal(null)} className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 bg-white border border-emerald-200 text-emerald-800 rounded-lg sm:rounded-xl hover:bg-emerald-50 font-bold text-[10px] sm:text-xs shadow-sm transition-all whitespace-nowrap">
            <Plus size={14} className="shrink-0" />
            <span className="hidden sm:inline">New Category</span>
            <span className="sm:hidden">Category</span>
          </button>
          <button onClick={() => openItemModal(null)} disabled={categories.length === 0} className="flex items-center gap-1 sm:gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 bg-emerald-600 text-white rounded-lg sm:rounded-xl hover:bg-emerald-700 font-black text-[10px] sm:text-xs shadow-sm transition-all disabled:opacity-50 whitespace-nowrap">
            <Plus size={14} className="shrink-0" />
            <span className="hidden sm:inline">Add Food</span>
            <span className="sm:hidden">Food</span>
          </button>
        </div>
      </header>

      {/* SPLIT PANE WORKSPACE */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        
        {/* 🚨 LEFT PANE: SHRUNK DESKTOP SIDEBAR & MOBILE SLIDER */}
        <aside className="w-full md:w-48 lg:w-56 bg-[#f9fdfa] border-b md:border-b-0 md:border-r border-emerald-100 flex flex-col h-auto md:h-full flex-shrink-0 relative z-10">
          <div className="hidden md:block p-4 border-b border-emerald-100/50 bg-[#f2f9f5]/50">
            <h3 className="text-[10px] font-black text-emerald-700/60 uppercase tracking-widest truncate">Categories ({categories.length})</h3>
          </div>
          <div className="flex overflow-x-auto md:flex-col p-2 sm:p-3 md:p-2 gap-1.5 md:gap-1 flex-1 custom-scrollbar bg-white md:bg-transparent">
            {categories.length === 0 ? (
              <div className="text-center p-4 md:p-6 mt-2 md:mt-10 w-full">
                <FolderOpen className="w-8 h-8 md:w-10 md:h-10 text-emerald-200 mx-auto mb-2 sm:mb-3" />
                <p className="text-[10px] md:text-xs font-bold text-emerald-600/50 whitespace-nowrap">No categories</p>
              </div>
            ) : (
              categories.map(category => (
                <div 
                  key={category.id} 
                  onClick={() => handleCategoryClick(category.id)}
                  className={`group flex items-center justify-between p-2 sm:p-2.5 md:p-3 rounded-xl cursor-pointer transition-all shrink-0 md:shrink border ${activeCategoryId === category.id ? 'bg-emerald-100/80 border-emerald-300 shadow-sm' : 'bg-[#f9fdfa] border-emerald-50 hover:bg-emerald-50/50 hover:border-emerald-100'}`}
                >
                  {/* 🚨 NEW: Category image circle or fallback letter */}
                  <div className="flex items-center gap-2 min-w-0">
                    <div className={`w-7 h-7 rounded-full overflow-hidden shrink-0 border ${activeCategoryId === category.id ? 'border-emerald-400' : 'border-emerald-100'}`}>
                      {category.imageUrl ? (
                        <img src={category.imageUrl} alt={category.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className={`w-full h-full flex items-center justify-center font-black text-[11px] ${activeCategoryId === category.id ? 'bg-emerald-500 text-white' : 'bg-emerald-100 text-emerald-600'}`}>
                          {category.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <span className={`font-extrabold text-[11px] sm:text-[13px] md:text-[15px] tracking-wide whitespace-nowrap md:whitespace-normal truncate ${activeCategoryId === category.id ? 'text-emerald-950' : 'text-emerald-800/70 group-hover:text-emerald-900'}`}>
                      {category.name}
                    </span>
                  </div>
                  {/* 🚨 ADDED EDIT PENCIL TO CATEGORY LIST */}
                  <div className="flex items-center gap-1 sm:opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <button 
                      onClick={(e) => { e.stopPropagation(); openCategoryModal(category); }}
                      className="p-1.5 text-emerald-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-md"
                    >
                      <Pencil size={14} />
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setDeleteModal({ isOpen: true, type: "category", id: category.id, name: category.name }); }}
                      className="p-1.5 text-emerald-400 hover:text-rose-600 hover:bg-rose-50 rounded-md"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* RIGHT PANE: Items Grid */}
        <main className="flex-1 bg-[#f2f9f5]/60 flex flex-col h-full relative overflow-hidden">
          
          {activeCategoryId && (
            <div className="bg-[#f9fdfa] border-b border-emerald-100 p-3 sm:p-4 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 flex-shrink-0 z-10 shadow-sm">
              <div className="hidden sm:block">
                <h2 className="text-2xl sm:text-3xl font-black text-emerald-950 tracking-tighter truncate">{categories.find(c => c.id === activeCategoryId)?.name}</h2>
                <p className="text-[10px] sm:text-xs font-bold text-emerald-600/70 mt-0.5">{activeItems.length} items</p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-400" size={14} />
                  <input 
                    type="text" placeholder="Search items..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 sm:py-2 bg-white border border-emerald-100 rounded-lg text-[11px] sm:text-xs font-bold focus:border-emerald-500 focus:outline-none transition-all shadow-sm"
                  />
                </div>
                <div className="flex bg-emerald-50/50 p-1 rounded-lg border border-emerald-100/50 self-start sm:self-auto shrink-0">
                  <button onClick={() => setFilterType("ALL")} className={`px-2 sm:px-3 py-1 rounded-md text-[9px] sm:text-[10px] font-black transition-all ${filterType === "ALL" ? 'bg-white text-emerald-950 shadow-sm' : 'text-emerald-700/60'}`}>All</button>
                  <button onClick={() => setFilterType("VEG")} className={`px-2 sm:px-3 py-1 rounded-md text-[9px] sm:text-[10px] font-black transition-all ${filterType === "VEG" ? 'bg-emerald-100 text-emerald-800 shadow-sm' : 'text-emerald-700/60'}`}>Veg</button>
                  <button onClick={() => setFilterType("NON_VEG")} className={`px-2 sm:px-3 py-1 rounded-md text-[9px] sm:text-[10px] font-black transition-all ${filterType === "NON_VEG" ? 'bg-rose-50 text-rose-700 shadow-sm' : 'text-emerald-700/60'}`}>Non-Veg</button>
                </div>
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-3 sm:p-6 lg:p-8 custom-scrollbar">
            {!activeCategoryId ? (
              <div className="h-full flex flex-col items-center justify-center text-emerald-800/40 text-center p-4">
                <ChevronRight size={48} className="text-emerald-200 mb-2 sm:mb-4" />
                <h3 className="text-base sm:text-lg font-black text-emerald-800/60">Select a category</h3>
              </div>
            ) : isFetchingItems ? (
              <div className="h-full flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="mt-6 sm:mt-10 text-center p-6 sm:p-12 border-2 border-dashed border-emerald-200 rounded-2xl bg-white/50 max-w-xs sm:max-w-lg mx-auto">
                <p className="text-emerald-800/70 font-bold text-xs sm:text-lg mb-1 sm:mb-2">No items found.</p>
                <button onClick={() => openItemModal(null)} className="px-4 sm:px-6 py-2 sm:py-3 mt-3 bg-emerald-100 text-emerald-800 rounded-xl font-black text-[10px] sm:text-sm hover:bg-emerald-200 transition-colors">
                  + Add New Food
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-4">
                {filteredItems.map(item => (
                  <div key={item.id} className={`bg-white rounded-xl border ${item.isAvailable ? 'border-emerald-100 hover:border-emerald-300 hover:shadow-md' : 'border-emerald-100/50 bg-[#f2f9f5]/80'} overflow-hidden flex flex-col transition-all group shadow-sm`}>
                    
                    <div className="h-20 sm:h-32 w-full bg-emerald-50 relative overflow-hidden flex-shrink-0 border-b border-emerald-50">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.name} className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${!item.isAvailable && 'grayscale opacity-60'}`} />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-emerald-200 bg-emerald-50/50"><ImageIcon size={20} className="sm:w-7 sm:h-7 mb-1 opacity-50" /></div>
                      )}
                      <div className="absolute top-1.5 left-1.5 flex gap-1 z-10">{item.isVeg ? <VegMark /> : <NonVegMark />}</div>
                      {!item.isAvailable && <div className="absolute top-1.5 right-1.5 bg-emerald-950 text-white text-[7px] sm:text-[9px] font-black uppercase tracking-widest px-1 sm:px-2 py-0.5 rounded shadow-md z-10 backdrop-blur-sm">Sold Out</div>}
                    </div>

                    <div className="p-2 sm:p-3 flex flex-col flex-1">
                      <div className="flex justify-between items-start gap-1 sm:gap-2 mb-1 sm:mb-1.5">
                        <h3 className={`font-black text-[11px] sm:text-base tracking-tight line-clamp-2 sm:line-clamp-1 ${!item.isAvailable ? 'text-emerald-900/40 line-through' : 'text-slate-950'}`} title={item.name}>{item.name}</h3>
                        <span className="font-black text-emerald-950 text-[10px] sm:text-sm bg-emerald-50 px-1.5 sm:px-2 py-0.5 rounded border border-emerald-100 shrink-0">₹{item.price}</span>
                      </div>
                      <p className="text-[9px] sm:text-xs text-emerald-700/60 line-clamp-2 leading-tight sm:leading-relaxed mb-2 sm:mb-3 flex-1" title={item.description || ""}>{item.description || "No desc"}</p>

                      <div className="flex justify-between items-center pt-1.5 sm:pt-2 border-t border-emerald-50">
                        <button onClick={() => handleQuickToggle(item)} className={`flex items-center gap-1 px-1.5 sm:px-2 py-1 rounded text-[9px] sm:text-[10px] font-bold transition-colors ${item.isAvailable ? 'text-emerald-700/60 hover:text-rose-600 hover:bg-rose-50' : 'text-emerald-700 bg-emerald-100 hover:bg-emerald-200'}`}>
                          {item.isAvailable ? <PowerOff size={10} /> : <Power size={10} />} <span className="hidden sm:inline">{item.isAvailable ? 'Sold Out' : 'Available'}</span>
                        </button>
                        <div className="flex gap-0.5 sm:gap-1">
                          <button onClick={() => openItemModal(item)} className="p-1 sm:p-1.5 text-emerald-400 hover:text-emerald-600 hover:bg-emerald-100 rounded transition-colors"><Pencil size={12} /></button>
                          <button onClick={() => setDeleteModal({ isOpen: true, type: "item", id: item.id, name: item.name })} className="p-1 sm:p-1.5 text-emerald-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"><Trash2 size={12} /></button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* --- ADD/EDIT CATEGORY MODAL --- */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 bg-emerald-950/40 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden border border-emerald-100 animate-slide-up">
            <div className="p-4 sm:p-5 border-b border-emerald-50 flex justify-between items-center bg-[#f9fdfa]">
              {/* 🚨 DYNAMIC TITLE BASED ON ADD OR EDIT */}
              <h2 className="font-black text-lg sm:text-xl text-emerald-950">{editingCategory ? "Edit Category" : "New Category"}</h2>
              <button onClick={() => setCategoryModalOpen(false)} className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center bg-white border border-emerald-100 rounded-full text-emerald-400 hover:text-emerald-800 font-black">&times;</button>
            </div>
            <form onSubmit={handleSaveCategory} className="p-4 sm:p-5 space-y-4">
              <div>
                <label className="block text-[10px] font-black text-emerald-700/60 uppercase mb-1.5">Category Name</label>
                <input required type="text" placeholder="e.g., Main Course" value={categoryName} onChange={e => setCategoryName(e.target.value)} className="w-full px-3 py-2 border-2 border-emerald-100 rounded-lg bg-[#f9fdfa] text-emerald-950 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors font-bold text-xs sm:text-sm shadow-inner" />
              </div>

              {/* 🚨 NEW: Category Image URL field */}
              <div>
                <div className="flex justify-between items-end mb-1.5">
                  <label className="block text-[10px] font-black text-emerald-700/60 uppercase">Category Image (Optional)</label>
                  <button type="button" onClick={openAssetLibraryForCategory} className="text-[8px] sm:text-[9px] font-black text-emerald-700 bg-emerald-100 hover:bg-emerald-200 px-1.5 sm:px-2 py-1 rounded flex items-center gap-1 transition-colors shadow-sm">
                    <Library size={10}/> Browse Library
                  </button>
                </div>
                <div className="flex gap-2 items-center">
                  {/* Image Preview */}
                  <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-emerald-100 bg-emerald-50 shrink-0 flex items-center justify-center">
                    {categoryImageUrl ? (
                      <img src={categoryImageUrl} alt="preview" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                    ) : (
                      <ImageIcon size={16} className="text-emerald-200" />
                    )}
                  </div>
                  <input type="url" placeholder="https://example.com/image.jpg" value={categoryImageUrl} onChange={e => setCategoryImageUrl(e.target.value)} className="flex-1 px-3 py-2 border-2 border-emerald-100 rounded-lg bg-[#f9fdfa] text-emerald-800 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors text-[9px] sm:text-[10px] font-mono shadow-inner" />
                </div>
              </div>

              <button type="submit" disabled={isSubmitting} className="w-full py-2.5 sm:py-3 bg-emerald-950 text-white rounded-lg font-black hover:bg-black mt-2 transition-transform active:scale-95 shadow-md disabled:opacity-50 uppercase tracking-widest text-[10px] sm:text-xs">
                {isSubmitting ? "Saving..." : (editingCategory ? "Update Category ✓" : "Create Category ✓")}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --- ADD/EDIT ITEM MODAL --- */}
      {isItemModalOpen && (
        <div className="fixed inset-0 bg-emerald-950/40 backdrop-blur-sm z-[60] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-emerald-100 my-8 animate-slide-up">
            <div className="p-4 sm:p-5 border-b border-emerald-50 flex justify-between items-center bg-[#f9fdfa]">
              <h2 className="font-black text-lg sm:text-xl text-emerald-950 tracking-tight">{editingItem ? "Edit Recipe" : "Add to Menu"}</h2>
              <button onClick={() => setItemModalOpen(false)} className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center bg-white border border-emerald-100 rounded-full text-emerald-400 hover:text-emerald-800 font-black shadow-sm">&times;</button>
            </div>
            <form onSubmit={handleSaveItem} className="p-4 sm:p-5 space-y-3 sm:space-y-4">
              <div className="flex gap-2 sm:gap-3 mb-1">
                <label className="flex-1 cursor-pointer">
                  <div className={`flex items-center justify-center gap-1.5 sm:gap-2 p-2 sm:p-2.5 rounded-xl border-2 transition-all ${formData.isVeg ? 'border-emerald-500 bg-emerald-50 shadow-sm' : 'border-emerald-50 bg-[#f9fdfa] hover:border-emerald-200'}`} onClick={() => setFormData({...formData, isVeg: true})}>
                    <VegMark /> <span className={`font-black text-[10px] sm:text-xs ${formData.isVeg ? 'text-emerald-700' : 'text-emerald-700/50'}`}>Pure Veg</span>
                  </div>
                </label>
                <label className="flex-1 cursor-pointer">
                  <div className={`flex items-center justify-center gap-1.5 sm:gap-2 p-2 sm:p-2.5 rounded-xl border-2 transition-all ${!formData.isVeg ? 'border-rose-500 bg-rose-50 shadow-sm' : 'border-emerald-50 bg-[#f9fdfa] hover:border-rose-200'}`} onClick={() => setFormData({...formData, isVeg: false})}>
                    <NonVegMark /> <span className={`font-black text-[10px] sm:text-xs ${!formData.isVeg ? 'text-rose-700' : 'text-emerald-700/50'}`}>Non-Veg</span>
                  </div>
                </label>
              </div>

              <div>
                <label className="block text-[9px] sm:text-[10px] font-black text-emerald-700/60 uppercase tracking-widest mb-1">Item Name</label>
                <input required type="text" placeholder="e.g., Butter Naan" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-3 py-2 border-2 border-emerald-100 rounded-lg bg-[#f9fdfa] text-emerald-950 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors font-bold text-xs sm:text-sm shadow-inner" />
              </div>
              
              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                <div>
                  <label className="block text-[9px] sm:text-[10px] font-black text-emerald-700/60 uppercase tracking-widest mb-1">Price (₹)</label>
                  <input required type="number" min="0" step="0.01" placeholder="0.00" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} className="w-full px-3 py-2 border-2 border-emerald-100 rounded-lg bg-[#f9fdfa] text-emerald-700 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors font-black text-xs sm:text-sm shadow-inner" />
                </div>
                <div>
                  <label className="block text-[9px] sm:text-[10px] font-black text-emerald-700/60 uppercase tracking-widest mb-1">Category</label>
                  <select required value={formData.categoryId} onChange={e => setFormData({...formData, categoryId: e.target.value})} className="w-full px-2 sm:px-3 py-2 border-2 border-emerald-100 rounded-lg bg-[#f9fdfa] text-emerald-950 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors font-bold text-[10px] sm:text-xs appearance-none shadow-inner">
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-end mb-1">
                  <label className="block text-[9px] sm:text-[10px] font-black text-emerald-700/60 uppercase tracking-widest">Image URL (Optional)</label>
                  <button type="button" onClick={openAssetLibrary} className="text-[8px] sm:text-[9px] font-black text-emerald-700 bg-emerald-100 hover:bg-emerald-200 px-1.5 sm:px-2 py-1 rounded flex items-center gap-1 transition-colors shadow-sm">
                    <Library size={10}/> Browse Global Library
                  </button>
                </div>
                <input type="url" placeholder="https://example.com/image.jpg" value={formData.imageUrl} onChange={e => setFormData({...formData, imageUrl: e.target.value})} className="w-full px-3 py-2 border-2 border-emerald-100 rounded-lg bg-[#f9fdfa] text-emerald-800 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors text-[9px] sm:text-[10px] font-mono shadow-inner" />
              </div>
              
              <div>
                <label className="block text-[9px] sm:text-[10px] font-black text-emerald-700/60 uppercase tracking-widest mb-1">Description (Optional)</label>
                <textarea rows={2} placeholder="A short description..." value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full px-3 py-2 border-2 border-emerald-100 rounded-lg bg-[#f9fdfa] text-emerald-950 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors font-medium text-[10px] sm:text-xs resize-none shadow-inner" />
              </div>

              <label className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 bg-[#f9fdfa] rounded-xl border border-emerald-100 cursor-pointer hover:bg-white transition-colors shadow-sm">
                <input type="checkbox" checked={formData.isAvailable} onChange={(e) => setFormData({...formData, isAvailable: e.target.checked})} className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded text-emerald-600 focus:ring-emerald-500 border-gray-300" />
                <div>
                  <p className="text-[10px] sm:text-xs font-black text-emerald-950 leading-none">Item is Available</p>
                  <p className="text-[8px] sm:text-[9px] font-bold text-emerald-700/60 uppercase tracking-widest mt-0.5">Uncheck for "Sold Out"</p>
                </div>
              </label>
              
              <button type="submit" disabled={isSubmitting} className="w-full py-2.5 sm:py-3 bg-emerald-600 text-white rounded-xl font-black hover:bg-emerald-700 mt-2 transition-transform active:scale-95 shadow-md shadow-emerald-500/20 disabled:opacity-50 uppercase tracking-widest text-[10px] sm:text-sm">
                {isSubmitting ? "Saving..." : (editingItem ? "Update Item ✓" : "Add to Menu 🍽️")}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --- 🚨 PERFECTLY SQUARE GLOBAL ASSET LIBRARY MODAL --- */}
      {isAssetLibraryOpen && (
        <div className="fixed inset-0 bg-emerald-950/80 backdrop-blur-md z-[80] flex items-center justify-center p-3 sm:p-4 animate-fade-in">
          <div className="bg-[#f8faf9] rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col border border-emerald-200 animate-slide-up">
            
            <div className="p-3 sm:p-5 border-b border-emerald-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4 bg-white">
              <div>
                <h2 className="font-black text-base sm:text-xl text-emerald-950 flex items-center gap-1.5 sm:gap-2"><Library size={16} className="text-emerald-500"/> Global Image Library</h2>
                <p className="text-[8px] sm:text-[10px] font-bold text-emerald-600/60 uppercase tracking-widest mt-0.5 sm:mt-1">Select an HQ-approved image</p>
              </div>
              <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-56">
                  <Search className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 text-emerald-400" size={12} />
                  <input type="text" placeholder="Search..." value={assetSearch} onChange={(e) => setAssetSearch(e.target.value)} className="w-full pl-7 sm:pl-9 pr-2 sm:pr-3 py-1.5 sm:py-2 bg-[#f9fdfa] border border-emerald-100 rounded-lg text-[10px] sm:text-xs font-bold focus:border-emerald-500 focus:bg-white focus:outline-none transition-all shadow-inner" />
                </div>
                <button onClick={() => setIsAssetLibraryOpen(false)} className="w-7 h-7 sm:w-9 sm:h-9 flex items-center justify-center bg-white border border-emerald-100 rounded-full text-emerald-500 hover:text-emerald-800 hover:bg-emerald-50 font-black shrink-0">&times;</button>
              </div>
            </div>

            <div className="bg-white px-3 sm:px-5 py-2 sm:py-3 border-b border-emerald-50 flex gap-1.5 sm:gap-2 overflow-x-auto custom-scrollbar">
              {assetCategories.map(cat => (
                <button 
                  key={cat} onClick={() => setAssetCategoryFilter(cat)}
                  className={`px-3 sm:px-4 py-1 sm:py-1.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-colors ${assetCategoryFilter === cat ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/30' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-3 sm:p-5 custom-scrollbar bg-[#f2f9f5]/50">
              {isLoadingAssets ? (
                <div className="flex flex-col items-center justify-center h-32 sm:h-40">
                  <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 text-emerald-500 animate-spin mb-2 sm:mb-3" />
                  <p className="text-[9px] sm:text-[10px] font-black text-emerald-700/50 uppercase tracking-widest">Connecting...</p>
                </div>
              ) : globalAssets.length === 0 ? (
                <div className="text-center p-8 sm:p-12 mt-4 bg-white rounded-xl sm:rounded-2xl border border-emerald-100 max-w-sm sm:max-w-md mx-auto">
                  <ImageIcon size={36} className="mx-auto text-emerald-200 mb-2 sm:mb-3"/>
                  <h3 className="text-sm sm:text-lg font-black text-emerald-950 mb-1">No matches found</h3>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 sm:gap-3">
                    {filteredAssets.map(asset => (
                      <div 
                        key={asset.id} 
                        onClick={() => handleAssetSelect(asset.imageUrl)}
                        className="group bg-white border border-emerald-100 rounded-lg overflow-hidden cursor-pointer hover:border-emerald-400 flex flex-col shadow-sm"
                      >
                        <div className="aspect-square w-full bg-emerald-50 relative overflow-hidden">
                          <div className="absolute inset-0 bg-emerald-900/60 opacity-0 group-hover:opacity-100 transition-opacity z-10 flex items-center justify-center backdrop-blur-[1px]">
                            <span className="bg-emerald-500 text-white text-[8px] sm:text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded">Select</span>
                          </div>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={asset.imageUrl} alt={asset.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" onError={(e) => e.currentTarget.src = 'https://via.placeholder.com/300x300?text=Err'} />
                        </div>
                        <div className="p-1 sm:p-1.5 text-center bg-white border-t border-emerald-50">
                          <h3 className="text-[8px] sm:text-[9px] font-black text-emerald-950 truncate" title={asset.name}>{asset.name}</h3>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- DELETE MODAL --- */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 bg-emerald-950/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden border border-rose-100 animate-slide-up">
            <div className="p-5 sm:p-6 text-center">
              <div className="w-14 h-14 sm:w-16 sm:h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4 border-4 border-rose-100"><AlertOctagon size={28} className="sm:w-8 sm:h-8" /></div>
              <h2 className="font-black text-xl sm:text-2xl text-slate-900 mb-1 sm:mb-2">Are you sure?</h2>
              <p className="text-[10px] sm:text-sm font-medium text-slate-500 leading-relaxed mb-4 sm:mb-6">
                You are about to delete <strong className="text-slate-800">"{deleteModal.name}"</strong>. 
                {deleteModal.type === "category" && " This will also permanently delete all food items inside it!"}
                <br/>This action cannot be undone.
              </p>
              <div className="flex gap-2 sm:gap-3">
                <button onClick={() => setDeleteModal({ isOpen: false, type: null, id: "", name: "" })} className="flex-1 py-2.5 sm:py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-colors text-[10px] sm:text-sm">Cancel</button>
                <button onClick={executeDelete} disabled={isSubmitting} className="flex-1 py-2.5 sm:py-3 bg-rose-600 text-white rounded-xl font-black hover:bg-rose-700 transition-transform active:scale-95 shadow-md shadow-rose-500/20 disabled:opacity-50 text-[10px] sm:text-sm">
                  {isSubmitting ? "Deleting..." : "Yes, Delete!"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #a7f3d0; border-radius: 10px; }
        .custom-scrollbar:hover::-webkit-scrollbar-thumb { background: #34d399; }
        .animate-slide-up { animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) backwards; }
        @keyframes slideUp { from { transform: translateY(15px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
      `}} />
    </div> 
  );
}