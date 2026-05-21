"use client";
import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, Camera, PartyPopper, Copy, Flame, ThumbsUp, Heart, Wand2, Sparkles, Quote } from "lucide-react";
import toast from "react-hot-toast";

export default function OrderSuccessView({ tableNumber, paymentMethod, setCheckoutPhase, cartArray, hotelName }: any) {
  const topOrderedItem = cartArray?.length > 0 ? cartArray[0].item.name : "delicious food";
  
  // 🚨 LOCAL STATE FOR CUSTOMER ENGAGEMENT
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [vibeRating, setVibeRating] = useState<string | null>(null);
  const [isApplyingFilter, setIsApplyingFilter] = useState(false);
  const [fortune, setFortune] = useState("");

  // Play Success Chime & Generate Fortune
  useEffect(() => {
    try {
      const successChime = new Audio("/success.mp3"); 
      successChime.volume = 0.8;
      successChime.play().catch(() => {});
    } catch (e) {}

    // Random GenZ Food Fortunes
    const fortunes = [
      `Your ${topOrderedItem} will bring you immaculate vibes today.`,
      `Main character energy activated. Enjoy the ${topOrderedItem}.`,
      `A surprise plot twist is coming after you eat this ${topOrderedItem}.`,
      `100% chance of a good mood once the ${topOrderedItem} arrives.`,
      `You made the right choice. The ${topOrderedItem} is top tier here.`
    ];
    setFortune(fortunes[Math.floor(Math.random() * fortunes.length)]);
  }, [topOrderedItem]);

  // Handle photo capture with simulated filter enhancement
  const handlePhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsApplyingFilter(true);
      setTimeout(() => {
        const imageUrl = URL.createObjectURL(file);
        setPhotoPreview(imageUrl);
        setIsApplyingFilter(false);
        toast.success("Aesthetic vibe applied! ✨", { icon: "🔮" });
      }, 2000);
    }
  };

  // 🚨 NEW: Copy Caption Logic (Instead of failing Web Share API)
  const handleCopyCaption = () => {
    const promoText = `Just secured the best ${topOrderedItem} at ${hotelName || "this awesome place"}! 🍕🔥 \n\nPowered by Fastnorder.`;
    navigator.clipboard.writeText(promoText);
    toast.success("Caption copied! Screenshot the pic & paste the caption on IG/Snapchat.", { duration: 4000 });
  };

  return (
    <div className="h-[100dvh] w-full bg-[#f8faf9] flex flex-col items-center justify-start py-10 px-6 text-center relative z-50 overflow-y-auto custom-scrollbar">
      
      {/* Background Aura */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-emerald-50/60 via-[#f8faf9] to-[#f8faf9] pointer-events-none -z-10 fixed"></div>
      <div className="absolute top-10 left-10 w-40 h-40 bg-emerald-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse fixed"></div>
      <div className="absolute bottom-10 right-10 w-48 h-48 bg-teal-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse fixed" style={{ animationDelay: "1s" }}></div>

      <div className="w-full max-w-sm mx-auto relative z-10 flex flex-col items-center pb-20">
        
        {/* Animated Bouncing Checkmark */}
        <div className="relative w-24 h-24 flex items-center justify-center mb-6">
          <div className="absolute inset-0 bg-emerald-400 rounded-full animate-ping opacity-20 duration-1000"></div>
          <div className="absolute inset-2 bg-emerald-300 rounded-full animate-pulse opacity-30"></div>
          <div className="relative z-10 w-16 h-16 bg-gradient-to-br from-emerald-400 to-emerald-600 text-white rounded-full flex items-center justify-center shadow-[0_10px_30px_rgba(16,185,129,0.3)] animate-[pop_0.6s_cubic-bezier(0.175,0.885,0.32,1.275)_forwards]">
            <CheckCircle2 size={32} strokeWidth={3} />
          </div>
        </div>
        
        <h1 className="text-2xl font-black text-slate-900 tracking-tight animate-[slideUpFade_0.5s_ease-out_0.1s_forwards] opacity-0 translate-y-4">
          Order Placed!
        </h1>
        
        <p className="text-slate-500 font-semibold text-xs mt-2 animate-[slideUpFade_0.5s_ease-out_0.2s_forwards] opacity-0 translate-y-4 max-w-xs leading-relaxed">
          Your <span className="font-black text-slate-800">{topOrderedItem}</span> is being prepared! <PartyPopper size={14} className="inline text-amber-500 mb-1"/>
        </p>

        <div className="animate-[slideUpFade_0.5s_ease-out_0.3s_forwards] opacity-0 translate-y-4 mt-5 flex flex-col items-center gap-2 w-full">
          <p className="text-emerald-700 font-black text-[10px] bg-emerald-50 px-5 py-3 rounded-xl border border-emerald-200 shadow-sm uppercase tracking-widest w-full">
            We will bring it to Table {tableNumber}
          </p>
          {paymentMethod === "CASH" && (
            <span className="text-[10px] font-black text-amber-700 bg-amber-50 px-4 py-2 rounded-xl border border-amber-200 uppercase tracking-widest shadow-sm w-full">
              Please pay cash at the counter
            </span>
          )}
        </div>

        {/* 🚨 NEW ENGAGEMENT: THE FOOD FORTUNE 🥠 */}
        <div className="w-full bg-white rounded-2xl p-5 mt-6 border border-slate-100 shadow-sm animate-[slideUpFade_0.5s_ease-out_0.35s_forwards] opacity-0 translate-y-4 relative overflow-hidden">
           <Quote size={40} className="absolute -top-2 -left-2 text-emerald-50 opacity-50" />
           <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest mb-1.5 flex items-center justify-center gap-1">
             <Sparkles size={10}/> Today's Fortune
           </p>
           <p className="text-xs font-bold text-slate-700 leading-snug italic relative z-10">"{fortune}"</p>
        </div>
        
        {/* 🚨 PREMIUM CUSTOMER ENGAGEMENT: AESTHETIC CAMERA 🚨 */}
        {!photoPreview && !isApplyingFilter ? (
          <div className="w-full bg-gradient-to-br from-slate-900 to-slate-800 rounded-[2rem] p-6 mt-6 shadow-2xl relative overflow-hidden text-left border border-slate-700 animate-[slideUpFade_0.5s_ease-out_0.4s_forwards] opacity-0 translate-y-4 group">
            <div className="absolute top-0 bottom-0 w-1/2 bg-gradient-to-r from-transparent via-white/10 to-transparent -skew-x-12 translate-x-[-150%] animate-[shine_3s_infinite_ease-in-out]"></div>
            <Camera className="absolute -right-4 -top-4 text-emerald-400/20 group-hover:scale-110 transition-transform duration-700 ease-out" size={120}/>
            
            <h2 className="text-lg font-black text-white mb-1 relative z-10 leading-tight">Flex your food! 📸</h2>
            <p className="text-slate-400 text-[10px] font-medium mb-5 relative z-10">Snap your food or squad. We'll add the aesthetic.</p>
            
            <div className="flex gap-2 relative z-10">
               <button onClick={() => fileInputRef.current?.click()} className="flex-1 bg-gradient-to-r from-emerald-400 to-teal-500 text-white py-3.5 rounded-xl font-black active:scale-95 transition-transform text-[10px] uppercase tracking-widest shadow-[0_0_15px_rgba(16,185,129,0.4)] flex justify-center items-center gap-2">
                 <Camera size={16}/> Camera / Gallery
               </button>
            </div>
            <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handlePhotoCapture} />
          </div>
        ) : isApplyingFilter ? (
          /* 🚨 THE AESTHETIC PROCESSING ANIMATION 🚨 */
          <div className="w-full bg-slate-900 rounded-[2rem] p-8 mt-6 shadow-2xl border border-slate-800 animate-fade-in flex flex-col items-center justify-center min-h-[250px] relative overflow-hidden">
             <Wand2 size={40} className="text-emerald-400 animate-bounce mb-4 relative z-10" />
             <h2 className="text-sm font-black text-white uppercase tracking-widest animate-pulse relative z-10">Enhancing Vibe...</h2>
             <p className="text-[9px] text-slate-400 mt-2 relative z-10">Applying vintage aesthetic</p>
             <div className="absolute inset-0 bg-gradient-to-b from-transparent via-emerald-500/20 to-transparent w-full h-[50px] animate-[scan_1.5s_linear_infinite]"></div>
          </div>
        ) : (
          /* 🚨 THE TRUE POLAROID SCREENSHOT VIEW 🚨 */
          <div className="w-full flex flex-col items-center animate-[slideUpFade_0.4s_ease-out_forwards] opacity-0 translate-y-4 mt-6">
             <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-3 bg-emerald-50 px-3 py-1 rounded-full animate-pulse border border-emerald-100 shadow-sm">
               📸 Take a screenshot to share!
             </p>

             {/* Polaroid Frame */}
             <div className="w-[85%] aspect-[4/4.8] bg-[#fcfbf9] p-3 shadow-2xl rounded-sm rotate-[-2deg] relative border border-slate-200 flex flex-col mb-6">
                
                {/* Image Container with CSS Filter */}
                <div className="w-full flex-1 relative overflow-hidden bg-slate-200 border border-slate-100">
                   {/* eslint-disable-next-line @next/next/no-img-element */}
                   <img 
                     src={photoPreview!} 
                     alt="Aesthetic shot" 
                     className="w-full h-full object-cover brightness-110 contrast-[1.15] saturate-[1.2] sepia-[0.1]" 
                   />
                   
                   {/* Film Grain */}
                   <div className="absolute inset-0 mix-blend-overlay opacity-30 pointer-events-none" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.65%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")' }}></div>

                   {/* Dynamic Flex Pill Overlay */}
                   <div className="absolute top-3 w-full flex justify-center z-10 px-2">
                     <span className="bg-black/40 backdrop-blur-md text-white text-[9px] font-bold px-3 py-1.5 rounded-full uppercase tracking-widest border border-white/20 shadow-lg text-center leading-tight">
                       Secured the {topOrderedItem} ✨
                     </span>
                   </div>
                </div>
                
                {/* Polaroid Bottom Text */}
                <div className="h-16 flex flex-col items-center justify-center shrink-0 w-full relative">
                   <p className="text-slate-800 text-lg font-bold tracking-tight" style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic' }}>
                     {hotelName || "Restaurant"}
                   </p>
                   <p className="text-[6px] text-slate-400 font-sans uppercase tracking-[0.2em] mt-0.5">Powered by Fastnorder</p>
                </div>
             </div>
             
             {/* Copy Caption Action */}
             <div className="w-[85%] flex flex-col gap-3">
               <button onClick={handleCopyCaption} className="w-full bg-slate-900 text-white py-3.5 rounded-xl font-black active:scale-95 transition-transform text-[11px] uppercase tracking-widest shadow-xl flex justify-center items-center gap-2">
                 <Copy size={16} className="text-emerald-400"/> Copy Hype Caption
               </button>
               <button onClick={() => {setPhotoPreview(null); if(fileInputRef.current) fileInputRef.current.value = "";}} className="text-[9px] font-bold text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors">
                 Retake Photo
               </button>
             </div>
          </div>
        )}

        {/* 🚨 THE VIBE CHECK (GenZ Rating) 🚨 */}
        <div className="w-full bg-white rounded-2xl p-5 mt-4 border border-slate-100 shadow-sm animate-[slideUpFade_0.5s_ease-out_0.5s_forwards] opacity-0 translate-y-4">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Quick Vibe Check</p>
          <div className="flex justify-between items-center px-4">
             <button onClick={() => { setVibeRating("amazing"); toast.success("Glad you love it!", { icon: "😍" }); }} className={`p-3 rounded-full transition-transform active:scale-90 ${vibeRating === 'amazing' ? 'bg-rose-50 text-rose-500 scale-110' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}><Heart size={24} className={vibeRating === 'amazing' ? 'fill-rose-500' : ''}/></button>
             <button onClick={() => { setVibeRating("fire"); toast.success("It's lit! 🔥", { icon: "🔥" }); }} className={`p-3 rounded-full transition-transform active:scale-90 ${vibeRating === 'fire' ? 'bg-orange-50 text-orange-500 scale-110' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}><Flame size={24} className={vibeRating === 'fire' ? 'fill-orange-500' : ''}/></button>
             <button onClick={() => { setVibeRating("good"); toast.success("Noted! 👍", { icon: "👍" }); }} className={`p-3 rounded-full transition-transform active:scale-90 ${vibeRating === 'good' ? 'bg-blue-50 text-blue-500 scale-110' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}><ThumbsUp size={24} className={vibeRating === 'good' ? 'fill-blue-500' : ''}/></button>
          </div>
        </div>

        {/* Safe Exit Area */}
        <div className="mt-8 mb-6 animate-[slideUpFade_0.5s_ease-out_0.6s_forwards] opacity-0 translate-y-4 text-center">
           <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-relaxed">
             ✅ You can safely lock your phone.<br/>Powered by <span className="font-black italic text-slate-500">Fastnorder</span>
           </p>
        </div>

        <button onClick={() => setCheckoutPhase("IDLE")} className="w-full bg-white border-2 border-slate-200 text-slate-600 py-3.5 rounded-xl font-black active:scale-95 transition-transform text-[10px] uppercase tracking-widest shadow-sm animate-[slideUpFade_0.5s_ease-out_0.7s_forwards] opacity-0 translate-y-4">
          Order More Food
        </button>

      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes pop {
          0% { transform: scale(0.3); opacity: 0; }
          50% { transform: scale(1.1); opacity: 1; }
          70% { transform: scale(0.9); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes slideUpFade {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes shine {
          0% { transform: translateX(-150%) skewX(-12deg); }
          20% { transform: translateX(250%) skewX(-12deg); }
          100% { transform: translateX(250%) skewX(-12deg); }
        }
        @keyframes scan {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(600%); }
        }
        .animate-fade-in { animation: fadeIn 0.4s ease forwards; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
      `}} />
    </div>
  );
}