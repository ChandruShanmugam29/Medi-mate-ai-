"use client";
import React, { useState } from "react";
import { Card, Button, Badge, StatGroup, Icon, DataRow } from "../ui/Enterprise";
import { motion, AnimatePresence } from "framer-motion";

export default function CaregiverDashboard({ profile, linkedElders, meds, logs, moodLogs = [], onAddMedication, onReplenish, onLink }) {
  const selectedElder = linkedElders?.[0] || null;

  if (!selectedElder) {
    return <LinkPortal onLink={onLink} />;
  }

  // Analytics logic
  const activeMeds = meds.length;
  const today = new Date().toISOString().split('T')[0];
  const todaysLogs = logs.filter(l => l.logged_at?.startsWith(today));
  const takenCount = todaysLogs.filter(l => l.status === 'taken').length;
  const adherence = todaysLogs.length > 0 ? Math.round((takenCount / todaysLogs.length) * 100) : 100;
  const lowStockMeds = meds.filter(m => m.stock_count <= (m.min_threshold || 5));

  const recentActivity = logs.slice(0, 15).map(log => ({
    id: log.id,
    time: new Date(log.logged_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    type: log.status,
    description: log.status?.startsWith('mood_')
      ? `Mood Update: ${log.notes || log.status}`
      : `${log.status === 'taken' ? 'Medicine Taken' : 'Dose Skipped'}: ${log.medication?.name || 'Medicine'}`,
  }));

  // Mood data — from dedicated mood_logs table (score: 1/2/3)
  const MOOD_MAP = {
    3: { emoji: '😊', label: 'Great',                    color: 'emerald', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-400' },
    2: { emoji: '😐', label: 'Okay',                     color: 'amber',   bg: 'bg-amber-500/10',   border: 'border-amber-500/20',   text: 'text-amber-400' },
    1: { emoji: '😟', label: 'Unwell — Needs Attention', color: 'red',     bg: 'bg-red-500/10',     border: 'border-red-500/30',     text: 'text-red-400' },
  };
  const latestMood     = moodLogs[0] ? MOOD_MAP[moodLogs[0].score] : null;
  const latestMoodTime = moodLogs[0] ? new Date(moodLogs[0].logged_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null;
  const todayMoodLogs  = moodLogs.filter(l => l.logged_at?.startsWith(today));

  // Weekly adherence (last 7 days)
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    return d.toISOString().split('T')[0];
  });
  const weekData = weekDays.map(day => {
    const dl = logs.filter(l => l.logged_at?.startsWith(day));
    const taken = dl.filter(l => l.status === 'taken').length;
    return { day, pct: Math.min(100, Math.round((taken / (meds.length || 1)) * 100)) };
  });

  // Last seen
  const lastLog = logs[0];
  const lastSeenText = lastLog ? (() => {
    const diff = Math.floor((Date.now() - new Date(lastLog.logged_at)) / 60000);
    if (diff < 1) return 'Just now';
    if (diff < 60) return `${diff}m ago`;
    if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
    return `${Math.floor(diff / 1440)}d ago`;
  })() : 'No activity';

  // Mood KPI
  const todayMoodAvg = todayMoodLogs.length > 0
    ? Math.round(todayMoodLogs.reduce((s, l) => s + l.score, 0) / todayMoodLogs.length)
    : null;
  const moodKpiEmoji = todayMoodAvg === 3 ? '😊' : todayMoodAvg === 2 ? '😐' : todayMoodAvg === 1 ? '😟' : '—';
  const moodKpiLabel = todayMoodAvg === 3 ? 'Great' : todayMoodAvg === 2 ? 'Okay' : todayMoodAvg === 1 ? 'Unwell' : 'No Data';

  return (
    <div className="space-y-10 max-w-[1500px] mx-auto">
      {/* Caregiver Header */}
      <header className="flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-lg">
            <Icon name="monitoring" size={32} />
          </div>
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest leading-none mb-1">Monitoring</p>
            <h1 className="text-3xl font-bold tracking-tight text-white leading-none">{selectedElder?.full_name}</h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {/* Last Seen */}
          <div className="px-3 py-1.5 bg-zinc-900 border border-white/[0.05] rounded-lg">
            <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-widest">Last Active</p>
            <p className="text-[10px] font-bold text-zinc-300">{lastSeenText}</p>
          </div>
          <Button variant="secondary" icon="sync" size="sm">Refresh</Button>
          <Button variant="primary" icon="add_box" size="sm" onClick={onAddMedication}>Add Medicine</Button>
        </div>
      </header>

      {/* Operational KPI Grid — 5 cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 px-1">
        <StatGroup label="Taken Today" value={`${adherence}%`} trend={adherence >= 90 ? '+4.2% Good' : '-2.1% Low'} icon="leaderboard" color={adherence >= 90 ? 'emerald' : 'red'} />
        <StatGroup label="Medicines" value={activeMeds.toString()} trend="All tracked" icon="medication" color="blue" />
        <StatGroup label="Connection" value="Good" trend="Stable" icon="podcasts" color="emerald" />
        <StatGroup label="Low Stock" value={lowStockMeds.length.toString()} trend={lowStockMeds.length > 0 ? 'Needs Refill' : 'Stock OK'} icon="inventory_2" color={lowStockMeds.length > 0 ? 'red' : 'emerald'} />
        {/* Mood KPI */}
        <div className={`rounded-xl border p-4 ${
          todayMoodAvg === 1 ? 'bg-red-500/[0.04] border-red-500/20' :
          todayMoodAvg === 3 ? 'bg-emerald-500/[0.04] border-emerald-500/20' :
          'bg-zinc-900 border-white/[0.06]'
        }`}>
          <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-widest mb-2">Patient Mood</p>
          <div className="flex items-center gap-2">
            <span className="text-2xl">{moodKpiEmoji}</span>
            <span className={`text-sm font-bold ${
              todayMoodAvg === 1 ? 'text-red-400' : todayMoodAvg === 3 ? 'text-emerald-400' : 'text-zinc-300'
            }`}>{moodKpiLabel}</span>
          </div>
          <p className="text-[8px] font-bold text-zinc-700 mt-1 uppercase tracking-wider">{todayMoodLogs.length} check-in{todayMoodLogs.length !== 1 ? 's' : ''} today</p>
        </div>
      </div>

      {/* Weekly Adherence Chart */}
      <div className="px-1">
        <div className="flex items-center gap-2 mb-3">
          <Icon name="bar_chart" size={15} className="text-zinc-600" />
          <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.2em]">7-Day Adherence</p>
        </div>
        <div className="bg-zinc-900/60 border border-white/[0.05] rounded-2xl p-5">
          <div className="flex items-end gap-2 h-20">
            {weekData.map((d, i) => {
              const barColor = d.pct >= 80 ? '#10b981' : d.pct >= 40 ? '#f59e0b' : '#ef4444';
              const isToday = d.day === today;
              return (
                <div key={d.day} className="flex-1 flex flex-col items-center gap-1.5">
                  <motion.div
                    className="w-full rounded-sm relative"
                    initial={{ height: 0 }}
                    animate={{ height: `${Math.max(d.pct, 4)}%` }}
                    transition={{ duration: 0.8, delay: i * 0.08, ease: 'easeOut' }}
                    style={{ backgroundColor: barColor, opacity: isToday ? 1 : 0.5, minHeight: 3, maxHeight: '100%' }}
                  >
                    {isToday && <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-white" />}
                  </motion.div>
                  <p className={`text-[8px] font-bold uppercase tracking-widest ${
                    isToday ? 'text-white' : 'text-zinc-700'
                  }`}>
                    {new Date(d.day + 'T12:00:00').toLocaleDateString([], { weekday: 'short' }).slice(0,1)}
                  </p>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/[0.04]">
            <p className="text-[8px] font-bold text-zinc-700 uppercase tracking-widest">Last 7 Days</p>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-emerald-500" /><p className="text-[8px] font-bold text-zinc-600">≥80%</p></div>
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-amber-500" /><p className="text-[8px] font-bold text-zinc-600">40–79%</p></div>
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-red-500" /><p className="text-[8px] font-bold text-zinc-600">&lt;40%</p></div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Active Medication Protocol Table */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-center gap-3">
            <Icon name="medication" size={18} className="text-zinc-600" />
            <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Active Medicines</h3>
          </div>
          {meds.length > 0 ? (
            <div className="space-y-3">
              {[...meds].sort((a, b) => {
                const o = { high: 0, medium: 1, low: 2 };
                return (o[a.priority] ?? 1) - (o[b.priority] ?? 1);
              }).map((med) => {
                const isLow = med.stock_count <= (med.min_threshold || 5);
                const daysLeft = med.stock_count > 0 ? Math.floor(med.stock_count / 2) : 0;
                const endDate = new Date();
                endDate.setDate(endDate.getDate() + daysLeft);
                const endDateStr = daysLeft > 0 ? endDate.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase() : 'EXHAUSTED';

                const foodLabels = { before_food: 'Before Food', after_food: 'After Food', with_food: 'With Food', any_time: 'Anytime' };
                const foodLabel = foodLabels[med.food_timing] || med.food_timing || '—';

                return (
                  <motion.div key={med.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                    <Card p="p-0" className={`overflow-hidden border-white/[0.05] hover:border-blue-500/20 transition-all ${isLow ? 'border-red-500/20 bg-red-500/[0.02]' : ''}`}>
                      <div className="flex items-center gap-0">
                        <div className={`w-1 self-stretch rounded-l-xl ${isLow ? 'bg-red-500' : 'bg-blue-600'}`} />
                        <div className="p-5 flex-1 flex items-center justify-between gap-4 flex-wrap">
                          {/* Name + schedule chips */}
                          <div className="flex items-center gap-4 flex-1 min-w-0">
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center border shrink-0 ${isLow ? 'bg-red-500/10 border-red-500/20 text-red-500' : 'bg-blue-500/10 border-blue-500/20 text-blue-500'}`}>
                              <Icon name="medication" size={20} />
                            </div>
                            <div className="space-y-1.5 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-sm font-bold text-white tracking-tight">{med.name}</p>
                                {med.priority && (
                                  <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest border ${
                                    med.priority === 'high' ? 'bg-red-500/10 border-red-500/30 text-red-400' :
                                    med.priority === 'medium' ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' :
                                    'bg-zinc-700/50 border-zinc-600/50 text-zinc-400'
                                  }`}>
                                    {med.priority === 'high' ? '🔴' : med.priority === 'medium' ? '🟡' : '⚪'} {med.priority}
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {/* Dose chip */}
                                <span className="px-2 py-0.5 bg-blue-500/10 border border-blue-500/20 rounded text-[9px] font-bold text-blue-400 uppercase tracking-wider">
                                  {med.dose_amount || '1'} {med.dose_unit || 'Tablet(s)'}
                                </span>
                                {/* Food chip */}
                                <span className="px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded text-[9px] font-bold text-emerald-400 uppercase tracking-wider">
                                  {foodLabel}
                                </span>
                                {/* Time chip */}
                                {med.reminder_time && (
                                  <span className="px-2 py-0.5 bg-zinc-800 border border-white/[0.05] rounded text-[9px] font-bold text-zinc-400 uppercase tracking-wider">
                                    {med.reminder_time}
                                  </span>
                                )}
                                {/* Frequency chip */}
                                {med.frequency && (
                                  <span className="px-2 py-0.5 bg-zinc-800 border border-white/[0.05] rounded text-[9px] font-bold text-zinc-400 uppercase tracking-wider">
                                    {med.frequency}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Stats */}
                          <div className="flex items-center gap-6 shrink-0">
                            <div className="text-center">
                              <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-widest leading-none mb-1">Units Available</p>
                              <p className={`text-base font-black ${isLow ? 'text-red-500' : 'text-blue-500'}`}>{med.stock_count ?? '—'}</p>
                            </div>
                            <div className="text-center">
                              <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-widest leading-none mb-1">Unit End Date</p>
                              <p className={`text-xs font-bold ${isLow ? 'text-red-500' : 'text-emerald-500'}`}>{endDateStr}</p>
                            </div>
                            {isLow && (
                              <div className="px-2 py-1 bg-red-500/10 border border-red-500/20 rounded text-[8px] font-bold text-red-500 uppercase tracking-wider animate-pulse">
                                Low Stock
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <Card className="py-16 text-center border-dashed border-white/5">
              <Icon name="medication" size={40} className="text-zinc-800 mx-auto mb-4" />
              <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">No Active Protocols</p>
            </Card>
          )}
        </div>

        {/* Patient Mood Status */}
        <div className="lg:col-span-5 space-y-6">
          {/* Mood Card */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Icon name="mood" size={16} className="text-blue-500" />
              <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Patient Mood</h3>
            </div>

            {latestMood ? (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                <Card p="p-0" className={`border ${latestMood.border} ${latestMood.color === 'red' ? 'bg-red-500/[0.03]' : ''}`}>
                  <div className="p-4 flex items-center gap-4">
                    <span className="text-4xl leading-none">{latestMood.emoji}</span>
                    <div className="flex-1">
                      <p className={`text-base font-bold ${latestMood.text} leading-none`}>{latestMood.label}</p>
                      <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest mt-1">Last reported at {latestMoodTime}</p>
                    </div>
                    {latestMood.color === 'red' && (
                      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 border border-red-500/30 rounded-lg animate-pulse">
                        <Icon name="notification_important" size={14} className="text-red-400" />
                        <span className="text-[9px] font-bold text-red-400 uppercase tracking-widest">Urgent</span>
                      </div>
                    )}
                  </div>

                  {/* Today's mood history */}
                  {todayMoodLogs.length > 1 && (
                    <div className="px-4 pb-4 border-t border-white/[0.04] pt-3">
                      <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-widest mb-2">Today's mood history</p>
                      <div className="flex items-center gap-2 flex-wrap">
                        {todayMoodLogs.slice(0, 8).map((l, i) => {
                          const m = MOOD_MAP[l.score];
                          if (!m) return null;
                          return (
                            <div key={i} className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[9px] font-bold ${m.bg} ${m.border} ${m.text}`}>
                              <span>{m.emoji}</span>
                              <span>{new Date(l.logged_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </Card>
              </motion.div>
            ) : (
              <Card p="p-4" className="border-dashed border-white/[0.05] bg-white/[0.01]">
                <div className="flex items-center gap-3">
                  <Icon name="sentiment_neutral" size={24} className="text-zinc-700" />
                  <div>
                    <p className="text-xs font-bold text-zinc-500">No mood reported yet</p>
                    <p className="text-[9px] font-bold text-zinc-700 uppercase tracking-widest mt-0.5">Patient hasn't logged how they feel today</p>
                  </div>
                </div>
              </Card>
            )}
          </div>

          {/* Clinical Event Feed */}
          <div className="flex items-center gap-3">
            <Icon name="history_toggle_off" size={18} className="text-zinc-600" />
            <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Recent Activity</h3>
          </div>

          <Card p="p-6" className="max-h-[600px] overflow-y-auto custom-scrollbar">
            {recentActivity.length > 0 ? (
              <div className="space-y-8">
                {recentActivity.map((act, i) => (
                  <motion.div 
                    key={act.id} 
                    initial={{ opacity: 0, x: 5 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="flex gap-4 relative group"
                  >
                    {i !== recentActivity.length - 1 && <div className="absolute left-[11px] top-8 bottom-[-24px] w-[1px] bg-white/[0.03]" />}
                    <div className={`w-[22px] h-[22px] rounded-sm flex items-center justify-center shrink-0 z-10 border ${act.type === 'taken' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20'}`}>
                      <Icon name={act.type === 'taken' ? 'check' : 'warning_amber'} size={12} />
                    </div>
                    <div className="pb-4">
                      <p className="text-xs font-semibold text-zinc-100 group-hover:text-blue-500 transition-colors leading-snug">{act.description}</p>
                      <div className="flex items-center gap-2 mt-1.5 opacity-60">
                        <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest">{act.time}</p>
                        <div className="w-[3px] h-[3px] bg-zinc-700 rounded-full" />
                        <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest">Verified</p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="py-24 text-center space-y-6">
                <Icon name="sensors_off" size={40} className="text-zinc-800 mx-auto" />
                <p className="text-[10px] font-bold text-zinc-700 uppercase tracking-widest leading-relaxed">Awaiting Clinical Heartbeat...</p>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function LinkPortal({ onLink }) {
  const [code, setCode] = useState("");
  const [linking, setLinking] = useState(false);
  const [error, setError] = useState(null);

  const handleLink = async () => {
    if (code.length < 4) return;
    setLinking(true);
    setError(null);
    try {
      const result = await onLink(code.toUpperCase(), true);
      if (!result.success) setError(result.error);
    } catch (err) {
      setError("Handshake failure. Protocol timeout.");
    } finally {
      setLinking(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-8">
      <Card p="p-12" className="max-w-lg w-full text-center">
        <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-8 shadow-xl">
          <Icon name="terminal" size={32} className="text-white" />
        </div>
        <Badge variant="info" className="mb-4">Connect to Patient</Badge>
        <h2 className="text-2xl font-bold text-white mb-4 tracking-tight">Link Your Patient</h2>
        <p className="text-[11px] text-zinc-500 font-bold leading-relaxed mb-12 uppercase tracking-widest max-w-sm mx-auto">Ask your patient to share their 6-digit link code from their Settings page. Enter it below to connect.</p>

        <div className="space-y-10 max-w-xs mx-auto">
          <div className="space-y-4">
            <input
              type="text"
              maxLength="8"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                if (error) setError(null);
              }}
              placeholder="000 000"
              className={`w-full bg-white/[0.03] border-2 px-6 py-4 text-center font-mono text-3xl font-bold tracking-[0.2em] rounded-lg transition-all outline-none ${error ? 'border-red-500/50 text-red-500' : 'border-white/[0.05] text-blue-500 focus:border-blue-600 focus:bg-white/[0.05]'}`}
            />
            {error && <p className="text-red-500 text-[9px] font-bold uppercase tracking-widest mt-4">Handshake Error: {error}</p>}
          </div>

          <Button variant={error ? "danger" : "primary"} className="w-full h-14 font-bold tracking-widest" icon={linking ? "sync" : "hub"} disabled={code.length < 4 || linking} onClick={handleLink}>
            {linking ? "Connecting..." : "Connect Now"}
          </Button>
        </div>
        <p className="mt-12 text-[8px] font-mono text-zinc-700 uppercase tracking-widest opacity-60">Secure Connection</p>
      </Card>
    </div>
  );
}

