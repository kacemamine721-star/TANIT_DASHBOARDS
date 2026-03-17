'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldAlert, Map, LayoutDashboard, Settings } from 'lucide-react';
import clsx from 'clsx';

export default function RoleNav() {
  const pathname = usePathname();

  const links = [
    { href: '/dashboard', label: 'Facilities', icon: LayoutDashboard },
    { href: '/admin', label: 'Admin', icon: Settings },
  ];

  return (
    <nav className="fixed top-0 w-full h-16 bg-[#0A0F1C]/90 backdrop-blur-md border-b border-white/10 z-50 flex items-center justify-between px-6">
      <div className="flex items-center gap-3">
        <div className="bg-cyan-500/10 p-1.5 rounded-lg border border-cyan-500/20 flex items-center justify-center">
          <img src="/icons/tanit-192.png" alt="TANIT Logo" className="w-6 h-6 object-contain drop-shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-white leading-tight">TANIT</h1>
          <p className="text-[10px] text-cyan-400 font-mono tracking-widest uppercase mt-0.5">Campus Intelligence</p>
        </div>
      </div>

      <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
        {links.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                "flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-200",
                isActive 
                  ? "bg-cyan-500/20 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.15)]" 
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              )}
            >
              <Icon className="w-4 h-4" />
              <span className="hidden sm:inline">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
