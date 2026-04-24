import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // 🚨 YOUR MASTER BRAND DNA 🚨
        brand: {
          50: '#ecfdf5',  // Lightest (Used for Icon Backgrounds)
          100: '#d1fae5', // Light (Used for subtle borders)
          400: '#34d399', // Bright (Used for glowing animations)
          500: '#10b981', // Accent (Used for bottom borders & gradients)
          600: '#059669', // Primary (Used for Icons & Main Text)
          700: '#047857', // Dark (Used for Hover States)
        },
        surface: '#f8fafc', // The main website background color
      },
      animation: {
        'slide-up': 'slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'slide-down': 'slideDown 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
      keyframes: {
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          '0%': { opacity: '0', transform: 'translateY(-20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        }
      }
    },
  },
  plugins: [],
};
export default config;