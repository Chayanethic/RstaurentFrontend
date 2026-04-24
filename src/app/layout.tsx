import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
// 1. IMPORT THE TOASTER
import { Toaster } from "react-hot-toast";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SmartHotel OS",
  description: "Next-generation restaurant management",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {children}
        
        {/* 2. ADD THE GLOBAL TOASTER WITH PREMIUM STYLING */}
        <Toaster 
          position="top-center"
          reverseOrder={false}
          toastOptions={{
            // Default styling for all toasts
            style: {
              background: 'rgba(255, 255, 255, 0.9)',
              backdropFilter: 'blur(10px)',
              color: '#0f172a', // slate-900
              fontWeight: '900',
              fontSize: '14px',
              borderRadius: '16px',
              border: '1px solid #f1f5f9', // slate-100
              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.01)',
              padding: '16px 24px',
            },
            success: {
              iconTheme: {
                primary: '#10b981', // emerald-500
                secondary: '#ffffff',
              },
            },
            error: {
              iconTheme: {
                primary: '#f43f5e', // rose-500
                secondary: '#ffffff',
              },
            },
          }}
        />
      </body>
    </html>
  );
}