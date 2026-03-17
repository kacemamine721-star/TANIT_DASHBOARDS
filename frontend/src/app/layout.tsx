import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";
import RoleNav from "@/components/RoleNav";

const inter = Inter({ 
  subsets: ["latin"],
  variable: '--font-inter'
});

const outfit = Outfit({ 
  subsets: ["latin"],
  variable: '--font-outfit'
});

export const metadata: Metadata = {
  title: "TANIT | Campus Flood Intelligence",
  description: "AI-powered flood prediction and safe routing for the University of Manouba",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable} dark`}>
      <body className="antialiased bg-[#0A0F1C] text-slate-200 overflow-hidden font-sans">
        <main className="h-screen w-screen">
          {children}
        </main>
      </body>
    </html>
  );
}
