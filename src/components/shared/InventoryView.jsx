"use client";
import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, Button, Badge, Icon, DataRow } from "../ui/Enterprise";

export function InventoryView({ meds, onReplenish }) {
  const [selectedMed, setSelectedMed] = useState(null);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-8">
        {meds.length > 0 ? meds.map((med) => (
          <InventoryCard 
            key={med.id} 
            med={med} 
            onManage={() => setSelectedMed(med)} 
          />
        )) : (
          <div className="col-span-full py-24 text-center">
            <span className="material-symbols-outlined text-[48px] text-zinc-800">inventory_2</span>
            <p className="text-[10px] font-bold text-zinc-700 uppercase tracking-widest mt-4">No inventory records found</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {selectedMed && (
          <ReplenishModal 
            med={selectedMed} 
            onClose={() => setSelectedMed(null)} 
            onConfirm={(units) => {
              onReplenish(selectedMed.id, units);
              setSelectedMed(null);
            }} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function InventoryCard({ med, onManage }) {
  const capacity = 30; // Standard clinical strip capacity
  const isLow = med.stock_count <= (med.min_threshold || 5);

  return (
    <Card p="p-8" className={`relative overflow-hidden group border-white/[0.05] transition-all hover:border-blue-500/30 ${isLow ? 'bg-red-500/[0.02] border-red-500/20' : ''}`}>
      {isLow && (
        <div className="absolute top-0 right-0 p-4">
          <div className="flex items-center gap-2 px-2 py-1 bg-red-500/10 border border-red-500/20 rounded text-[8px] font-bold text-red-500 uppercase tracking-widest animate-pulse">
            Critical Depletion
          </div>
        </div>
      )}

      <div className="flex justify-between items-start mb-10">
        <div>
          <h3 className="text-xl font-bold text-white tracking-tight mb-1">{med.name}</h3>
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{med.purpose || "Health Protocol"}</p>
        </div>
        <Button variant="ghost" size="sm" icon="sync_alt" onClick={onManage}>Refill</Button>
      </div>

      {/* Visual Strip Engine */}
      <div className="space-y-6">
        <div className="flex items-center justify-between px-1">
          <div className="flex flex-col">
            <span className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest leading-none mb-1">Units Available</span>
            <span className="text-sm font-black text-blue-500">{med.stock_count} <span className="text-[9px] text-zinc-500">/ {capacity}</span></span>
          </div>
          <span className="text-[9px] font-bold text-zinc-600 uppercase tracking-wider">{Math.round((med.stock_count/capacity)*100)}% Capacity</span>
        </div>
        
        <div className="grid grid-cols-10 gap-2.5 p-4 bg-black/20 rounded-xl border border-white/[0.03]">
          {Array.from({ length: capacity }).map((_, i) => {
            const isAvailable = i < med.stock_count;
            return (
              <div 
                key={i} 
                className={`aspect-square rounded-full flex items-center justify-center transition-all duration-500 relative ${isAvailable ? 'bg-blue-600/20 border border-blue-500/30 shadow-[0_0_10px_rgba(59,130,246,0.1)]' : 'bg-zinc-900 border border-white/[0.03]'}`}
              >
                {isAvailable && (
                  <motion.div 
                    initial={{ scale: 0 }} 
                    animate={{ scale: 1 }} 
                    className={`w-2.5 h-2.5 rounded-full ${isLow ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]' : 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.4)]'}`} 
                  />
                )}
                {!isAvailable && <div className="w-1 h-1 rounded-full bg-zinc-800" />}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-8 pt-6 border-t border-white/[0.03] flex items-center justify-between">
        <div className="flex gap-4">
          <div className="space-y-1">
            <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-widest leading-none">Min Threshold</p>
            <p className="text-xs font-bold text-zinc-400">{med.min_threshold || 5} Units</p>
          </div>
          <div className="space-y-1">
            <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-widest leading-none">Daily Burn</p>
            <p className="text-xs font-bold text-zinc-400">2 Units/Day</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-widest leading-none">Date of Tablet Unit End</p>
          <p className={`text-xs font-bold ${isLow ? 'text-red-500' : 'text-emerald-500'}`}>
            {(() => {
              if (med.stock_count <= 0) return "EXHAUSTED";
              const days = Math.floor(med.stock_count / 2);
              const date = new Date();
              date.setDate(date.getDate() + days);
              return date.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
            })()}
          </p>
        </div>
      </div>
    </Card>
  );
}

function ReplenishModal({ med, onClose, onConfirm }) {
  const [units, setUnits] = useState(30);

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6 backdrop-blur-md bg-black/60">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }} 
        animate={{ opacity: 1, scale: 1 }} 
        exit={{ opacity: 0, scale: 0.95 }}
      >
        <Card p="p-10" className="max-w-md w-full border-blue-500/20">
          <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center text-white mb-8 shadow-lg">
            <Icon name="inventory_2" size={24} />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2 tracking-tight">Stock Replenishment</h2>
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em] mb-10">Confirm physical inventory synchronization</p>
          
          <div className="bg-zinc-950 p-6 rounded-xl border border-white/[0.05] mb-10 space-y-4">
            <div className="flex justify-between items-center text-xs font-bold uppercase tracking-widest">
              <span className="text-zinc-600">Current Stock</span>
              <span className="text-zinc-400">{med.stock_count} Units</span>
            </div>
            <div className="flex justify-between items-center text-xs font-bold uppercase tracking-widest">
              <span className="text-zinc-600">Action</span>
              <span className="text-blue-500">+ {units} Units Injection</span>
            </div>
          </div>

          <div className="space-y-4 mb-10">
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest px-1">Units to Add</label>
            <div className="grid grid-cols-3 gap-3">
              {[10, 30, 60].map((v) => (
                <button 
                  key={v}
                  onClick={() => setUnits(v)}
                  className={`py-3 rounded-lg border text-sm font-bold transition-all ${units === v ? 'bg-blue-600 border-blue-500 text-white' : 'bg-zinc-900 border-white/5 text-zinc-500 hover:border-zinc-700'}`}
                >
                  +{v}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={onClose}>Cancel Operation</Button>
            <Button variant="primary" className="flex-[2]" icon="verified" onClick={() => onConfirm(units)}>Confirm Protocol</Button>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
