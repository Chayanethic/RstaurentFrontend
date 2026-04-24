"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { QRCodeCanvas } from "qrcode.react"; 
import toast from "react-hot-toast";

// 🚨 ADDED: Your Golang Backend URL
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export default function TableManager() {
  const router = useRouter();
  // 🚨 TS FIX: Explicitly type your state hooks
  const [hotelId, setHotelId] = useState<string | null>(null);
  const [hotelName, setHotelName] = useState<string>("Our Restaurant");
  const [tables, setTables] = useState<any[]>([]);
  
  // New Table States
  const [newTableNumber, setNewTableNumber] = useState<string>("");
  const [newTableCapacity, setNewTableCapacity] = useState<string>("4"); // Default 4 chairs
  
  // Edit Table State
  const [editingTable, setEditingTable] = useState<any | null>(null);
  const [isSubmittingEdit, setIsSubmittingEdit] = useState<boolean>(false);
  
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAdding, setIsAdding] = useState<boolean>(false);

  // 1. Initial Setup
  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.push("/login");

      // 🚨 UPDATED: Setup Hotel in Go
      const res = await fetch(`${BACKEND_URL}/api/setup-hotel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: session.user.email }),
      });
      const data = await res.json();
      setHotelId(data.hotelId);
      
      if (data.hotelId) {
        await fetchTables(data.hotelId);
        // 🚨 UPDATED: Fetch Hotel Settings from Go
        const hotelRes = await fetch(`${BACKEND_URL}/api/hotel?hotelId=${data.hotelId}`);
        if (hotelRes.ok) {
          const hotelData = await hotelRes.json();
          if (hotelData.name) setHotelName(hotelData.name);
        }
      }
      setIsLoading(false);
    };
    init();
  }, [router]);

  // 2. Fetch Tables
  // 🚨 TS FIX: Typed 'id' as string
  const fetchTables = async (id: string) => {
    try {
      // 🚨 UPDATED: Fetching tables from Go. 
      const res = await fetch(`${BACKEND_URL}/api/floor-plan?hotelId=${id}`);
      if (res.ok) setTables(await res.json());
    } catch (error) {
      toast.error("Failed to load tables");
    }
  };

  // 3. Add Table (Now with Capacity)
  // 🚨 TS FIX: Typed 'e' as React.FormEvent
  const handleAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hotelId || !newTableNumber) return toast.error("Table number required");
    setIsAdding(true);

    try {
      // 🚨 UPDATED: Create Table in Go
      const res = await fetch(`${BACKEND_URL}/api/tables`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          number: parseInt(newTableNumber), 
          capacity: parseInt(newTableCapacity), 
          hotelId 
        }),
      });
      
      if (!res.ok) throw new Error("Table might already exist.");
      
      toast.success("Table & QR Generated!");
      setNewTableNumber("");
      setNewTableCapacity("4"); // reset to default
      await fetchTables(hotelId);
    } catch (error: any) {
      toast.error(error.message || "Failed to add table.");
    } finally {
      setIsAdding(false);
    }
  };

  // 4. Update Existing Table Capacity
  // 🚨 TS FIX: Typed 'e' as React.FormEvent
  const handleUpdateCapacity = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingEdit(true);
    try {
      // 🚨 UPDATED: Edit Seats in Go
      await fetch(`${BACKEND_URL}/api/floor-plan/edit-seats`, {
        method: "PATCH", 
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          tableId: editingTable.id, 
          capacity: editingTable.capacity, 
          occupiedSeats: editingTable.occupiedSeats 
        })
      });
      toast.success("Table capacity updated!");
      await fetchTables(hotelId as string);
      setEditingTable(null);
    } catch (error) {
      toast.error("Failed to update seats");
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  // 5. Delete Table
  // 🚨 TS FIX: Typed 'id' and 'number'
  const handleDeleteTable = async (id: string, number: string | number) => {
    if (!confirm(`Are you sure you want to delete Table ${number}? This will permanently invalidate its QR code.`)) return;
    
    try {
      // 🚨 UPDATED: Delete Table in Go
      await fetch(`${BACKEND_URL}/api/tables/${id}`, { method: "DELETE" });
      toast.success("Table deleted successfully");
      await fetchTables(hotelId as string);
    } catch (error) {
      toast.error("Failed to delete table.");
    }
  };

  // 6. STICKER GENERATOR
  // 🚨 TS FIX: Typed 'tableNumber'
  const downloadSticker = (tableNumber: string | number) => {
    const canvas = document.createElement("canvas");
    canvas.width = 800; 
    canvas.height = 1100;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "#059669"; 
    ctx.lineWidth = 24;
    ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

    ctx.fillStyle = "#059669"; 
    ctx.font = "900 60px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(hotelName.toUpperCase(), 400, 140);

    ctx.fillStyle = "#64748b"; 
    ctx.font = "800 30px system-ui, -apple-system, sans-serif";
    ctx.letterSpacing = "3px";
    ctx.fillText("SCAN TO ORDER & PAY", 400, 210);

    const qrCanvas = document.getElementById(`qr-canvas-${tableNumber}`) as HTMLCanvasElement;
    if (qrCanvas) {
      ctx.shadowColor = "rgba(0,0,0,0.1)";
      ctx.shadowBlur = 30;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(150, 270, 500, 500);
      ctx.shadowColor = "transparent"; 
      ctx.drawImage(qrCanvas, 175, 295, 450, 450);
    }

    ctx.fillStyle = "#0f172a"; 
    ctx.font = "900 110px system-ui, -apple-system, sans-serif";
    ctx.fillText(`TABLE ${tableNumber}`, 400, 950);

    const link = document.createElement("a");
    link.download = `${hotelName.replace(/\s+/g, '-')}-Table-${tableNumber}.png`;
    link.href = canvas.toDataURL("image/png", 1.0); 
    link.click();
    toast.success("Downloading Sticker!");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
        <div className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mb-4 shadow-sm"></div>
        <p className="text-emerald-700 font-bold uppercase tracking-widest text-[9px] animate-pulse">Loading Manager...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-24 relative overflow-hidden">
      <div className="absolute top-0 left-1/4 w-[600px] h-[300px] bg-emerald-400/10 rounded-full blur-[100px] pointer-events-none -translate-y-1/2"></div>
      
      {/* --- SLEEK COMPACT HEADER --- */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-xl border-b border-emerald-100 shadow-sm">
        <div className="max-w-[1400px] mx-auto px-6 sm:px-10 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push("/dashboard")} className="w-7 h-7 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-md flex items-center justify-center transition-colors font-black shadow-sm text-xs">
              &larr;
            </button>
            <h1 className="font-black text-lg tracking-tight text-emerald-900">QR & Table Setup</h1>
          </div>
          <div className="bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
            <p className="text-[9px] text-emerald-700 font-black uppercase tracking-widest flex items-center gap-1.5">
              Mapped Tables: <span className="text-xs">{tables.length}</span>
            </p>
          </div>
        </div>
      </header>

      <div className="max-w-[1400px] mx-auto px-6 sm:px-10 mt-6 relative z-10">
        
        {/* --- ADD TABLE (NOW WITH CAPACITY) --- */}
        <div className="bg-white/80 backdrop-blur-xl p-6 rounded-2xl shadow-sm border border-emerald-100 mb-8 flex flex-col sm:flex-row gap-4 items-end animate-slide-down">
          
          <div className="flex-1 w-full flex flex-col sm:flex-row gap-4">
            {/* Table Number Input */}
            <div className="flex-1">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">New Table No.</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-lg opacity-40">📍</span>
                <input 
                  type="text" 
                  inputMode="numeric" pattern="[0-9]*"
                  placeholder="e.g., 12" 
                  value={newTableNumber} 
                  onChange={e => setNewTableNumber(e.target.value.replace(/\D/g, ''))}
                  className="w-full pl-10 pr-4 py-3 border-2 border-slate-100 rounded-xl bg-slate-50 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors font-bold text-base shadow-inner" 
                />
              </div>
            </div>

            {/* Default Capacity Input */}
            <div className="flex-1">
              <label className="block text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-2">Default Chairs</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-lg opacity-40">🪑</span>
                <input 
                  type="text" 
                  inputMode="numeric" pattern="[0-9]*"
                  placeholder="e.g., 4" 
                  value={newTableCapacity} 
                  onChange={e => setNewTableCapacity(e.target.value.replace(/\D/g, ''))}
                  className="w-full pl-10 pr-4 py-3 border-2 border-emerald-100 rounded-xl bg-emerald-50/50 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors font-bold text-base shadow-inner text-emerald-900" 
                />
              </div>
            </div>
          </div>

          <button 
            type="button" 
            onClick={handleAddTable} 
            disabled={isAdding || !newTableNumber || !newTableCapacity}
            className="w-full sm:w-auto px-8 py-3 bg-emerald-600 text-white font-black rounded-xl hover:bg-emerald-700 disabled:opacity-50 transition-transform active:scale-95 shadow-md shadow-emerald-500/20 text-sm flex items-center justify-center gap-2"
          >
            {isAdding ? "Generating..." : "Save & Generate ⚡"}
          </button>
        </div>

        {/* --- COMPACT QR CODE GRID --- */}
        {tables.length === 0 ? (
          <div className="text-center py-24 bg-white rounded-2xl border border-emerald-100 shadow-sm animate-slide-up">
            <span className="text-5xl mb-3 block opacity-50">🖨️</span>
            <p className="text-xl font-black text-slate-800">No tables configured.</p>
            <p className="text-slate-500 text-sm mt-1">Add your first table above.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
            {tables.map((table, index) => {
              const tableUrl = `${window.location.origin}/${hotelId}?table=${table.number}`;
              
              return (
                <div key={table.id} className="bg-white rounded-2xl shadow-sm border border-emerald-100 overflow-hidden group hover:shadow-lg hover:shadow-emerald-500/10 transition-all duration-300 flex flex-col hover:-translate-y-1 animate-slide-up" style={{ animationDelay: `${index * 0.05}s` }}>
                  
                  {/* Card Header (Smaller Font) */}
                  <div className="bg-slate-50 px-4 py-3 flex justify-between items-center border-b border-slate-100">
                    <div className="flex items-baseline gap-1.5">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Table</p>
                      <h2 className="text-xl font-black text-slate-900 leading-none">{table.number}</h2>
                    </div>
                    <div className="flex gap-1">
                      {/* EDIT CAPACITY BUTTON */}
                      <button 
                        onClick={() => setEditingTable(table)}
                        className="w-7 h-7 flex items-center justify-center text-slate-500 bg-white border border-slate-200 hover:text-emerald-600 hover:bg-emerald-50 hover:border-emerald-200 rounded-lg transition-colors font-black shadow-sm text-xs"
                        title="Edit Default Capacity"
                      >
                        🪑
                      </button>
                      <button 
                        onClick={() => handleDeleteTable(table.id, table.number)}
                        className="w-7 h-7 flex items-center justify-center text-rose-400 bg-white border border-slate-200 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 rounded-lg transition-colors font-black shadow-sm text-sm"
                        title="Delete Table"
                      >
                        &times;
                      </button>
                    </div>
                  </div>

                  {/* Info Bar */}
                  <div className="bg-emerald-50/50 px-4 py-1.5 border-b border-emerald-50 text-center">
                    <p className="text-[9px] font-black text-emerald-700 uppercase tracking-widest">Default Chairs: {table.capacity || 4}</p>
                  </div>

                  {/* Sticker Preview */}
                  <div className="p-5 flex-1 flex flex-col items-center justify-center bg-white relative">
                    <div className="border-[3px] border-emerald-500 rounded-xl p-3 w-full flex flex-col items-center shadow-sm relative overflow-hidden bg-white group-hover:border-emerald-400 transition-colors">
                      <p className="text-[8px] font-black text-emerald-600 uppercase tracking-widest mb-2 text-center line-clamp-1">{hotelName}</p>
                      <QRCodeCanvas 
                        id={`qr-canvas-${table.number}`}
                        value={tableUrl} 
                        size={120} 
                        level="H" 
                        includeMargin={false}
                      />
                      <p className="text-sm font-black text-slate-900 mt-2 tracking-tighter">TABLE {table.number}</p>
                    </div>
                    
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText(tableUrl);
                        toast.success(`URL copied!`);
                      }}
                      className="mt-4 text-[9px] font-black text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-md hover:bg-emerald-100 transition-colors border border-emerald-100 active:scale-95"
                    >
                      Copy Link 🔗
                    </button>
                  </div>

                  {/* High-Res Download Action */}
                  <div className="p-3 bg-slate-50 border-t border-slate-100 mt-auto">
                    <button 
                      onClick={() => downloadSticker(table.number)}
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-black transition-transform active:scale-95 shadow-sm shadow-emerald-500/20 flex items-center justify-center gap-1.5 text-xs uppercase tracking-widest"
                    >
                      Print Sticker 🖨️
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* --- EDIT CAPACITY MODAL --- */}
      {editingTable && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-xs overflow-hidden animate-slide-up border border-slate-100">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div>
                <h2 className="font-black text-xl text-slate-900 tracking-tight">Table {editingTable.number}</h2>
                <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest mt-0.5">Edit Default Capacity</p>
              </div>
              <button onClick={() => setEditingTable(null)} className="w-7 h-7 flex items-center justify-center bg-white border border-slate-200 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-800 font-black transition-colors shadow-sm">&times;</button>
            </div>
            
            <form onSubmit={handleUpdateCapacity} className="p-6">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 text-center">Total Default Chairs</label>
              <div className="flex items-center justify-center gap-3 bg-slate-50 p-2 rounded-2xl border border-slate-100 mb-6">
                <button type="button" onClick={() => setEditingTable({...editingTable, capacity: Math.max(1, editingTable.capacity - 1)})} className="w-12 h-12 rounded-xl bg-white shadow-sm text-slate-600 font-black text-xl active:scale-90 transition-transform flex items-center justify-center border border-slate-200">-</button>
                <div className="w-12 text-center text-2xl font-black text-slate-800">{editingTable.capacity || 4}</div>
                <button type="button" onClick={() => setEditingTable({...editingTable, capacity: editingTable.capacity + 1})} className="w-12 h-12 rounded-xl bg-white shadow-sm text-slate-600 font-black text-xl active:scale-90 transition-transform flex items-center justify-center border border-slate-200">+</button>
              </div>

              <button type="submit" disabled={isSubmittingEdit} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl text-sm font-black transition-transform active:scale-95 shadow-md shadow-emerald-500/20 disabled:opacity-50 uppercase tracking-widest">
                {isSubmittingEdit ? "Saving..." : "Save Config ✓"}
              </button>
            </form>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{__html: `
        .animate-slide-up { animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-slide-down { animation: slideDown 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
        @keyframes slideUp { from { transform: translateY(15px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes slideDown { from { transform: translateY(-15px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
      `}} />
    </div>
  );
}