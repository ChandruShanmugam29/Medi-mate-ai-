"use client";
import React, { useState } from "react";
import { Card, Button, Badge, Icon, StatGroup, DataRow } from "../ui/Enterprise";
import { motion, AnimatePresence } from "framer-motion";
import { VoiceReminderEngine } from "./VoiceReminderEngine";

const MOODS = [
  { score: 3, emoji: "😊", label: "Great", sub: "Feeling good!", color: "emerald", border: "border-emerald-500/30", bg: "bg-emerald-500/10", text: "text-emerald-400" },
  { score: 2, emoji: "😐", label: "Okay", sub: "Just alright", color: "amber", border: "border-amber-500/30", bg: "bg-amber-500/10", text: "text-amber-400" },
  { score: 1, emoji: "😟", label: "Unwell", sub: "Need attention", color: "red", border: "border-red-500/30", bg: "bg-red-500/10", text: "text-red-400" },
];

export default function ElderDashboard({ profile, meds, logs, onLogIntake, setView, onLogMood, onTriggerSOS, onDeleteMedication }) {
  const [celebrating, setCelebrating] = useState(false);
  const [sosActive, setSosActive] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [moodSent, setMoodSent] = useState(null);   // selected mood score
  const [moodLoading, setMoodLoading] = useState(false);
  const [moodToast, setMoodToast] = useState(null); // { label, color }

  // Filter meds
  const today = new Date().toISOString().split('T')[0];
  const todaysLogs = logs.filter(l => l.logged_at && l.logged_at.startsWith(today));
  const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };
  const takenCount = todaysLogs.filter(l => l.status === 'taken').length;
  const totalMeds = meds.length;
  const adherencePct = totalMeds > 0 ? Math.round((takenCount / totalMeds) * 100) : 0;
  const dueMeds = meds
    .filter(m => !todaysLogs.some(l => l.medication_id === m.id && l.status === 'taken'))
    .sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 1) - (PRIORITY_ORDER[b.priority] ?? 1));
  const nextMed = dueMeds[0] || null;

  const handleMood = async (mood) => {
    if (moodLoading || moodSent === mood.score) return;
    setMoodLoading(true);
    setMoodSent(mood.score);
    try {
      await fetch("/api/mood", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ score: mood.score }),
      });
      onLogMood?.(mood.score);
      setMoodToast({ label: mood.score === 1 ? `🚨 Alert sent to caregiver! Stay safe.` : `✅ Caregiver notified you're ${mood.label}`, color: mood.color });
    } catch (e) {
      setMoodToast({ label: "Couldn't notify caregiver. Try again.", color: "red" });
    } finally {
      setMoodLoading(false);
      setTimeout(() => setMoodToast(null), 3500);
    }
  };

  const handleSOS = () => {
    setSosActive(true);
    setTimeout(() => {
      navigator.geolocation.getCurrentPosition((pos) => {
        onTriggerSOS?.({ lat: pos.coords.latitude, long: pos.coords.longitude });
        setSosActive(false);
      });
    }, 2000);
  };

  const toggleVoice = () => {
    const nextState = !voiceEnabled;
    setVoiceEnabled(nextState);

    import("../../lib/voice/speech").then(({ speak, stopSpeaking }) => {
      stopSpeaking();
      if (nextState) {
        speak("Voice alerts are enabled.", "en-IN", 1);
      } else {
        speak("Voice alerts are disabled.", "en-IN", 1);
      }
    });
  };

  const handleTake = async (med) => {
    await onLogIntake(med.id, 'taken');
    setCelebrating(true);
    setTimeout(() => setCelebrating(false), 2000);
  };

  return (
    <div className="max-w-[1500px] mx-auto space-y-6">
      <VoiceReminderEngine meds={dueMeds} isEnabled={voiceEnabled} />

      {/* Patient Header */}
      <header className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-white/[0.05] flex items-center justify-center text-base font-bold text-zinc-400">
            {profile?.full_name?.charAt(0) || 'U'}
          </div>
          <div className="space-y-0.5">
            <h1 className="text-2xl font-bold tracking-tight text-white leading-none">
              Hello, {profile?.full_name?.split(' ')[0]} 👋
            </h1>
            <div className="flex items-center gap-2 mt-1">
              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest leading-none">Connected</span>
              <Badge variant="info">Synced</Badge>
            </div>
            {/* Sliding Toggle Switch */}
            <div className="pt-2 flex items-center gap-3">
              <button
                onClick={toggleVoice}
                className={`relative w-12 h-6 rounded-full transition-colors duration-300 focus:outline-none shadow-inner ${voiceEnabled ? "bg-blue-500" : "bg-zinc-800"}`}
              >
                <div className={`absolute left-1 top-1 w-4 h-4 rounded-full bg-white transition-transform duration-300 shadow-md flex items-center justify-center ${voiceEnabled ? "translate-x-6" : "translate-x-0"}`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${voiceEnabled ? "bg-blue-500" : "bg-zinc-400"}`} />
                </div>
              </button>
              <span className={`text-[10px] sm:text-xs font-black uppercase tracking-widest transition-colors duration-300 ${voiceEnabled ? "text-blue-400" : "text-zinc-500"}`}>
                {voiceEnabled ? "Voice Alerts On" : "Voice Alerts Off"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1">
          <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-wider">Today's Medicines</p>
          {dueMeds.length === 0 ? (
            <Badge variant="success">All Done ✓</Badge>
          ) : (
            <Badge variant="warning">{dueMeds.length} Pending</Badge>
          )}
        </div>
      </header>

      {/* ── Adherence Ring + Next Medicine ─────────────────────────── */}
      <div className="flex items-center gap-4 p-4 bg-zinc-900/60 border border-white/[0.05] rounded-2xl">
        {/* Adherence donut */}
        <div className="relative shrink-0">
          <svg width="72" height="72" viewBox="0 0 72 72">
            <circle cx="36" cy="36" r="28" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="7" />
            <motion.circle
              cx="36" cy="36" r="28"
              fill="none"
              stroke={adherencePct === 100 ? '#10b981' : adherencePct >= 50 ? '#3b82f6' : '#f59e0b'}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 28}`}
              initial={{ strokeDashoffset: 2 * Math.PI * 28 }}
              animate={{ strokeDashoffset: 2 * Math.PI * 28 * (1 - adherencePct / 100) }}
              transition={{ duration: 1.2, ease: 'easeOut', delay: 0.3 }}
              transform="rotate(-90 36 36)"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-base font-black text-white leading-none">{adherencePct}%</span>
            <span className="text-[7px] font-bold text-zinc-600 uppercase tracking-wider mt-0.5">Done</span>
          </div>
        </div>

        {/* Stats */}
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-white leading-none">{takenCount} of {totalMeds} taken today</p>
              <p className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest mt-0.5">Medicine Adherence</p>
            </div>
            {dueMeds.length === 0 ? (
              <span className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-[9px] font-bold text-emerald-400 uppercase tracking-widest">✓ All Done</span>
            ) : (
              <span className="px-2.5 py-1 bg-amber-500/10 border border-amber-500/20 rounded-lg text-[9px] font-bold text-amber-400 uppercase tracking-widest">{dueMeds.length} Left</span>
            )}
          </div>

          {/* Progress bar */}
          <div className="h-1.5 bg-white/[0.04] rounded-full overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${adherencePct === 100 ? 'bg-emerald-500' : adherencePct >= 50 ? 'bg-blue-500' : 'bg-amber-500'
                }`}
              initial={{ width: 0 }}
              animate={{ width: `${adherencePct}%` }}
              transition={{ duration: 1.2, ease: 'easeOut', delay: 0.3 }}
            />
          </div>

          {/* Next medicine chip */}
          {nextMed && (
            <div className="flex items-center gap-2 pt-0.5">
              <Icon name="schedule" size={11} className="text-zinc-600" />
              <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest">Up Next:</span>
              <span className="text-[9px] font-bold text-zinc-300">{nextMed.name}</span>
              {nextMed.reminder_time && (
                <span className="px-1.5 py-0.5 bg-blue-500/10 border border-blue-500/20 rounded text-[8px] font-bold text-blue-400">{nextMed.reminder_time}</span>
              )}
              {nextMed.priority === 'high' && (
                <span className="px-1.5 py-0.5 bg-red-500/10 border border-red-500/20 rounded text-[8px] font-bold text-red-400 animate-pulse">URGENT</span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── How Are You Feeling? — Mood bar ──────────────────────────── */}
      <div className="relative">
        <div className="flex items-center justify-between px-1 mb-2">
          <div className="flex items-center gap-2">
            <Icon name="mood" size={14} className="text-orange-400" />
            <span className="text-[9px] font-bold text-stone-500 uppercase tracking-[0.2em]">How Are You Feeling?</span>
          </div>
          {moodSent && (
            <span className="text-[9px] font-bold text-stone-600 uppercase tracking-widest">
              {MOODS.find(m => m.score === moodSent)?.emoji} Caregiver notified
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3">
          {MOODS.map(mood => {
            const isSelected = moodSent === mood.score;
            return (
              <motion.button
                key={mood.score}
                type="button"
                onClick={() => handleMood(mood)}
                whileHover={{ scale: 1.04, y: -1 }}
                whileTap={{ scale: 0.96 }}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: (3 - mood.score) * 0.07 }}
                disabled={moodLoading}
                className={`ripple-btn flex items-center gap-3 px-4 py-3 rounded-xl border transition-all text-left ${isSelected
                    ? `${mood.bg} ${mood.border} ${mood.text}`
                    : 'bg-stone-900/60 border-white/[0.06] text-stone-500 hover:border-orange-500/20 hover:text-stone-300'
                  }`}
              >
                <span className="text-2xl leading-none">{mood.emoji}</span>
                <div>
                  <p className={`text-xs font-bold leading-none ${isSelected ? mood.text : 'text-zinc-300'}`}>{mood.label}</p>
                  <p className="text-[9px] text-zinc-600 font-medium mt-0.5">{mood.sub}</p>
                </div>
                {isSelected && (
                  <Icon name="check_circle" size={14} className={`ml-auto ${mood.text}`} />
                )}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Mood toast notification */}
      <AnimatePresence>
        {moodToast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className={`fixed top-6 left-1/2 -translate-x-1/2 z-[300] px-6 py-3 rounded-xl border shadow-2xl backdrop-blur-md flex items-center gap-3 ${moodToast.color === 'red'
                ? 'bg-red-950/90 border-red-500/40 text-red-300'
                : moodToast.color === 'emerald'
                  ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-300'
                  : 'bg-amber-950/90 border-amber-500/40 text-amber-300'
              }`}
          >
            <Icon name={moodToast.color === 'red' ? 'notification_important' : 'notifications_active'} size={18} />
            <span className="text-sm font-bold">{moodToast.label}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fixed FAB Stack — bottom right (AI Chat above SOS) */}
      <div className="fixed bottom-8 right-8 z-[200] flex flex-col items-end gap-4">

        {/* AI Chat mini FAB */}
        <div className="group flex flex-col items-end gap-1.5">
          <AnimatePresence>
            <motion.div
              initial={{ opacity: 0, x: 8 }}
              whileHover={{ opacity: 1, x: 0 }}
              className="opacity-0 group-hover:opacity-100 transition-all duration-150 px-3 py-1.5 bg-zinc-900 border border-blue-500/20 rounded-lg shadow-lg pointer-events-none"
            >
              <p className="text-[9px] font-bold text-blue-400 whitespace-nowrap uppercase tracking-widest">Ask Dr. AI</p>
            </motion.div>
          </AnimatePresence>

          <motion.button
            onClick={() => setView('chat')}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.93 }}
            className="relative w-12 h-12 rounded-xl flex items-center justify-center shadow-xl bg-zinc-900 border border-blue-500/30 hover:border-blue-500/70 hover:bg-blue-950 transition-all"
          >
            <span className="absolute inset-0 rounded-xl bg-blue-500/10 animate-pulse" />
            <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6 relative z-10" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2C9.33 2 7.15 3.93 6.7 6.48C5.09 6.97 4 8.44 4 10.17C4 11.14 4.37 12.04 5 12.72V14C5 16.21 6.2 18.14 8 19.19V21H16V19.19C17.8 18.14 19 16.21 19 14V12.72C19.63 12.04 20 11.14 20 10.17C20 8.44 18.91 6.97 17.3 6.48C16.85 3.93 14.67 2 12 2Z" fill="rgba(59,130,246,0.15)" stroke="rgba(96,165,250,0.9)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="9.5" cy="10.5" r="1" fill="rgba(96,165,250,1)" />
              <circle cx="14.5" cy="10.5" r="1" fill="rgba(96,165,250,1)" />
              <path d="M9 14s1 1 3 1 3-1 3-1" stroke="rgba(96,165,250,0.9)" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
          </motion.button>
          <p className="text-[7px] font-bold text-zinc-700 uppercase tracking-[0.15em] text-right">Dr. AI</p>
        </div>

        {/* Divider */}
        <div className="w-8 h-[1px] bg-white/[0.04] self-center" />

        {/* Tooltip label — shows on hover */}
        <AnimatePresence>
          {sosActive && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8 }}
              className="px-4 py-2 bg-zinc-900 border border-red-500/30 rounded-xl shadow-xl"
            >
              <p className="text-[10px] font-bold text-red-400 uppercase tracking-widest">Sending alert to caregiver...</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* FAB Button */}
        <motion.button
          onClick={handleSOS}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          animate={sosActive ? { scale: [1, 1.06, 1] } : {}}
          transition={sosActive ? { repeat: Infinity, duration: 1 } : { type: "spring", stiffness: 400 }}
          className={`relative w-16 h-16 rounded-2xl flex items-center justify-center shadow-2xl transition-colors ${sosActive
              ? 'bg-red-600 border-2 border-red-400'
              : 'bg-red-600 border-2 border-red-500 hover:bg-red-500'
            }`}
        >
          {/* Pulsing ring */}
          {!sosActive && (
            <span className="absolute inset-0 rounded-2xl bg-red-500 animate-ping opacity-20" />
          )}
          <Icon
            name={sosActive ? "sync" : "emergency_home"}
            size={28}
            className={`text-white ${sosActive ? 'animate-spin' : ''}`}
            filled
          />
        </motion.button>

        <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-[0.2em] text-center">
          {sosActive ? 'Sending...' : 'SOS'}
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-5">
          {/* Section Header — large & visible for elderly */}
          <div className="flex items-center gap-3 px-1">
            <div className="w-10 h-10 rounded-2xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center shrink-0">
              <Icon name="medication" size={22} className="text-orange-400" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-none">Your Medicines Today</h2>
              <p className="text-xs text-orange-400/70 font-semibold mt-0.5">{dueMeds.length} remaining • Swipe right for taken, left to skip</p>
            </div>
          </div>

          <AnimatePresence mode="popLayout">
            {dueMeds.length > 0 ? (
              <div className="grid grid-cols-1 gap-5">
                {dueMeds.map((med, index) => (
                  <motion.div
                    key={med.id}
                    initial={{ opacity: 0, y: 20, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -80, scale: 0.94 }}
                    transition={{ delay: index * 0.07, duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                  >
                    <ProtocolItem med={med} onTake={() => handleTake(med)} onSnooze={() => onLogIntake(med.id, 'snoozed')} onDelete={() => onDeleteMedication?.(med.id)} />
                  </motion.div>
                ))}
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-14 px-6 rounded-3xl border border-emerald-500/20 bg-emerald-500/[0.04] text-center space-y-5"
              >
                <motion.div
                  animate={{ scale: [1, 1.15, 1] }}
                  transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
                  className="w-20 h-20 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mx-auto"
                >
                  <Icon name="verified" size={40} className="text-emerald-400" />
                </motion.div>
                <div>
                  <h3 className="text-2xl font-black text-white tracking-tight">All Done for Today! 🎉</h3>
                  <p className="text-sm font-bold text-emerald-500/70 mt-1">Great job staying on track</p>
                </div>
                <div className="flex items-center justify-center gap-8">
                  <div className="text-center">
                    <p className="text-3xl font-black text-emerald-400">{takenCount}</p>
                    <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mt-0.5">Taken</p>
                  </div>
                  <div className="w-px h-10 bg-white/[0.06]" />
                  <div className="text-center">
                    <p className="text-3xl font-black text-white">{totalMeds}</p>
                    <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mt-0.5">Total</p>
                  </div>
                  <div className="w-px h-10 bg-white/[0.06]" />
                  <div className="text-center">
                    <p className="text-3xl font-black text-emerald-400">100%</p>
                    <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mt-0.5">Adherence</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {celebrating && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[1000] flex items-center justify-center bg-zinc-950/80 backdrop-blur-md"
          >
            <Card className="text-center p-12 border-emerald-500/20 bg-emerald-950/10">
              <div className="w-20 h-20 rounded-full bg-emerald-500/20 mx-auto flex items-center justify-center border border-emerald-500/40 mb-8 animate-bounce">
                <Icon name="verified" size={40} className="text-emerald-500" />
              </div>
              <h2 className="text-3xl font-bold text-white mb-2 tracking-tight">Medicine Taken! 🎉</h2>
              <p className="text-emerald-500 text-[10px] font-bold uppercase tracking-[0.4em]">Great job staying on track</p>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const FOOD_ICON_MAP = {
  before_food: "restaurant",
  after_food: "soup_kitchen",
  with_food: "lunch_dining",
  any_time: "schedule",
};

const FOOD_LABEL_MAP = {
  before_food: "Before Food",
  after_food: "After Food",
  with_food: "With Food",
  any_time: "Anytime",
};

function ProtocolItem({ med, onTake, onSnooze, onDelete }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  const foodIcon = FOOD_ICON_MAP[med.food_timing] || "schedule";
  const foodLabel = FOOD_LABEL_MAP[med.food_timing] || (med.food_timing || "Anytime");

  const THRESHOLD = 110;
  const swipeRatio = Math.min(Math.abs(dragX) / THRESHOLD, 1);
  const isTaken = dragX > THRESHOLD * 0.35;
  const isSkipped = dragX < -THRESHOLD * 0.35;

  const handleDragEnd = (_, info) => {
    if (info.offset.x > THRESHOLD) {
      setDismissed(true);
      setTimeout(() => onTake(), 220);
    } else if (info.offset.x < -THRESHOLD) {
      setDismissed(true);
      setTimeout(() => onSnooze(), 220);
    }
    setDragX(0);
  };

  /* priority accent colors */
  const accentColor =
    isTaken ? '#10b981' :
      isSkipped ? '#ef4444' :
        med.priority === 'high' ? '#ef4444' :
          med.priority === 'medium' ? '#f59e0b' : '#3b82f6';

  const priorityBg =
    med.priority === 'high' ? 'from-red-500/10 to-red-500/5 border-red-500/25' :
      med.priority === 'medium' ? 'from-amber-500/10 to-amber-500/5 border-amber-500/25' :
        'from-blue-500/10 to-blue-500/5 border-blue-500/25';

  if (dismissed) return null;

  return (
    <div className="relative rounded-[2rem] overflow-hidden select-none shadow-xl">

      {/* ═══ TAKEN background (right swipe) ═══ */}
      <div
        className="absolute inset-0 flex items-center px-8 rounded-[2rem]"
        style={{
          background: `linear-gradient(90deg, rgba(16,185,129,${0.12 + swipeRatio * 0.45}) 0%, rgba(16,185,129,${swipeRatio * 0.08}) 100%)`,
          opacity: isTaken ? 1 : 0,
          transition: 'opacity 0.1s'
        }}
      >
        <div className="flex items-center gap-4">
          <motion.div
            animate={{ scale: isTaken ? [1, 1.25, 1] : 1 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className="w-16 h-16 rounded-full bg-emerald-500 shadow-lg shadow-emerald-500/40 flex items-center justify-center"
          >
            <Icon name="check" size={32} className="text-white" />
          </motion.div>
          <div>
            <p className="text-2xl font-black text-emerald-400 leading-none">TAKEN ✓</p>
            <p className="text-sm text-emerald-500/70 font-semibold mt-0.5">Keep swiping right!</p>
          </div>
        </div>
      </div>

      {/* ═══ SKIP background (left swipe) ═══ */}
      <div
        className="absolute inset-0 flex items-center justify-end px-8 rounded-[2rem]"
        style={{
          background: `linear-gradient(270deg, rgba(239,68,68,${0.12 + swipeRatio * 0.45}) 0%, rgba(239,68,68,${swipeRatio * 0.08}) 100%)`,
          opacity: isSkipped ? 1 : 0,
          transition: 'opacity 0.1s'
        }}
      >
        <div className="flex items-center gap-4">
          <div>
            <p className="text-2xl font-black text-red-400 leading-none text-right">SKIP ⟳</p>
            <p className="text-sm text-red-500/70 font-semibold mt-0.5 text-right">Keep swiping left!</p>
          </div>
          <motion.div
            animate={{ scale: isSkipped ? [1, 1.25, 1] : 1 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className="w-16 h-16 rounded-full bg-red-500 shadow-lg shadow-red-500/40 flex items-center justify-center"
          >
            <Icon name="snooze" size={32} className="text-white" />
          </motion.div>
        </div>
      </div>

      {/* ═══ Swipeable Card ═══ */}
      <motion.div
        drag="x"
        dragConstraints={{ left: -200, right: 200 }}
        dragElastic={0.12}
        onDrag={(_, info) => setDragX(info.offset.x)}
        onDragEnd={handleDragEnd}
        animate={{ x: 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 28 }}
        style={{ cursor: 'grab', touchAction: 'pan-y' }}
        whileTap={{ cursor: 'grabbing', scale: 0.99 }}
        className="relative z-10"
      >
        {/* Capsule card */}
        <div
          className={`bg-gradient-to-br ${priorityBg} border-2 rounded-[2rem] transition-all duration-200 overflow-hidden`}
          style={{
            borderColor: isTaken ? 'rgba(16,185,129,0.6)' : isSkipped ? 'rgba(239,68,68,0.6)' : undefined,
            boxShadow: isTaken
              ? '0 0 0 3px rgba(16,185,129,0.2), 0 16px 40px rgba(0,0,0,0.4)'
              : isSkipped
                ? '0 0 0 3px rgba(239,68,68,0.2), 0 16px 40px rgba(0,0,0,0.4)'
                : '0 8px 32px rgba(0,0,0,0.35)'
          }}
        >
          {/* Top accent bar */}
          <div className="h-1.5 w-full" style={{ background: accentColor, opacity: 0.85 }} />

          <div className="flex gap-0">
            {/* Left: Medicine image / icon */}
            <div className="flex items-center justify-center p-4 shrink-0">
              {med.strip_image_url ? (
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-white/10 bg-zinc-950 shadow-lg">
                  <img
                    src={med.strip_image_url}
                    alt={med.name}
                    className="w-full h-full object-cover"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                </div>
              ) : (
                <div
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl flex items-center justify-center shadow-lg"
                  style={{ background: `${accentColor}20`, border: `2px solid ${accentColor}40` }}
                >
                  <Icon name="medication" size={40} style={{ color: accentColor }} />
                </div>
              )}
            </div>

            {/* Right: Details */}
            <div className="flex-1 py-4 pr-4 min-w-0 space-y-3">

              {/* Name + Priority */}
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-2xl sm:text-3xl font-black text-white leading-tight tracking-tight break-words">
                  {med.name}
                </h4>
                {med.priority && (
                  <span
                    className={`shrink-0 mt-1 px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wide border ${med.priority === 'high' ? 'bg-red-500/15 border-red-500/40 text-red-300' :
                        med.priority === 'medium' ? 'bg-amber-500/15 border-amber-500/40 text-amber-300' :
                          'bg-zinc-700/60 border-zinc-600/50 text-zinc-300'
                      }`}
                  >
                    {med.priority === 'high' ? '🔴' : med.priority === 'medium' ? '🟡' : '⚪'} {med.priority}
                  </span>
                )}
              </div>

              {/* Detail chips — large & readable */}
              <div className="flex flex-wrap gap-2">
                {/* DOSE */}
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-500/15 border border-blue-500/30">
                  <Icon name="colorize" size={16} className="text-blue-400" />
                  <div>
                    <p className="text-[9px] font-bold text-blue-400/70 uppercase tracking-wider leading-none">Dose</p>
                    <p className="text-sm font-black text-blue-300 leading-tight">
                      {med.is_structured
                        ? `${med.dose_amount || '1'} ${med.dose_unit || 'Tablet(s)'}`
                        : (med.dosage_instructions || '1 Tablet')}
                    </p>
                  </div>
                </div>

                {/* TIME */}
                {med.reminder_time && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-500/15 border border-purple-500/30">
                    <Icon name="schedule" size={16} className="text-purple-400" />
                    <div>
                      <p className="text-[9px] font-bold text-purple-400/70 uppercase tracking-wider leading-none">Time</p>
                      <p className="text-sm font-black text-purple-300 leading-tight">{med.reminder_time}</p>
                    </div>
                  </div>
                )}

                {/* FOOD TIMING */}
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30">
                  <Icon name={foodIcon} size={16} className="text-emerald-400" />
                  <div>
                    <p className="text-[9px] font-bold text-emerald-400/70 uppercase tracking-wider leading-none">Food</p>
                    <p className="text-sm font-black text-emerald-300 leading-tight">{foodLabel}</p>
                  </div>
                </div>

                {/* FREQUENCY */}
                {med.frequency && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-700/50 border border-zinc-600/40">
                    <Icon name="repeat" size={16} className="text-zinc-400" />
                    <div>
                      <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider leading-none">Frequency</p>
                      <p className="text-sm font-black text-zinc-300 leading-tight">{med.frequency}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2 pt-1" onPointerDown={e => e.stopPropagation()}>
                <button
                  onClick={onTake}
                  className="flex-1 h-11 flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 rounded-xl text-white text-sm font-black uppercase tracking-wide transition-all shadow-md shadow-emerald-500/30 active:scale-95"
                >
                  <Icon name="check_circle" size={20} /> Taken
                </button>
                <button
                  onClick={onSnooze}
                  className="h-11 px-4 flex items-center justify-center gap-1.5 bg-zinc-800/80 border border-white/10 rounded-xl text-zinc-300 text-sm font-bold hover:bg-zinc-700 transition-all"
                >
                  <Icon name="snooze" size={18} /> Skip
                </button>
                {!confirmDelete ? (
                  <button
                    onClick={() => setConfirmDelete(true)}
                    className="h-11 w-11 flex items-center justify-center bg-zinc-800/80 border border-white/10 rounded-xl text-zinc-500 hover:border-red-500/40 hover:text-red-400 transition-all"
                  >
                    <Icon name="delete" size={18} />
                  </button>
                ) : (
                  <button
                    onClick={onDelete}
                    className="h-11 w-11 flex items-center justify-center bg-red-500/15 border border-red-500/50 rounded-xl text-red-400 animate-pulse"
                  >
                    <Icon name="delete_forever" size={18} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* ── Swipe hint bar ── */}
          <div className="flex items-center justify-between px-6 pb-3 gap-3">
            <motion.div
              className="flex items-center gap-2"
              animate={{ x: [0, -6, 0] }}
              transition={{ repeat: Infinity, repeatDelay: 1.8, duration: 0.55, ease: 'easeInOut' }}
            >
              <Icon name="keyboard_double_arrow_left" size={18} className="text-red-400/60" />
              <span className="text-xs font-bold text-red-400/50 uppercase tracking-wide">Skip</span>
            </motion.div>
            <div className="flex-1 h-[1px] bg-white/[0.06]" />
            <div className="flex items-center gap-1.5">
              <Icon name="swipe" size={16} className="text-zinc-600" />
              <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Swipe</span>
            </div>
            <div className="flex-1 h-[1px] bg-white/[0.06]" />
            <motion.div
              className="flex items-center gap-2"
              animate={{ x: [0, 6, 0] }}
              transition={{ repeat: Infinity, repeatDelay: 1.8, duration: 0.55, ease: 'easeInOut' }}
            >
              <span className="text-xs font-bold text-emerald-400/50 uppercase tracking-wide">Taken</span>
              <Icon name="keyboard_double_arrow_right" size={18} className="text-emerald-400/60" />
            </motion.div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

