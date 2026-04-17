"use client";
import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

/**
 * Enterprise Icon System
 */
export function Icon({ name, className = "", size = 20, filled = false }) {
  return (
    <span
      className={`material-symbols-outlined select-none inline-flex items-center justify-center transition-colors ${className}`}
      style={{
        fontSize: size,
        fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' 400, 'GRAD' 0, 'opsz' 24`
      }}
    >
      {name}
    </span>
  );
}

/**
 * Count-Up Hook — animates a number from 0 to target
 */
function useCountUp(target, duration = 900, enabled = true) {
  const [count, setCount] = useState(0);
  const frameRef = useRef(null);

  useEffect(() => {
    if (!enabled) { setCount(target); return; }
    const start = performance.now();
    const animate = (now) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));
      if (progress < 1) frameRef.current = requestAnimationFrame(animate);
    };
    frameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameRef.current);
  }, [target, duration, enabled]);

  return count;
}

/**
 * Enterprise Functional Button
 */
export function Button({
  children, onClick, variant = "primary", icon,
  className = "", disabled = false, loading = false, size = "md"
}) {
  const variants = {
    primary:   "bg-orange-500 text-white hover:bg-orange-400 border-orange-400/20 shadow-sm shadow-orange-500/20",
    secondary: "bg-white/[0.05] text-stone-300 hover:text-white hover:bg-white/[0.08] border-white/[0.06]",
    ghost:     "bg-transparent text-stone-400 hover:text-white hover:bg-white/[0.04] border-transparent",
    danger:    "bg-red-950/30 text-red-400 hover:bg-red-600 hover:text-white border-red-500/20",
    success:   "bg-emerald-950/30 text-emerald-400 hover:bg-emerald-600 hover:text-white border-emerald-500/20",
    info:      "bg-blue-950/30 text-blue-400 hover:bg-blue-600 hover:text-white border-blue-500/20",
  };
  const sizes = {
    sm: "px-3 py-1.5 text-xs rounded-md gap-2",
    md: "px-4 py-2.5 text-sm rounded-lg gap-2.5",
    lg: "px-6 py-3.5 text-base rounded-xl gap-3",
  };

  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      whileHover={{ scale: 1.02 }}
      disabled={disabled || loading}
      onClick={onClick}
      className={`
        relative inline-flex items-center justify-center font-semibold tracking-tight
        transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed
        border border-solid ripple-btn
        ${variants[variant]} ${sizes[size]} ${className}
      `}
    >
      {loading ? (
        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        <>
          {icon && <Icon name={icon} size={size === 'lg' ? 22 : 18} />}
          {children}
        </>
      )}
    </motion.button>
  );
}

/**
 * Glassmorphism Data Card
 */
export function Card({ children, className = "", p = "p-6", hover = false, onClick, noMotion = false }) {
  const content = (
    <div
      onClick={onClick}
      className={`ent-card ${hover ? "cursor-pointer" : ""} ${p} ${className}`}
    >
      {children}
    </div>
  );

  if (noMotion) return content;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
    >
      {content}
    </motion.div>
  );
}

/**
 * Clinical Status Badge
 */
export function Badge({ children, variant = "info", className = "" }) {
  const variants = {
    success: "bg-emerald-500/10 text-emerald-400 border-emerald-500/15",
    warning: "bg-amber-500/10  text-amber-400  border-amber-500/15",
    danger:  "bg-red-500/10    text-red-400    border-red-500/15",
    info:    "bg-blue-500/10   text-blue-400   border-blue-500/15",
    warm:    "bg-orange-500/10 text-orange-400 border-orange-500/15",
    muted:   "bg-white/5       text-stone-500  border-white/5",
  };

  return (
    <span className={`px-2 py-0.5 inline-flex items-center rounded-md text-[10px] font-bold uppercase tracking-wider border ${variants[variant] ?? variants.info} ${className}`}>
      {children}
    </span>
  );
}

/**
 * Enterprise Stat Group — with count-up animation
 */
export function StatGroup({ label, value, trend, icon, color = "blue" }) {
  // Extract numeric part for count-up (handles "50%", "8", "Good" etc.)
  const numericMatch = value?.match(/(\d+)/);
  const numericValue = numericMatch ? parseInt(numericMatch[1]) : null;
  const suffix       = numericMatch ? value.replace(numericMatch[1], '') : '';
  const countedUp    = useCountUp(numericValue ?? 0, 900, numericValue !== null);
  const displayValue = numericValue !== null ? `${countedUp}${suffix}` : value;

  const colorMap = {
    blue:    "text-blue-400",
    emerald: "text-emerald-400",
    red:     "text-red-400",
    amber:   "text-amber-400",
    orange:  "text-orange-400",
  };

  return (
    <Card p="p-5" hover className="flex-1 min-w-[160px]">
      <div className="flex justify-between items-start mb-3">
        <div className={`p-2 rounded-lg bg-white/[0.04] border border-white/[0.05] ${colorMap[color] ?? colorMap.blue}`}>
          <Icon name={icon} size={18} />
        </div>
        {trend && (
          <div className={`text-[9px] font-bold flex items-center gap-1 ${trend.includes('Good') || trend.startsWith('+') ? 'text-emerald-400' : trend.includes('Low') || trend.startsWith('-') ? 'text-red-400' : 'text-stone-500'}`}>
            <Icon name={trend.startsWith('+') || trend.includes('Good') ? 'trending_up' : trend.startsWith('-') || trend.includes('Low') ? 'trending_down' : 'remove'} size={11} />
            {trend}
          </div>
        )}
      </div>
      <p className="text-[10px] font-bold text-stone-600 uppercase tracking-widest leading-none mb-1.5">{label}</p>
      <h3 className="text-xl font-black text-white tracking-tighter">{displayValue}</h3>
    </Card>
  );
}

/**
 * Data Grid Table Primitive
 */
export function DataRow({ label, value, icon, className = "" }) {
  return (
    <div className={`flex items-center justify-between py-3 border-b border-white/[0.03] last:border-0 ${className}`}>
      <div className="flex items-center gap-3">
        {icon && <Icon name={icon} size={16} className="text-stone-500" />}
        <span className="text-xs font-medium text-stone-400">{label}</span>
      </div>
      <span className="text-xs font-semibold text-white">{value}</span>
    </div>
  );
}
