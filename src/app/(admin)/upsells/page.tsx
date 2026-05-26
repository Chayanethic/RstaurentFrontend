"use client";

import React, { useState, useEffect, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { X, Plus, Link as LinkIcon, Wand2, PackageOpen, Trash2, CheckCircle2, Search, ShoppingCart, Tag, Zap, ChevronDown, ChevronUp, Info, Percent, AlertTriangle, Loader2, ArrowRight, Lightbulb, TrendingUp, Image as ImageIcon, LayoutTemplate, Type, Grid2X2, Layers, BellRing, Clock, PlusCircle } from "lucide-react";
import toast from "react-hot-toast";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

type EngineType = "PAIRING" | "COLLECTION" | "CART_VALUE" | "SMART_BUNDLE" | "NESTED_COLLECTION" | "WELCOME_POPUP";
type CollectionPos = "TOP" | "TEXT" | "BOTTOM";

interface SelectedItem {
  id: string;
  name: string;
  price: number;
  tag?: string;      
  quantity?: number; 
  overridePrice?: number | string; 
}

interface SubCategory {
  id: string;
  name: string;
  imageUrl: string;
  items: SelectedItem[];
}

export default function UpsellEnginePage() {
  const [hotelId, setHotelId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<EngineType>("COLLECTION");
  const [campaigns, setCampaigns] = useState<any[]>([]);
  
  const [visibleCampaignsCount, setVisibleCampaignsCount] = useState(6);

  const [menuCategories, setMenuCategories] = useState<any[]>([]);
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({});
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [title, setTitle] = useState("");
  const [imageUrl, setImageUrl] = useState(""); 
  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([]);

  // NEW FEATURE STATES
  const [popupDelay, setPopupDelay] = useState<string>("0");
  const [nestedSubcats, setNestedSubcats] = useState<SubCategory[]>([{ id: `sub-${Date.now()}`, name: '', imageUrl: '', items: [] }]);
  const [activeSubcatId, setActiveSubcatId] = useState<string>('');

  const [collectionPosition, setCollectionPosition] = useState<CollectionPos>("TOP");
  const [collectionData, setCollectionData] = useState<Record<CollectionPos, { title: string, imageUrl: string, items: SelectedItem[] }>>({
    TOP: { title: "", imageUrl: "", items: [] },
    TEXT: { title: "", imageUrl: "", items: [] },
    BOTTOM: { title: "", imageUrl: "", items: [] }
  });

  const [cartThreshold, setCartThreshold] = useState("");
  const [cartDiscountPercent, setCartDiscountPercent] = useState(""); 
  const [discountedPrice, setDiscountedPrice] = useState(""); 
  const [searchQuery, setSearchQuery] = useState("");
  
  const [triggerItem, setTriggerItem] = useState<SelectedItem | null>(null);

  const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: "", title: "" });
  const [isDeleting, setIsDeleting] = useState(false);

  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const activeItems = activeTab === "COLLECTION" ? collectionData[collectionPosition].items : 
                      activeTab === "NESTED_COLLECTION" ? (nestedSubcats.find(s => s.id === activeSubcatId)?.items || []) : 
                      selectedItems;

  const activeTitle = activeTab === "COLLECTION" ? collectionData[collectionPosition].title : title;
  const activeImage = activeTab === "COLLECTION" ? collectionData[collectionPosition].imageUrl : imageUrl;

  useEffect(() => {
    setVisibleCampaignsCount(6);
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === "NESTED_COLLECTION" && nestedSubcats.length > 0 && !activeSubcatId) {
      setActiveSubcatId(nestedSubcats[0].id);
    }
  }, [activeTab, nestedSubcats, activeSubcatId]);

  useEffect(() => {
    const initPage = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const res = await fetch(`${BACKEND_URL}/api/setup-hotel`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: session.user.email })
      });
      const data = await res.json();
      const hId = data.hotelId || (data.hotel && data.hotel.id);
      
      if (hId) {
        setHotelId(hId);
        await fetchCampaigns(hId);
        await fetchCategoryMenu(hId); 
      }
      setIsLoading(false);
    };
    initPage();
  }, []);

  const fetchCampaigns = async (hId: string) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/upsells?hotelId=${hId}`);
      if (res.ok) setCampaigns(await res.json());
    } catch (e) {}
  };

  const fetchCategoryMenu = async (hId: string) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/menu?hotelId=${hId}`);
      if (res.ok) {
        const data = await res.json();
        setMenuCategories(data);
        if (data.length > 0) setExpandedCats({ [data[0].id]: true });
      }
    } catch (e) {}
  };

  const itemMap = useMemo(() => {
    const map = new Map<string, any>();
    menuCategories.forEach(cat => {
      cat.items?.forEach((i: any) => map.set(i.id, i));
    });
    return map;
  }, [menuCategories]);

  const toggleCategory = (catId: string) => {
    setExpandedCats(prev => ({ ...prev, [catId]: !prev[catId] }));
  };

  const handleToggleItem = (item: any) => {
    if (activeTab === "COLLECTION") {
      setCollectionData(prev => {
        const current = prev[collectionPosition];
        const exists = current.items.find(i => i.id === item.id);
        const newItems = exists 
            ? current.items.filter(i => i.id !== item.id) 
            : [...current.items, { id: item.id, name: item.name, price: item.price, quantity: 1, tag: "", overridePrice: "" }];
        return { ...prev, [collectionPosition]: { ...current, items: newItems } };
      });
    } else if (activeTab === "NESTED_COLLECTION") {
      setNestedSubcats(prev => prev.map(sub => {
        if (sub.id === activeSubcatId) {
          const exists = sub.items.find((i:any) => i.id === item.id);
          const newItems = exists ? sub.items.filter((i:any) => i.id !== item.id) : [...sub.items, { id: item.id, name: item.name, price: item.price, quantity: 1, tag: "", overridePrice: "" }];
          return { ...sub, items: newItems };
        }
        return sub;
      }));
    } else {
      setSelectedItems(prev => {
        const exists = prev.find(i => i.id === item.id);
        if (exists) return prev.filter(i => i.id !== item.id);
        return [...prev, { id: item.id, name: item.name, price: item.price, quantity: 1, tag: "", overridePrice: "" }];
      });
    }
  };

  const handleUpdateItemParams = (id: string, field: 'tag' | 'quantity' | 'overridePrice', value: any) => {
    if (activeTab === "COLLECTION") {
      setCollectionData(prev => {
        const current = prev[collectionPosition];
        const newItems = current.items.map(item => item.id === id ? { ...item, [field]: value } : item);
        return { ...prev, [collectionPosition]: { ...current, items: newItems } };
      });
    } else if (activeTab === "NESTED_COLLECTION") {
      setNestedSubcats(prev => prev.map(sub => {
        if (sub.id === activeSubcatId) {
          const newItems = sub.items.map((i:any) => i.id === id ? { ...i, [field]: value } : i);
          return { ...sub, items: newItems };
        }
        return sub;
      }));
    } else {
      setSelectedItems(prev => prev.map(item => item.id === id ? { ...item, [field]: value } : item));
    }
  };

  const handleTitleChange = (val: string) => {
    if (activeTab === "COLLECTION") {
      setCollectionData(prev => ({ ...prev, [collectionPosition]: { ...prev[collectionPosition], title: val } }));
    } else {
      setTitle(val);
    }
  };

  const handleImageChange = (val: string) => {
    if (activeTab === "COLLECTION") {
      setCollectionData(prev => ({ ...prev, [collectionPosition]: { ...prev[collectionPosition], imageUrl: val } }));
    } else {
      setImageUrl(val);
    }
  };

  // Add & Remove Subcategories
  const handleAddSubcategory = () => {
    const newId = `sub-${Date.now()}`;
    setNestedSubcats(prev => [...prev, { id: newId, name: "", imageUrl: "", items: [] }]);
    setActiveSubcatId(newId);
  };
  const handleRemoveSubcategory = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setNestedSubcats(prev => {
      const filtered = prev.filter(s => s.id !== id);
      if (activeSubcatId === id) setActiveSubcatId(filtered[0]?.id || "");
      return filtered;
    });
  };

  useEffect(() => {
    const query = searchQuery.trim();
    if (query.length < 3) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    const delayDebounceFn = setTimeout(async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/menu/search?hotelId=${hotelId}&q=${encodeURIComponent(query)}`);
        if (res.ok) setSearchResults(await res.json());
      } catch (e) {} finally { setIsSearching(false); }
    }, 600);
    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, hotelId]);

  const handleSaveCampaign = async () => {
    if (activeTab === "NESTED_COLLECTION") {
      let allItemsCount = 0;
      nestedSubcats.forEach(s => allItemsCount += s.items.length);
      if (allItemsCount === 0) return toast.error("Please add items to at least one subcategory.");
      if (nestedSubcats.some(s => !s.name.trim())) return toast.error("All subcategories must have a name.");
    } else {
      if (activeItems.length === 0) return toast.error("Please select at least one item from the menu.");
    }
    
    let finalTitle = activeTitle.trim();
    if (!finalTitle) {
      if (activeTab === "PAIRING") finalTitle = "Perfect Match!";
      else if (activeTab === "CART_VALUE") finalTitle = "Special Offer Unlocked!";
      else return toast.error("A Title is required.");
    }

    if (activeTab === "COLLECTION" && (collectionPosition === "TOP" || collectionPosition === "BOTTOM") && !activeImage.trim()) {
      return toast.error("Thumbnail Image is strictly mandatory for Top Banner and Bottom Box collections!");
    }

    if (activeTab === "PAIRING" && !triggerItem) return toast.error("Please select a trigger item for this pairing.");
    if (activeTab === "SMART_BUNDLE" && !discountedPrice) return toast.error("Please set a bundle override price.");
    if (activeTab === "CART_VALUE" && !cartThreshold) return toast.error("Please set the Cart Value Threshold.");

    setIsSaving(true);

    let itemTags: Record<string, string> = {};
    let bundleItems = activeItems.map(i => ({ 
      itemId: i.id, 
      quantity: i.quantity || 1,
      tag: i.tag || "",
      overridePrice: i.overridePrice ? parseFloat(i.overridePrice.toString()) : null
    }));
    let offerIds = activeItems.map(i => i.id);

    if (activeTab === "COLLECTION") {
      activeItems.forEach(i => { if (i.tag) itemTags[i.id] = i.tag; });
      itemTags['__collectionPosition'] = collectionPosition; 
    }

    const safeOfferIds = offerIds.length > 0 ? JSON.stringify(offerIds) : "[]";
    const safeItemTags = Object.keys(itemTags).length > 0 ? JSON.stringify(itemTags) : "{}";
    const safeBundleItems = bundleItems.length > 0 ? JSON.stringify(bundleItems) : "[]";
    const safeSubcategories = activeTab === "NESTED_COLLECTION" ? JSON.stringify(nestedSubcats) : "[]";

    const payload = {
      hotelId,
      type: activeTab,
      title: finalTitle,
      imageUrl: ((activeTab === "COLLECTION" && collectionPosition !== "TEXT") || activeTab === "SMART_BUNDLE" || activeTab === "NESTED_COLLECTION") ? activeImage.trim() : "", 
      collectionPosition: activeTab === "COLLECTION" ? collectionPosition : "", 
      triggerItemId: activeTab === "PAIRING" ? triggerItem?.id : null,
      offerItemIds: safeOfferIds,
      itemTags: safeItemTags,
      cartThreshold: parseFloat(cartThreshold) || 0,
      cartDiscountPercent: parseFloat(cartDiscountPercent) || 0, 
      discountedPrice: parseFloat(discountedPrice) || 0, 
      bundleItems: safeBundleItems, 
      subcategories: safeSubcategories,
      popupDelay: parseInt(popupDelay) || 0,
      isActive: true
    };

    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/upsells`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
      });
      if (res.ok) {
        toast.success("Rule Deployed Successfully! 🚀");
        setIsModalOpen(false);
        resetForm();
        fetchCampaigns(hotelId!);
      } else {
        toast.error("Failed to save to database.");
      }
    } catch (e) { toast.error("Network Error."); } finally { setIsSaving(false); }
  };

  const resetForm = () => {
    setTitle(""); setImageUrl(""); setTriggerItem(null); setSelectedItems([]); setSearchQuery(""); 
    setCartThreshold(""); setDiscountedPrice(""); setCartDiscountPercent(""); setCollectionPosition("TOP");
    setPopupDelay("0");
    const newSubId = `sub-${Date.now()}`;
    setNestedSubcats([{ id: newSubId, name: '', imageUrl: '', items: [] }]);
    setActiveSubcatId(newSubId);
    setCollectionData({
      TOP: { title: "", imageUrl: "", items: [] },
      TEXT: { title: "", imageUrl: "", items: [] },
      BOTTOM: { title: "", imageUrl: "", items: [] }
    });
  };

  const toggleStatus = async (id: string, currentStatus: boolean) => {
    try {
      await fetch(`${BACKEND_URL}/api/admin/upsells/${id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: !currentStatus })
      });
      fetchCampaigns(hotelId!);
      toast.success(currentStatus ? "Rule Paused" : "Rule Activated");
    } catch (e) {}
  };

  const confirmDelete = async () => {
    setIsDeleting(true);
    try {
      await fetch(`${BACKEND_URL}/api/admin/upsells/${deleteModal.id}`, { method: "DELETE" });
      fetchCampaigns(hotelId!);
      toast.success("Rule Removed");
      setDeleteModal({ isOpen: false, id: "", title: "" });
    } catch (e) { toast.error("Failed to delete."); } finally { setIsDeleting(false); }
  };

  const actualBundleTotal = activeItems.reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0);

  const tabInfo = {
    COLLECTION: { icon: PackageOpen, color: "text-purple-600", bg: "bg-purple-50", border: "border-purple-200", title: "Standard Collections", desc: "Create Top Banners, Text Rows, or Bottom Boxes.", profit: "Increases conversions by organizing menu items." },
    NESTED_COLLECTION: { icon: Layers, color: "text-indigo-600", bg: "bg-indigo-50", border: "border-indigo-200", title: "Nested Categories", desc: "Create a Parent Category (e.g. Indian) holding Subcategories (e.g. Rice, Fish).", profit: "Perfect for massive menus. Drastically reduces customer scrolling fatigue." },
    WELCOME_POPUP: { icon: BellRing, color: "text-pink-600", bg: "bg-pink-50", border: "border-pink-200", title: "Welcome Popups", desc: "Trigger a recommendation popup X seconds after the user opens the menu.", profit: "The ultimate psychological hook for high-margin specials." },
    PAIRING: { icon: LinkIcon, color: "text-blue-600", bg: "bg-blue-50", border: "border-blue-200", title: "Smart Pairings", desc: "Suggest an item when a specific trigger is added (Buy Burger -> Suggest Cola).", profit: "Boosts Average Order Value (AOV) by 15-20%." },
    CART_VALUE: { icon: ShoppingCart, color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200", title: "Cart Drops", desc: "Unlock special discounts when a customer spends a certain amount.", profit: "Pushes customers to add 'just one more item' to unlock the deal." },
    SMART_BUNDLE: { icon: Zap, color: "text-amber-600", bg: "bg-amber-50", border: "border-amber-200", title: "Smart Bundles", desc: "Group items and offer a bulk discount.", profit: "Liquidates inventory faster while keeping margins high." }
  };

  const tabCampaigns = campaigns.filter(c => c.type === activeTab);
  const visibleCampaigns = tabCampaigns.slice(0, visibleCampaignsCount);
  const hasMoreCampaigns = tabCampaigns.length > visibleCampaignsCount;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center font-black text-emerald-500 animate-pulse">
        Loading Growth Engine...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8faf9] p-4 sm:p-6 md:p-10 relative overflow-x-hidden overflow-y-auto pb-32">
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-emerald-400/10 rounded-full blur-[120px] pointer-events-none fixed"></div>

      <div className="max-w-7xl mx-auto relative z-10">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 animate-slide-down">
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Wand2 size={28} className="text-emerald-500"/> Growth Engine
            </h1>
            <p className="text-slate-500 font-medium text-xs md:text-sm mt-1 max-w-xl">
              Deploy algorithmic upsells, bundles, and premium menu collections to boost your Average Order Value (AOV).
            </p>
          </div>
          <button 
            onClick={() => { resetForm(); setIsModalOpen(true); }} 
            className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-3.5 rounded-xl font-black uppercase tracking-widest text-xs shadow-[0_10px_20px_rgba(0,0,0,0.1)] flex items-center justify-center gap-2 active:scale-95 transition-all shrink-0 w-full md:w-auto"
          >
            <Plus size={16}/> Create New Rule
          </button>
        </div>

        {/* TAB SWITCHER */}
        <div className="flex gap-2 mb-6 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm w-full md:w-fit overflow-x-auto custom-scrollbar animate-fade-in">
          <button onClick={() => setActiveTab("COLLECTION")} className={`px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === "COLLECTION" ? 'bg-purple-100 text-purple-700 shadow-sm' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}><PackageOpen size={16}/> Collections</button>
          <button onClick={() => setActiveTab("NESTED_COLLECTION")} className={`px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === "NESTED_COLLECTION" ? 'bg-indigo-100 text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}><Layers size={16}/> Subcategories</button>
          <button onClick={() => setActiveTab("WELCOME_POPUP")} className={`px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === "WELCOME_POPUP" ? 'bg-pink-100 text-pink-700 shadow-sm' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}><BellRing size={16}/> Popups</button>
          <button onClick={() => setActiveTab("PAIRING")} className={`px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === "PAIRING" ? 'bg-blue-100 text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}><LinkIcon size={16}/> Pairings</button>
          <button onClick={() => setActiveTab("CART_VALUE")} className={`px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === "CART_VALUE" ? 'bg-emerald-100 text-emerald-700 shadow-sm' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}><ShoppingCart size={16}/> Cart Drops</button>
          <button onClick={() => setActiveTab("SMART_BUNDLE")} className={`px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === "SMART_BUNDLE" ? 'bg-amber-100 text-amber-700 shadow-sm' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}><Zap size={16}/> Bundles</button>
        </div>

        {/* THE PROFIT PLAYBOOK */}
        <div className={`mb-8 p-4 md:p-5 rounded-[1.5rem] border shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-slide-up ${tabInfo[activeTab].bg} ${tabInfo[activeTab].border}`}>
           <div className="flex items-start gap-4 flex-1">
             <div className={`w-12 h-12 rounded-full flex items-center justify-center bg-white shadow-sm shrink-0 border ${tabInfo[activeTab].border}`}>
               {React.createElement(tabInfo[activeTab].icon, { size: 24, className: tabInfo[activeTab].color.replace('text-', '') })}
             </div>
             <div>
               <h3 className={`text-lg font-black ${tabInfo[activeTab].color}`}>{tabInfo[activeTab].title}</h3>
               <p className={`text-xs font-bold ${tabInfo[activeTab].color} opacity-80 mt-1 leading-relaxed max-w-2xl`}>{tabInfo[activeTab].desc}</p>
             </div>
           </div>
           <div className="bg-white/60 backdrop-blur-sm p-3 rounded-xl border border-white flex items-center gap-2 shrink-0 md:max-w-[250px]">
             <TrendingUp size={20} className={`${tabInfo[activeTab].color} shrink-0`} />
             <p className={`text-[10px] font-black uppercase tracking-widest ${tabInfo[activeTab].color} leading-snug`}>{tabInfo[activeTab].profit}</p>
           </div>
        </div>

        {/* 🚨 THE 25% SMALLER CAMPAIGN CARDS GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 animate-fade-in">
          {visibleCampaigns.map((camp) => {
            const parsedBundle = JSON.parse(camp.bundleItems || "[]");
            const parsedTags = JSON.parse(camp.itemTags || "{}");
            const triggerItemName = itemMap.get(camp.triggerItemId)?.name || "Deleted Item";
            
            const colPos = camp.collectionPosition || parsedTags['__collectionPosition'] || "TOP";
            const isTop = colPos === "TOP";
            const isText = colPos === "TEXT";
            
            return (
              <div key={camp.id} className="bg-white rounded-[1.25rem] shadow-sm border border-slate-200 hover:shadow-xl hover:border-emerald-200 transition-all relative overflow-hidden flex flex-col group">
                
                {/* Image Rendering */}
                {camp.imageUrl && (activeTab === "SMART_BUNDLE" || activeTab === "NESTED_COLLECTION" || activeTab === "WELCOME_POPUP" || (activeTab === "COLLECTION" && !isText)) && (
                  <div className="w-full h-28 bg-slate-100 relative shrink-0 border-b border-slate-100">
                     <img src={camp.imageUrl} alt={camp.title} className="w-full h-full object-cover" />
                     <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                  </div>
                )}

                <div className="p-4 flex flex-col flex-1">
                  
                  {/* Status & Labels */}
                  <div className={`flex justify-between items-start mb-3 relative z-10 ${camp.imageUrl && !isText ? '-mt-10' : ''}`}>
                    <div className="flex flex-col gap-1.5 items-start">
                       <span className={`px-2.5 py-1 rounded-md text-[8px] font-black uppercase tracking-widest border shadow-sm ${camp.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                         {camp.isActive ? '🟢 Active' : '⏸️ Paused'}
                       </span>
                       
                       {activeTab === "COLLECTION" && (
                         <span className={`px-2 py-1 rounded-md text-[7px] font-black uppercase tracking-widest border shadow-sm ${isTop ? 'bg-purple-100 text-purple-700 border-purple-200' : isText ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                           {isTop ? 'Top Banner' : isText ? 'Text Row' : 'Bottom Box'}
                         </span>
                       )}
                    </div>
                    
                    <button onClick={() => setDeleteModal({isOpen: true, id: camp.id, title: camp.title})} className={`hover:text-rose-500 hover:bg-rose-50 p-1.5 rounded-lg transition-colors ${camp.imageUrl && !isText ? 'bg-white/20 backdrop-blur text-white border border-white/30' : 'text-slate-300'}`}>
                      <Trash2 size={14}/>
                    </button>
                  </div>

                  <h3 className={`text-[15px] font-black leading-tight mb-3 relative z-10 ${camp.imageUrl && !isText ? 'text-white drop-shadow-md' : 'text-slate-900'}`}>
                    {camp.title}
                  </h3>
                  
                  {/* Rule Details Container */}
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 mb-4 relative z-10 flex-1 shadow-inner flex flex-col">
                    
                    {camp.type === "WELCOME_POPUP" && (
                      <div className="mb-2 pb-2 border-b border-slate-200 shrink-0">
                        <span className="text-[8px] font-black uppercase tracking-widest text-pink-500 flex items-center gap-1 mb-1">
                          <Clock size={10}/> Delay Config:
                        </span>
                        <p className="text-xs font-black text-slate-800 line-clamp-1">Triggers after {camp.popupDelay}s</p>
                      </div>
                    )}

                    {camp.type === "NESTED_COLLECTION" && (
                      <div className="mb-2 pb-2 border-b border-slate-200 shrink-0">
                        <span className="text-[8px] font-black uppercase tracking-widest text-indigo-500 flex items-center gap-1 mb-1">
                          <Layers size={10}/> Contains:
                        </span>
                        <p className="text-xs font-black text-slate-800 line-clamp-1">{JSON.parse(camp.subcategories || "[]").length} Subcategories</p>
                      </div>
                    )}

                    {camp.type === "PAIRING" && (
                      <div className="mb-2 pb-2 border-b border-slate-200 shrink-0">
                        <span className="text-[8px] font-black uppercase tracking-widest text-blue-500 flex items-center gap-1 mb-1">
                          <ShoppingCart size={10}/> If Added:
                        </span>
                        <p className="text-xs font-black text-slate-800 line-clamp-1">{triggerItemName}</p>
                      </div>
                    )}

                    {camp.type === "CART_VALUE" && (
                      <div className="mb-2 pb-2 border-b border-slate-200 shrink-0">
                        <span className="text-[8px] font-black uppercase tracking-widest text-emerald-600 flex items-center gap-1 mb-1">
                          <Zap size={10}/> Cart Reaches: <span className="text-emerald-700 text-xs">₹{camp.cartThreshold}</span>
                        </span>
                        {camp.cartDiscountPercent > 0 && (
                          <span className="bg-emerald-100 text-emerald-800 text-[9px] font-black px-1.5 py-0.5 rounded inline-block mt-0.5">
                            {camp.cartDiscountPercent}% OFF Cart
                          </span>
                        )}
                      </div>
                    )}

                    <span className="text-[8px] font-black uppercase tracking-widest text-slate-400 mb-1.5 flex items-center gap-1 shrink-0">
                      <PackageOpen size={10}/> {camp.type === "PAIRING" ? "Then Suggest:" : "Items Attached:"}
                    </span>
                    
                    <div className="space-y-1.5 mt-1 max-h-[100px] overflow-y-auto custom-scrollbar pr-1 flex-1">
                      {/* For nested collections, we just map out the subcategories instead of raw items here to save space */}
                      {camp.type === "NESTED_COLLECTION" ? (
                         JSON.parse(camp.subcategories || "[]").map((sub: any, idx: number) => (
                           <div key={idx} className="flex justify-between items-center bg-white p-1.5 rounded-lg border border-slate-100 shadow-sm">
                             <div className="flex flex-col flex-1 pr-1 min-w-0">
                               <span className="text-[9px] font-black text-slate-700 leading-tight truncate">{sub.name}</span>
                             </div>
                             <span className="text-[8px] font-bold text-slate-400 shrink-0">{sub.items?.length || 0} Items</span>
                           </div>
                         ))
                      ) : (
                         parsedBundle.map((b: any, idx: number) => {
                           const itemData = itemMap.get(b.itemId);
                           if (!itemData) return null;
                           return (
                             <div key={idx} className="flex justify-between items-center bg-white p-1.5 rounded-lg border border-slate-100 shadow-sm">
                               <div className="flex flex-col flex-1 pr-1 min-w-0">
                                 <span className="text-[9px] font-black text-slate-700 leading-tight truncate">
                                   {b.quantity > 1 && <span className="text-amber-500 mr-1">{b.quantity}x</span>}
                                   {itemData.name}
                                 </span>
                               </div>
                               <div className="flex flex-col items-end shrink-0">
                                 {b.overridePrice ? (
                                   <>
                                     <span className="text-[7px] line-through text-slate-400 font-bold">₹{itemData.price}</span>
                                     <span className="text-[9px] font-black text-emerald-600">₹{b.overridePrice}</span>
                                   </>
                                 ) : (
                                   <span className="text-[9px] font-bold text-slate-500">₹{itemData.price}</span>
                                 )}
                               </div>
                             </div>
                           )
                         })
                      )}
                    </div>

                    {camp.type === "SMART_BUNDLE" && (
                      <div className="mt-2 pt-2 border-t border-amber-200 flex justify-between items-center bg-amber-50 p-2 rounded-xl shrink-0">
                        <span className="text-[8px] font-black uppercase tracking-widest text-amber-800">Bundle Price</span>
                        <span className="text-sm font-black text-amber-600">₹{camp.discountedPrice}</span>
                      </div>
                    )}
                  </div>

                  <button onClick={() => toggleStatus(camp.id, camp.isActive)} className={`w-full py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all relative z-10 flex items-center justify-center gap-1.5 ${camp.isActive ? 'bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800' : 'bg-slate-900 text-white hover:bg-black shadow-[0_5px_15px_rgba(0,0,0,0.15)]'}`}>
                    {camp.isActive ? 'Pause Rule' : <><Zap size={12}/> Activate</>}
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        {hasMoreCampaigns && (
           <div className="flex justify-center mt-8 animate-fade-in">
             <button onClick={() => setVisibleCampaignsCount(prev => prev + 6)} className="bg-white border border-slate-200 text-slate-600 px-8 py-3 rounded-full text-xs font-black uppercase tracking-widest shadow-sm hover:bg-slate-50 hover:shadow-md transition-all flex items-center gap-2">
                Show More <ChevronDown size={16}/>
             </button>
           </div>
        )}

        {/* Empty State */}
        {tabCampaigns.length === 0 && (
           <div className="col-span-full py-20 flex flex-col items-center text-center bg-white rounded-[1.5rem] border border-dashed border-slate-300 shadow-sm">
              <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${tabInfo[activeTab].bg} ${tabInfo[activeTab].color}`}>
                {React.createElement(tabInfo[activeTab].icon, { size: 28 })}
              </div>
              <h3 className="text-lg font-black text-slate-900">No {tabInfo[activeTab].title} Yet</h3>
              <p className="text-xs font-medium text-slate-500 mt-2 max-w-xs leading-relaxed">
                Click "Create New Rule" above to build your first {tabInfo[activeTab].title.toLowerCase()} and watch your revenue grow.
              </p>
           </div>
        )}
      </div>

      {/* 🚨 DELETE CONFIRMATION MODAL */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-fade-in" onClick={() => !isDeleting && setDeleteModal({isOpen: false, id: "", title: ""})}></div>
          <div className="bg-white rounded-[2rem] p-6 w-full max-w-sm relative z-10 animate-slide-up shadow-2xl flex flex-col items-center text-center">
             <div className="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mb-4 border border-rose-100">
               <AlertTriangle size={28} className="text-rose-500"/>
             </div>
             <h3 className="text-xl font-black text-slate-900 mb-2">Delete Rule?</h3>
             <p className="text-sm font-medium text-slate-500 mb-6">
               Are you sure you want to remove <span className="font-bold text-slate-800">"{deleteModal.title}"</span>? This will instantly remove it from the customer menu.
             </p>
             <div className="flex gap-3 w-full">
               <button disabled={isDeleting} onClick={() => setDeleteModal({isOpen: false, id: "", title: ""})} className="flex-1 py-3.5 bg-slate-100 text-slate-600 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-colors disabled:opacity-50">Cancel</button>
               <button disabled={isDeleting} onClick={confirmDelete} className="flex-1 py-3.5 bg-rose-500 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-rose-600 shadow-lg shadow-rose-500/30 transition-all disabled:opacity-50 flex justify-center items-center gap-2">
                 {isDeleting ? <Loader2 size={16} className="animate-spin"/> : "Delete"}
               </button>
             </div>
          </div>
        </div>
      )}

      {/* 🚨 ADVANCED CREATION MODAL 🚨 */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex flex-col lg:items-center lg:justify-center p-0 lg:p-4 animate-fade-in">
          <div className="bg-white lg:rounded-[2rem] shadow-2xl w-full h-[100dvh] lg:h-auto lg:max-w-6xl lg:max-h-[90vh] flex flex-col overflow-hidden animate-slide-up">
            
            <div className="p-4 md:p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
              <h2 className="font-black text-lg md:text-xl text-slate-900 flex items-center gap-2">
                {React.createElement(tabInfo[activeTab].icon, { size: 24, className: tabInfo[activeTab].color.replace('text-', '') })}
                Create {tabInfo[activeTab].title}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="w-8 h-8 bg-white text-slate-400 rounded-full flex items-center justify-center hover:bg-slate-100 border border-slate-200 shadow-sm"><X size={16}/></button>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col-reverse lg:flex-row bg-white relative">
              
              <div className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-6 space-y-5 lg:border-r border-slate-100 pb-32 lg:pb-6">
                
                <div className={`p-4 rounded-xl border flex items-start gap-3 ${tabInfo[activeTab].bg} ${tabInfo[activeTab].border}`}>
                  <Lightbulb size={20} className={`${tabInfo[activeTab].color} shrink-0 mt-0.5`} />
                  <p className={`text-[11px] font-bold ${tabInfo[activeTab].color} leading-relaxed`}><span className="font-black uppercase tracking-widest text-[9px] block mb-1">How it works</span>{tabInfo[activeTab].desc}</p>
                </div>

                {activeTab === "COLLECTION" && (
                  <div className="bg-purple-50/50 p-4 rounded-2xl border border-purple-100 shadow-sm">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-purple-800 mb-3">Where should this appear?</label>
                    <div className="flex gap-2">
                       <button onClick={() => setCollectionPosition("TOP")} className={`flex-1 py-3 px-1 rounded-xl border flex flex-col items-center text-center gap-1.5 transition-all ${collectionPosition === "TOP" ? 'bg-purple-600 text-white shadow-md border-purple-700' : 'bg-white text-slate-500 hover:border-purple-300'}`}>
                         <LayoutTemplate size={18} /> <span className="text-[9px] font-black uppercase tracking-widest leading-none">Top<br/>Banner</span>
                       </button>
                       <button onClick={() => setCollectionPosition("TEXT")} className={`flex-1 py-3 px-1 rounded-xl border flex flex-col items-center text-center gap-1.5 transition-all ${collectionPosition === "TEXT" ? 'bg-purple-600 text-white shadow-md border-purple-700' : 'bg-white text-slate-500 hover:border-purple-300'}`}>
                         <Type size={18} /> <span className="text-[9px] font-black uppercase tracking-widest leading-none">Text Row<br/>(Picks)</span>
                       </button>
                       <button onClick={() => setCollectionPosition("BOTTOM")} className={`flex-1 py-3 px-1 rounded-xl border flex flex-col items-center text-center gap-1.5 transition-all ${collectionPosition === "BOTTOM" ? 'bg-purple-600 text-white shadow-md border-purple-700' : 'bg-white text-slate-500 hover:border-purple-300'}`}>
                         <Grid2X2 size={18} /> <span className="text-[9px] font-black uppercase tracking-widest leading-none">Bottom<br/>Box</span>
                       </button>
                    </div>
                  </div>
                )}

                {/* Parent Image Config */}
                {((activeTab === "COLLECTION" && collectionPosition !== "TEXT") || activeTab === "SMART_BUNDLE" || activeTab === "WELCOME_POPUP" || activeTab === "NESTED_COLLECTION") && (
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 shadow-inner">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Main Cover Image URL</label>
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-16 rounded-xl border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
                        {activeImage ? <img src={activeImage} alt="Preview" className="w-full h-full object-cover"/> : <ImageIcon size={24} className="text-slate-300"/>}
                      </div>
                      <input type="text" placeholder="https://... (Paste image link here)" value={activeImage} onChange={(e) => handleImageChange(e.target.value)} className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-3.5 text-sm font-bold text-slate-800 focus:outline-none focus:border-emerald-500 transition-colors shadow-sm" />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">
                    Customer Facing Title {(activeTab === 'PAIRING' || activeTab === 'CART_VALUE') && <span className="text-slate-300 font-normal lowercase">(Optional)</span>}
                  </label>
                  <input type="text" placeholder={activeTab === "COLLECTION" ? (collectionPosition === "TEXT" ? "e.g., Today's Picks For You" : "e.g., Bengali Specials") : activeTab === "NESTED_COLLECTION" ? "e.g., Indian Breads & Rice" : "e.g., Special Offer!"} value={activeTitle} onChange={(e) => handleTitleChange(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3.5 text-sm font-bold text-slate-800 focus:outline-none focus:border-emerald-500 transition-colors" />
                </div>

                {/* 🚨 WELCOME POPUP CONFIG */}
                {activeTab === "WELCOME_POPUP" && (
                   <div className="bg-pink-50/50 p-4 md:p-5 rounded-2xl border border-pink-100 shadow-sm">
                     <label className="block text-[10px] font-black uppercase tracking-widest text-pink-800 mb-1.5 flex items-center gap-1">
                       <Clock size={12}/> Delay Timer (Seconds)
                     </label>
                     <input type="number" min="0" placeholder="e.g. 5" value={popupDelay} onChange={(e) => setPopupDelay(e.target.value)} className="w-full bg-white border border-pink-200 rounded-xl px-4 py-3 text-sm font-black text-pink-900 shadow-sm focus:outline-none focus:border-pink-500" />
                     <p className="text-[9px] font-bold text-slate-400 mt-2">Set to 0 to show instantly upon opening. Set to 15 to trigger after 15 seconds of browsing.</p>
                   </div>
                )}

                {/* 🚨 NESTED CATEGORY BUILDER */}
                {activeTab === "NESTED_COLLECTION" && (
                   <div className="bg-indigo-50/50 p-4 md:p-5 rounded-2xl border border-indigo-100 shadow-sm space-y-4">
                     <div className="flex justify-between items-center border-b border-indigo-100 pb-2">
                       <label className="text-[10px] font-black uppercase tracking-widest text-indigo-800">Subcategories Editor</label>
                       <button onClick={handleAddSubcategory} className="text-[9px] font-black bg-indigo-600 text-white px-3 py-1.5 rounded-lg flex items-center gap-1 hover:bg-indigo-700 active:scale-95"><PlusCircle size={12}/> Add Group</button>
                     </div>
                     <div className="space-y-3 max-h-[300px] overflow-y-auto custom-scrollbar pr-1">
                        {nestedSubcats.map((sub, idx) => (
                           <div key={sub.id} onClick={() => setActiveSubcatId(sub.id)} className={`p-3 rounded-xl border transition-all cursor-pointer ${activeSubcatId === sub.id ? 'bg-white border-indigo-400 shadow-md ring-2 ring-indigo-100' : 'bg-white/60 border-slate-200 hover:bg-white'}`}>
                              <div className="flex justify-between items-center mb-3">
                                 <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Group #{idx + 1}</span>
                                 {nestedSubcats.length > 1 && <button onClick={(e) => handleRemoveSubcategory(sub.id, e)} className="text-slate-400 hover:text-rose-500"><Trash2 size={12}/></button>}
                              </div>
                              <div className="space-y-2">
                                <input type="text" placeholder="Subcategory Name (e.g. Fish Items)" value={sub.name} onChange={(e) => {
                                  setNestedSubcats(prev => prev.map(s => s.id === sub.id ? {...s, name: e.target.value} : s));
                                }} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-400" />
                                <div className="flex gap-2">
                                   <div className="w-8 h-8 rounded border border-slate-200 bg-slate-50 shrink-0 overflow-hidden flex items-center justify-center">
                                      {sub.imageUrl ? <img src={sub.imageUrl} className="w-full h-full object-cover"/> : <ImageIcon size={14} className="text-slate-300"/>}
                                   </div>
                                   <input type="text" placeholder="Image URL (Optional)" value={sub.imageUrl} onChange={(e) => {
                                     setNestedSubcats(prev => prev.map(s => s.id === sub.id ? {...s, imageUrl: e.target.value} : s));
                                   }} className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-400" />
                                </div>
                              </div>
                              <div className="mt-3 flex items-center justify-between">
                                 <span className="text-[9px] font-bold text-slate-500">{sub.items.length} Items Selected</span>
                                 {activeSubcatId === sub.id ? (
                                   <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest flex items-center gap-1"><CheckCircle2 size={12}/> Currently Editing</span>
                                 ) : (
                                   <span className="text-[9px] font-bold text-indigo-500 uppercase tracking-widest">Click to edit items</span>
                                 )}
                              </div>
                           </div>
                        ))}
                     </div>
                   </div>
                )}

                {/* PAIRING TRIGGER SELECTOR */}
                {activeTab === "PAIRING" && (
                  <div className="bg-blue-50/50 p-4 md:p-5 rounded-2xl border border-blue-100 shadow-sm">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-blue-800 mb-3">If Customer Adds (Trigger Item) ➔</label>
                    {triggerItem ? (
                      <div className="flex justify-between items-center bg-white p-3 md:p-4 rounded-xl border border-blue-200 shadow-sm">
                        <span className="text-sm font-black text-slate-800">{triggerItem.name}</span>
                        <button onClick={() => setTriggerItem(null)} className="text-[10px] font-black uppercase text-rose-500 bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-100 active:scale-95">Change</button>
                      </div>
                    ) : (
                      <div className="text-xs font-bold text-blue-500 bg-white p-5 rounded-xl border border-dashed border-blue-200 text-center flex flex-col items-center justify-center gap-2">
                        <LinkIcon size={20} className="text-blue-300"/>
                        Select exactly 1 Trigger Item from the menu on the right
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "CART_VALUE" && (
                  <div className="bg-emerald-50/30 p-4 md:p-5 rounded-2xl border border-emerald-100 space-y-4 shadow-sm">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-emerald-800 mb-1.5 flex items-center gap-1">
                        <ShoppingCart size={12}/> Cart Threshold Limit (₹)
                      </label>
                      <input type="number" placeholder="e.g., 999" value={cartThreshold} onChange={(e) => setCartThreshold(e.target.value)} className="w-full bg-white border border-emerald-200 rounded-xl px-4 py-3.5 text-sm font-black text-emerald-900 shadow-sm focus:outline-none focus:border-emerald-500" />
                    </div>
                    <div className="pt-3 border-t border-emerald-100">
                      <label className="block text-[10px] font-black uppercase tracking-widest text-emerald-800 mb-1.5 flex items-center gap-1">
                        <Percent size={12}/> Total Cart Discount % (Optional)
                      </label>
                      <input type="number" placeholder="e.g., 5 for 5% off" value={cartDiscountPercent} onChange={(e) => setCartDiscountPercent(e.target.value)} className="w-full bg-white border border-emerald-200 rounded-xl px-4 py-3.5 text-sm font-black text-emerald-900 shadow-sm focus:outline-none focus:border-emerald-500" />
                      <p className="text-[9px] font-bold text-slate-400 mt-2 leading-relaxed">You can offer a total cart % discount, OR drop specific item prices below, OR BOTH!</p>
                    </div>
                  </div>
                )}

                {/* SELECTED ITEMS DISPLAY (Changes context based on active tab) */}
                <div className="bg-slate-50 p-4 md:p-5 rounded-2xl border border-slate-100 shadow-inner">
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-3 border-b border-slate-200 pb-2 flex justify-between items-center">
                    <span>{activeTab === "PAIRING" ? "Then Suggest These Items (Upsells)" : activeTab === "NESTED_COLLECTION" ? "Items in Current Subcategory" : "Selected Items Configuration"}</span>
                    {activeTab === "NESTED_COLLECTION" && <span className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">{nestedSubcats.find(s=>s.id===activeSubcatId)?.name || 'Unnamed Group'}</span>}
                  </label>
                  
                  {activeItems.length === 0 ? (
                    <div className="py-8 flex flex-col items-center justify-center text-slate-400">
                       <PackageOpen size={28} className="mb-2 opacity-30"/>
                       <p className="text-xs font-bold text-center">Select items from the menu <br/><span className="hidden lg:inline">on the right</span><span className="lg:hidden">above</span> to add them.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {activeItems.map((item) => (
                        <div key={item.id} className="bg-white p-3 md:p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-3">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-black text-slate-800 pr-2">{item.name}</span>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded">Base: ₹{item.price}</span>
                              <button onClick={() => handleToggleItem(item)} className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-full transition-colors"><X size={14}/></button>
                            </div>
                          </div>
                          
                          <div className="flex flex-wrap gap-2">
                            {(activeTab === "COLLECTION" || activeTab === "NESTED_COLLECTION") && (
                              <>
                                <div className="flex items-center gap-2 flex-1 min-w-[130px]">
                                  <Tag size={12} className="text-slate-400"/>
                                  <input type="text" placeholder="Tag (e.g., Best Seller)" value={item.tag || ""} onChange={(e) => handleUpdateItemParams(item.id, 'tag', e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-purple-400 focus:bg-white" />
                                </div>
                                <div className="flex items-center gap-2 w-[140px]">
                                  <span className="text-[10px] font-black uppercase text-slate-400">Override: ₹</span>
                                  <input type="number" placeholder={item.price.toString()} value={item.overridePrice || ""} onChange={(e) => handleUpdateItemParams(item.id, 'overridePrice', e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-2 text-xs font-black text-slate-700 outline-none focus:border-purple-400 focus:bg-white" />
                                </div>
                              </>
                            )}

                            {activeTab === "CART_VALUE" && (
                              <div className="flex items-center gap-2 w-full bg-emerald-50/50 p-2.5 rounded-lg border border-emerald-100">
                                <Zap size={14} className="text-emerald-500"/>
                                <span className="text-[10px] font-black uppercase text-emerald-800">Drop Price To: ₹</span>
                                <input type="number" placeholder={item.price.toString()} value={item.overridePrice || ""} onChange={(e) => handleUpdateItemParams(item.id, 'overridePrice', e.target.value)} className="flex-1 bg-white border border-emerald-200 rounded-md px-3 py-1.5 text-sm font-black text-emerald-700 outline-none focus:border-emerald-500 shadow-sm" />
                              </div>
                            )}

                            {activeTab === "SMART_BUNDLE" && (
                              <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 w-fit">
                                <span className="text-[10px] font-black uppercase text-slate-500">Qty:</span>
                                <input type="number" min="1" value={item.quantity} onChange={(e) => handleUpdateItemParams(item.id, 'quantity', parseInt(e.target.value)||1)} className="w-12 bg-white border border-slate-200 rounded text-sm font-black text-center text-slate-800 outline-none focus:border-amber-400" />
                              </div>
                            )}
                          </div>
                        </div>
                      ))}

                      {activeTab === "SMART_BUNDLE" && (
                        <div className="mt-5 pt-4 border-t border-slate-200">
                          <div className="flex justify-between items-center text-sm font-black text-slate-500 mb-3 px-1">
                            <span>Actual Total Price:</span> <span className="line-through decoration-rose-500 decoration-2">₹{actualBundleTotal}</span>
                          </div>
                          <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-amber-50 to-orange-50 p-4 rounded-xl border border-amber-200 shadow-sm">
                            <span className="text-[11px] font-black uppercase text-amber-900 tracking-widest">Set Override Bundle Price:</span>
                            <div className="flex items-center gap-1">
                              <span className="font-black text-xl text-amber-700">₹</span>
                              <input type="number" placeholder="1000" value={discountedPrice} onChange={(e) => setDiscountedPrice(e.target.value)} className="w-28 bg-white border-2 border-amber-300 rounded-xl px-3 py-2 text-lg font-black text-amber-900 outline-none focus:border-amber-500 text-center shadow-inner" />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT SIDE: Menu Browser */}
              <div className="w-full lg:w-[400px] shrink-0 bg-slate-50 flex flex-col overflow-hidden border-b lg:border-b-0 lg:border-l border-slate-200 h-[45vh] lg:h-auto shadow-inner">
                <div className="p-4 border-b border-slate-200 bg-white shadow-sm z-10">
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 flex justify-between items-center">
                    <span>Select Items from Menu</span>
                    {activeTab === "NESTED_COLLECTION" && <span className="text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded animate-pulse">Adding to Group</span>}
                  </label>
                  <div className="relative">
                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"/>
                    <input type="text" placeholder="Search menu..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm font-bold text-slate-800 focus:outline-none focus:border-emerald-500 transition-all shadow-inner" />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2.5 relative">
                  {menuCategories.length === 0 ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
                      <Loader2 size={24} className="animate-spin mb-2 text-emerald-500"/>
                      <p className="text-xs font-bold">Loading Menu...</p>
                    </div>
                  ) : (
                    menuCategories.map((cat) => {
                      const catItems = cat.items || [];
                      const filteredItems = searchQuery ? catItems.filter((i:any) => i.name.toLowerCase().includes(searchQuery.toLowerCase())) : catItems;
                      
                      if (filteredItems.length === 0) return null;
                      const isExpanded = expandedCats[cat.id] || searchQuery.length > 0;

                      return (
                        <div key={cat.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                          <button onClick={() => toggleCategory(cat.id)} className="w-full px-4 py-3.5 flex justify-between items-center bg-slate-50 hover:bg-slate-100 transition-colors border-b border-slate-100">
                            <span className="text-xs font-black text-slate-800 uppercase tracking-widest">{cat.name} <span className="text-slate-400 ml-1">({filteredItems.length})</span></span>
                            {isExpanded ? <ChevronUp size={16} className="text-slate-400"/> : <ChevronDown size={16} className="text-slate-400"/>}
                          </button>
                          
                          {isExpanded && (
                            <div className="p-2 space-y-1.5 bg-white max-h-[350px] overflow-y-auto custom-scrollbar">
                              {filteredItems.map((item: any) => {
                                const isSelected = activeTab === "NESTED_COLLECTION" 
                                   ? nestedSubcats.find(s => s.id === activeSubcatId)?.items.some(i => i.id === item.id)
                                   : activeItems.some(i => i.id === item.id);
                                const isTrigger = triggerItem?.id === item.id;
                                
                                return (
                                  <div key={item.id} className={`p-3 rounded-xl border flex flex-col cursor-pointer transition-all ${isSelected ? 'bg-emerald-50 border-emerald-400 shadow-sm' : isTrigger ? 'bg-blue-50 border-blue-400 shadow-sm' : 'bg-white border-slate-100 hover:border-slate-300'}`}>
                                    <div className="flex items-center justify-between gap-3">
                                      <div className="flex flex-col flex-1 min-w-0">
                                        <span className="text-[11px] md:text-xs font-black text-slate-800 leading-tight truncate">{item.name}</span>
                                        <span className="text-[10px] font-bold text-slate-500 mt-0.5">₹{item.price}</span>
                                      </div>
                                      
                                      {activeTab === "PAIRING" && !triggerItem && !isSelected ? (
                                        <div className="flex flex-col gap-1.5 shrink-0">
                                          <button onClick={(e) => { e.stopPropagation(); setTriggerItem({id: item.id, name: item.name, price: item.price}); }} className="text-[9px] font-black uppercase bg-blue-100 text-blue-700 px-3 py-1.5 rounded-lg border border-blue-200 hover:bg-blue-200 active:scale-95 transition-transform">Set Trigger</button>
                                          <button onClick={() => handleToggleItem(item)} className="text-[9px] font-black uppercase bg-slate-100 text-slate-600 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-emerald-100 hover:text-emerald-700 hover:border-emerald-200 active:scale-95 transition-transform">Add Offer</button>
                                        </div>
                                      ) : (
                                        <button onClick={() => handleToggleItem(item)} className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all active:scale-90 ${isSelected ? 'bg-emerald-500 border-emerald-500 text-white shadow-md' : 'bg-slate-50 border-slate-200 text-slate-300 hover:border-emerald-500 hover:text-emerald-500'}`}>
                                          <CheckCircle2 size={16}/>
                                        </button>
                                      )}
                                    </div>
                                    {isTrigger && <span className="text-[9px] font-black uppercase text-blue-600 bg-blue-100 px-2.5 py-1 rounded w-fit mt-2 border border-blue-200">Trigger Item</span>}
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 md:p-6 border-t border-slate-100 bg-white shrink-0 flex flex-col-reverse md:flex-row justify-end gap-3 z-20 shadow-[0_-5px_20px_rgba(0,0,0,0.05)] absolute md:relative bottom-0 left-0 right-0">
              <button disabled={isSaving} onClick={() => setIsModalOpen(false)} className="w-full md:w-auto px-6 py-3.5 md:py-3 rounded-xl text-xs font-black uppercase tracking-widest text-slate-500 bg-slate-100 hover:bg-slate-200 transition-colors disabled:opacity-50">Cancel</button>
              <button disabled={isSaving} onClick={handleSaveCampaign} className="w-full md:w-auto px-8 py-3.5 md:py-3 rounded-xl text-xs font-black uppercase tracking-widest text-white bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-500/30 active:scale-95 transition-all disabled:opacity-50 flex justify-center items-center gap-2">
                {isSaving ? <Loader2 size={16} className="animate-spin"/> : "Deploy Engine Rule"}
              </button>
            </div>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; } 
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; } 
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .animate-slide-up { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-slide-down { animation: slideDown 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-fade-in { animation: fadeIn 0.2s ease-in-out forwards; }
        @keyframes slideUp { from { transform: translateY(30px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes slideDown { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
      `}} />
    </div>
  );
}