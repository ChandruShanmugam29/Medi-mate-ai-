"use client";
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Icon, Button, Badge } from "../ui/Enterprise";

// ─── Live Clock ───────────────────────────────────────────────────────────────
function LiveClock({ collapsed }) {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const day  = now.toLocaleDateString([], { weekday: 'long' });
  const date = now.toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' });

  if (collapsed) return (
    <div className="hidden lg:flex items-center px-3 py-1.5 bg-white/[0.02] border border-white/[0.05] rounded-lg">
      <span className="font-mono text-xs font-black text-white tracking-tighter">{time.slice(0,5)}</span>
    </div>
  );

  return (
    <div className="hidden lg:flex items-center gap-5 px-6 py-2 bg-white/[0.02] border border-white/[0.05] rounded-xl">
      <div className="flex items-end gap-2">
        <span className="font-mono text-xl font-black text-white leading-none tracking-tighter">{time}</span>
      </div>
      <div className="w-px h-8 bg-white/[0.06]" />
      <div className="flex flex-col justify-center">
        <p className="text-[11px] font-bold text-blue-400 leading-none tracking-widest uppercase">{day}</p>
        <p className="text-[10px] font-bold text-zinc-500 leading-none tracking-widest uppercase mt-1">{date}</p>
      </div>
    </div>
  );
}

export default function AppLayout({ children, view, setView, navItems, user, activeRole, onRoleSwitch }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-screen flex text-zinc-200 selection:bg-blue-600/30">

      {/* Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 72 : 280 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="border-r border-orange-900/20 bg-[#0c0a07] flex flex-col sticky top-0 h-screen z-[140] overflow-hidden"
      >
        {/* Logo + Collapse Toggle */}
        <div className={`flex items-center justify-between p-4 pt-6 ${collapsed ? 'px-3' : 'px-6'}`}>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.15 }}
                className="flex items-center gap-3"
              >
                <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-lg shrink-0">
                  <Icon name="health_and_safety" size={18} />
                </div>
                <div>
                  <h1 className="text-sm font-bold tracking-tight text-white leading-none">MediMate <span className="text-blue-500">AI</span></h1>
                  <span className="text-[8px] font-bold text-zinc-500 uppercase tracking-[0.2em]">Medicine Assistant</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {collapsed && (
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-lg mx-auto">
              <Icon name="health_and_safety" size={18} />
            </div>
          )}

          <button
            onClick={() => setCollapsed(c => !c)}
            className={`w-7 h-7 rounded-lg border border-white/[0.06] flex items-center justify-center text-zinc-600 hover:text-zinc-300 hover:border-zinc-600 transition-all ${collapsed ? 'hidden' : ''}`}
          >
            <Icon name="chevron_left" size={16} />
          </button>
        </div>

        {/* Collapse button when collapsed */}
        {collapsed && (
          <button
            onClick={() => setCollapsed(false)}
            className="mx-auto mt-2 w-7 h-7 rounded-lg border border-white/[0.06] flex items-center justify-center text-zinc-600 hover:text-zinc-300 hover:border-zinc-600 transition-all"
          >
            <Icon name="chevron_right" size={16} />
          </button>
        )}

        {/* Role Switch */}
        {!collapsed && (
          <div className="px-4 pb-4">
            <div className="p-1 rounded-lg bg-white/[0.03] border border-white/[0.05] grid grid-cols-2 gap-1">
              <button
                onClick={() => onRoleSwitch('elder')}
                className={`py-1.5 text-[9px] font-bold uppercase tracking-wider rounded-md transition-all ${activeRole === 'elder' ? 'bg-white/5 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
              >Patient</button>
              <button
                onClick={() => onRoleSwitch('caregiver')}
                className={`py-1.5 text-[9px] font-bold uppercase tracking-wider rounded-md transition-all ${activeRole === 'caregiver' ? 'bg-white/5 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
              >Caregiver</button>
            </div>
          </div>
        )}

        {/* Role pills when collapsed */}
        {collapsed && (
          <div className="flex flex-col items-center gap-1 px-2 pb-3">
            <button
              onClick={() => onRoleSwitch('elder')}
              title="Patient"
              className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${activeRole === 'elder' ? 'bg-white/10 text-white' : 'text-zinc-600 hover:text-zinc-300'}`}
            >
              <Icon name="person" size={18} />
            </button>
            <button
              onClick={() => onRoleSwitch('caregiver')}
              title="Caregiver"
              className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${activeRole === 'caregiver' ? 'bg-white/10 text-white' : 'text-zinc-600 hover:text-zinc-300'}`}
            >
              <Icon name="medical_services" size={18} />
            </button>
          </div>
        )}

        {/* Nav Divider */}
        {!collapsed && (
          <p className="px-6 text-[8px] font-black text-zinc-700 uppercase tracking-[0.2em] mb-2">Menu</p>
        )}
        <div className={`w-full h-px bg-white/[0.03] ${collapsed ? 'mb-3' : 'mb-2'}`} />

        {/* Nav Items */}
        <nav className={`flex-1 space-y-0.5 ${collapsed ? 'px-2' : 'px-3'}`}>
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              title={item.label}
              className={`w-full flex items-center transition-all rounded-lg group ${
                collapsed ? 'justify-center h-10 w-10 mx-auto' : 'gap-3 px-3 h-10'
              } ${view === item.id
                ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20 nav-glow'
                : 'text-stone-500 hover:text-stone-200 hover:bg-white/[0.03]'
              }`}
            >
              <Icon name={item.icon} size={17} filled={view === item.id} />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    exit={{ opacity: 0, width: 0 }}
                    transition={{ duration: 0.15 }}
                    className="font-semibold uppercase tracking-wider text-[10px] whitespace-nowrap overflow-hidden"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          ))}
        </nav>

        {/* User profile */}
        <div className={`mt-auto border-t border-white/[0.03] ${collapsed ? 'p-2' : 'p-4'}`}>
          {collapsed ? (
            <div className="w-9 h-9 rounded-lg bg-zinc-800 border border-white/10 flex items-center justify-center font-bold text-xs text-zinc-400 mx-auto">
              {user?.full_name?.charAt(0) || 'U'}
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-zinc-900 border border-white/[0.05] flex items-center gap-3 hover:border-white/10 transition-all cursor-pointer">
              <div className="w-8 h-8 rounded-lg bg-zinc-800 border border-white/10 flex items-center justify-center font-bold text-xs text-zinc-400">
                {user?.full_name?.charAt(0) || 'U'}
              </div>
              <div className="flex-1 overflow-hidden min-w-0">
                <p className="text-xs font-bold text-white truncate tracking-tight">{user?.full_name || 'User'}</p>
                <p className="text-[9px] font-medium text-zinc-600">{user?.email || 'Signed In'}</p>
              </div>
              <Icon name="more_vert" size={14} className="text-zinc-700 shrink-0" />
            </div>
          )}
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 bg-transparent">
        <header className="h-16 glass-header px-8 flex items-center justify-between border-b border-white/[0.04]">
          {/* Left — status dot */}
          <div className="flex items-center gap-3">
            <div className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
            <p className="text-[9px] font-bold text-stone-600 uppercase tracking-[0.2em]">App Online</p>
          </div>
          {/* Right — Live Clock + Notification */}
          <div className="flex items-center gap-3">
            <LiveClock collapsed={collapsed} />
            <Button variant="secondary" size="sm" icon="notifications" className="rounded-lg h-8 w-8 p-0 border-white/10" />
          </div>
        </header>

        <section className="flex-1 overflow-y-auto custom-scrollbar pt-6 pb-24">
          <motion.div
            key={`${view}-${activeRole}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
            className="px-6 min-h-full"
          >
            {children}
          </motion.div>
        </section>
      </main>
    </div>
  );
}
