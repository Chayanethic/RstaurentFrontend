"use client";
import React from "react";
import { LayoutGrid } from "lucide-react";

// 🎨 Zepto-style warm palette — orange/amber tones like the screenshot
const CATEGORY_THEMES = [
  { bg: "#FFF3E0", stroke: "#FF7043", ring: "#FF7043" },
  { bg: "#FFF8E1", stroke: "#FFA726", ring: "#FFA726" },
  { bg: "#F3E5F5", stroke: "#AB47BC", ring: "#AB47BC" },
  { bg: "#E8F5E9", stroke: "#43A047", ring: "#43A047" },
  { bg: "#E3F2FD", stroke: "#1E88E5", ring: "#1E88E5" },
  { bg: "#FCE4EC", stroke: "#E91E63", ring: "#E91E63" },
  { bg: "#E0F7FA", stroke: "#00ACC1", ring: "#00ACC1" },
  { bg: "#FFFDE7", stroke: "#F9A825", ring: "#F9A825" },
  { bg: "#EDE7F6", stroke: "#5E35B1", ring: "#5E35B1" },
  { bg: "#E8EAF6", stroke: "#3949AB", ring: "#3949AB" },
];

// 🍽️ Zepto-style SVG food/category illustrations — line art, single colour
const CATEGORY_ICONS: Record<string, (col: string) => React.ReactNode> = {
  snack:   (c) => <svg viewBox="0 0 40 40" fill="none"><path d="M8 28c0-6.6 5.4-12 12-12s12 5.4 12 12" stroke={c} strokeWidth="2" strokeLinecap="round"/><rect x="6" y="28" width="28" height="5" rx="2.5" stroke={c} strokeWidth="2"/><path d="M14 16c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke={c} strokeWidth="2" strokeLinecap="round"/><circle cx="20" cy="10" r="2" stroke={c} strokeWidth="2"/></svg>,
  meal:    (c) => <svg viewBox="0 0 40 40" fill="none"><path d="M12 8v6M12 14c0 3.3 2 6 4 7v9" stroke={c} strokeWidth="2" strokeLinecap="round"/><path d="M20 8c0 0 4 2 4 7s-4 7-4 7v9" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M28 8v4a4 4 0 01-4 4v-8" stroke={c} strokeWidth="2" strokeLinecap="round"/></svg>,
  veg:     (c) => <svg viewBox="0 0 40 40" fill="none"><path d="M20 32V18" stroke={c} strokeWidth="2" strokeLinecap="round"/><path d="M20 18c0 0-8-2-8-10 0 0 8 0 12 5 2-5 8-5 8-5-1 8-7 10-7 10" stroke={c} strokeWidth="2" strokeLinejoin="round"/><circle cx="20" cy="33" r="2" stroke={c} strokeWidth="2"/></svg>,
  dessert: (c) => <svg viewBox="0 0 40 40" fill="none"><path d="M10 22c0-5.5 4.5-10 10-10s10 4.5 10 10v2H10v-2z" stroke={c} strokeWidth="2"/><rect x="10" y="24" width="20" height="4" rx="2" stroke={c} strokeWidth="2"/><rect x="16" y="28" width="8" height="4" rx="1" stroke={c} strokeWidth="2"/><path d="M18 12V9M20 12V8M22 12V9" stroke={c} strokeWidth="2" strokeLinecap="round"/></svg>,
  drink:   (c) => <svg viewBox="0 0 40 40" fill="none"><path d="M14 10h12l-2 18a2 2 0 01-2 2h-4a2 2 0 01-2-2L14 10z" stroke={c} strokeWidth="2" strokeLinejoin="round"/><path d="M12 10h16" stroke={c} strokeWidth="2" strokeLinecap="round"/><path d="M26 16l4-3" stroke={c} strokeWidth="2" strokeLinecap="round"/><path d="M17 18c1 1 3 1 4 0" stroke={c} strokeWidth="1.5" strokeLinecap="round"/></svg>,
  rice:    (c) => <svg viewBox="0 0 40 40" fill="none"><ellipse cx="20" cy="26" rx="12" ry="7" stroke={c} strokeWidth="2"/><path d="M8 26c0-8 5.4-14 12-14s12 6 12 14" stroke={c} strokeWidth="2"/><path d="M15 18c0-3 2-5 5-5" stroke={c} strokeWidth="1.5" strokeLinecap="round"/></svg>,
  bread:   (c) => <svg viewBox="0 0 40 40" fill="none"><path d="M8 22c0-5 2-10 12-10s12 5 12 10v8H8v-8z" stroke={c} strokeWidth="2" strokeLinejoin="round"/><path d="M8 26h24" stroke={c} strokeWidth="2"/><path d="M14 22c0-2 1.5-4 6-4" stroke={c} strokeWidth="1.5" strokeLinecap="round"/></svg>,
  chicken: (c) => <svg viewBox="0 0 40 40" fill="none"><path d="M14 30c-3-3-4-8-1-12s9-5 13-2 4 9 1 13" stroke={c} strokeWidth="2" strokeLinecap="round"/><path d="M14 30l-4 4" stroke={c} strokeWidth="2" strokeLinecap="round"/><path d="M27 29l4 4" stroke={c} strokeWidth="2" strokeLinecap="round"/><circle cx="24" cy="14" r="4" stroke={c} strokeWidth="2"/><path d="M24 10c0-2 2-4 2-4s2 2 2 4" stroke={c} strokeWidth="1.5" strokeLinecap="round"/></svg>,
  pizza:   (c) => <svg viewBox="0 0 40 40" fill="none"><path d="M20 10l12 20H8L20 10z" stroke={c} strokeWidth="2" strokeLinejoin="round"/><circle cx="20" cy="22" r="1.5" stroke={c} strokeWidth="1.5"/><circle cx="16" cy="26" r="1.5" stroke={c} strokeWidth="1.5"/><circle cx="24" cy="26" r="1.5" stroke={c} strokeWidth="1.5"/></svg>,
  soup:    (c) => <svg viewBox="0 0 40 40" fill="none"><path d="M10 20h20l-2 10a2 2 0 01-2 2H14a2 2 0 01-2-2l-2-10z" stroke={c} strokeWidth="2" strokeLinejoin="round"/><path d="M8 20h24" stroke={c} strokeWidth="2" strokeLinecap="round"/><path d="M16 16c0-3 1-5 4-5s4 2 4 5" stroke={c} strokeWidth="1.5" strokeLinecap="round"/><path d="M20 11V8" stroke={c} strokeWidth="1.5" strokeLinecap="round"/></svg>,
  noodle:  (c) => <svg viewBox="0 0 40 40" fill="none"><path d="M10 18c3 0 3 4 6 4s3-4 6-4 3 4 6 4" stroke={c} strokeWidth="2" strokeLinecap="round"/><path d="M10 24c3 0 3 4 6 4s3-4 6-4 3 4 6 4" stroke={c} strokeWidth="2" strokeLinecap="round"/><path d="M13 14h14" stroke={c} strokeWidth="2" strokeLinecap="round"/><path d="M16 14V11M20 14V10M24 14V11" stroke={c} strokeWidth="1.5" strokeLinecap="round"/></svg>,
  default: (c) => <svg viewBox="0 0 40 40" fill="none"><circle cx="20" cy="20" r="11" stroke={c} strokeWidth="2"/><path d="M14 20h12M20 14v12" stroke={c} strokeWidth="2" strokeLinecap="round"/></svg>,
};

function getIcon(name: string, color: string) {
  const lc = name.toLowerCase();
  const key = Object.keys(CATEGORY_ICONS).find(k => lc.includes(k)) || "default";
  return CATEGORY_ICONS[key](color);
}

function getTheme(index: number) {
  return CATEGORY_THEMES[index % CATEGORY_THEMES.length];
}

export default function HorizontalCategory({
  categories,
  activeCategoryId,
  setActiveCategoryId,
  setShowCategorySidebar,
}: any) {
  if (!categories || categories.length === 0) return null;

  return (
    // 🚨 Notice there are NO 'sticky' or 'fixed' classes here. It scrolls smoothly!
    <div
      className="bg-white relative z-10 mt-1 animate-fade-in w-full"
      style={{ boxShadow: "0 2px 10px rgba(0,0,0,0.06)", borderBottom: "1px solid #f0f0f0" }}
    >
      <div className="flex overflow-x-auto gap-2 px-3 py-3 snap-x custom-scrollbar items-start">

        {/* "See All" — dark rounded tile */}
        <button
          onClick={() => setShowCategorySidebar(true)}
          className="snap-start shrink-0 flex flex-col items-center gap-1 group"
        >
          <div
            className="w-[52px] h-[52px] rounded-2xl flex items-center justify-center group-active:scale-95 transition-all duration-150"
            style={{ background: "#1a1a2e", boxShadow: "0 3px 10px rgba(0,0,0,0.18)" }}
          >
            <LayoutGrid size={20} color="#fff" strokeWidth={2} />
          </div>
          <span
            className="text-[10px] font-bold leading-tight text-center mt-0.5"
            style={{ color: "#444", letterSpacing: "0.01em", width: 52 }}
          >
            See All
          </span>
        </button>

        {/* Dynamic Category Items */}
        {categories.map((c: any, i: number) => {
          const theme = getTheme(i);
          const isActive = activeCategoryId === c.id;

          return (
            <button
              key={c.id}
              onClick={() => setActiveCategoryId(c.id)}
              className="snap-start shrink-0 flex flex-col items-center gap-1 group"
            >
              {/* Icon tile */}
              <div
                className="transition-all duration-200 group-active:scale-95 relative flex items-center justify-center"
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 16,
                  background: isActive ? theme.bg : "#f7f7f7",
                  border: isActive
                    ? `2px solid ${theme.ring}`
                    : "2px solid #ebebeb",
                  boxShadow: isActive
                    ? `0 0 0 3px ${theme.ring}22, 0 4px 14px ${theme.ring}20`
                    : "0 1px 4px rgba(0,0,0,0.07)",
                  transform: isActive ? "scale(1.1)" : "scale(1)",
                  padding: 8,
                }}
              >
                {/* 🚨 SAFELY FETCHES IMAGE OR FALLS BACK TO ZEPTO-STYLE SVG */}
                {c.imageUrl ? (
                  <img
                    src={c.imageUrl}
                    className="w-full h-full object-cover"
                    style={{ borderRadius: 8 }}
                    alt={c.name}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    {getIcon(c.name, isActive ? theme.stroke : "#bbb")}
                  </div>
                )}
              </div>

              {/* Label */}
              <span
                className="text-center font-bold leading-tight transition-colors duration-150"
                style={{
                  fontSize: 10,
                  width: 56,
                  color: isActive ? theme.stroke : "#777",
                  fontWeight: isActive ? 800 : 600,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {c.name}
              </span>

              {/* Active underline — like Zepto */}
              <div
                className="transition-all duration-200"
                style={{
                  height: 2.5,
                  width: isActive ? 24 : 0,
                  borderRadius: 99,
                  background: isActive ? theme.stroke : "transparent",
                }}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}