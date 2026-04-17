"use client";
import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, Button, Badge, Icon, DataRow } from "../ui/Enterprise";

// --- Image Compression Utility ---
const compressImage = (file, maxWidth = 200) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const bg = document.createElement("canvas");
        const ctx = bg.getContext("2d");
        const scale = maxWidth / img.width;
        if (scale >= 1) {
          resolve(event.target.result); // Do not upscale
          return;
        }
        bg.width = maxWidth;
        bg.height = img.height * scale;
        ctx.drawImage(img, 0, 0, bg.width, bg.height);
        resolve(bg.toDataURL("image/jpeg", 0.7));
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

// --- History View -------------------------------------------------------------
export function HistoryView({ logs }) {
  if (!logs || logs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center max-w-sm mx-auto">
        <div className="w-14 h-14 rounded-xl bg-zinc-900 border border-white/[0.05] flex items-center justify-center mb-6">
          <Icon name="history" size={28} className="text-zinc-600" />
        </div>
        <h3 className="text-lg font-bold text-white mb-2 tracking-tight">No Records Yet</h3>
        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest leading-relaxed">Records will appear here after you start logging your medicines.</p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6 pb-20">
      <div className="flex items-center gap-3 px-2">
        <Icon name="database" size={18} className="text-zinc-500" />
        <h2 className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Medicine Activity History</h2>
      </div>

      <Card p="p-0" className="overflow-hidden">
        <div className="grid grid-cols-1 divide-y divide-white/[0.03]">
          {logs.map((log) => {
            const date = new Date(log.logged_at);
            return (
              <div key={log.id} className="p-6 flex items-center justify-between group hover:bg-white/[0.01] transition-colors">
                <div className="flex items-center gap-6">
                  <div className={`w-[22px] h-[22px] rounded-sm flex items-center justify-center border ${log.status === 'taken' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20'}`}>
                    <Icon name={log.status === 'taken' ? 'check' : 'close'} size={14} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-zinc-100 group-hover:text-blue-500 transition-colors">{log.medication?.name || "Medicine Log"}</p>
                    <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest mt-1">
                      {date.toLocaleDateString()} · {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
                <Badge variant={log.status === 'taken' ? 'success' : 'danger'}>
                  {log.status === 'taken' ? 'Taken' : 'Missed'}
                </Badge>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

// --- Scanner View -------------------------------------------------------------
export function ScannerView({ onSave }) {
  const [state, setState] = useState("idle");
  const [data, setData] = useState(null);
  const [priority, setPriority] = useState("medium");
  const fileRef = useRef(null);

  const processFile = async (file) => {
    setState("loading");
    const fd = new FormData();
    fd.append("image", file);
    try {
      const res = await fetch("/api/ocr", { method: "POST", body: fd });
      const result = await res.json();
      if (result.error) throw new Error(result.error);
      
      try {
        const base64 = await compressImage(file, 200);
        result.strip_image_url = base64;
      } catch (err) {
        console.warn("Failed to compress image for preview");
      }

      setData(result);
      setState("done");
    } catch (err) {
      setState("error");
    }
  };

  return (
    <div className="w-full space-y-8 pb-20 px-1">
      <header className="space-y-2">
        <div className="flex items-center gap-3">
          <Icon name="center_focus_strong" size={18} className="text-blue-500" />
          <h2 className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Scan Medicine Label</h2>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-white leading-tight">Scan Your Medicine Strip</h1>
      </header>

      <AnimatePresence mode="wait">
        {state === "idle" && (
          <motion.div key="idle" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Card
              p="p-16"
              className="flex flex-col items-center justify-center text-center border-dashed border-white/[0.05] bg-white/[0.01] hover:border-blue-500/20 hover:bg-white/[0.02] transition-all group cursor-pointer"
              onClick={() => fileRef.current?.click()}
            >
              <div className="w-16 h-16 bg-blue-600 rounded-xl flex items-center justify-center mb-8 shadow-xl">
                <Icon name="add_a_photo" size={28} className="text-white" />
              </div>
              <h3 className="text-xl font-bold text-white mb-4 tracking-tight">Tap to Upload Photo</h3>
              <p className="text-[10px] text-zinc-500 font-bold max-w-xs uppercase tracking-widest leading-relaxed">Take a photo of your medicine label or strip. We'll read the name and dosage for you.</p>
              <input type="file" ref={fileRef} className="hidden" accept="image/*" onChange={e => e.target.files?.[0] && processFile(e.target.files[0])} />
            </Card>
          </motion.div>
        )}

        {state === "loading" && (
          <Card key="loading" p="p-24" className="flex flex-col items-center justify-center text-center">
            <div className="w-10 h-10 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-8" />
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest animate-pulse">Reading your medicine label...</p>
          </Card>
        )}

        {state === "done" && (
          <motion.div key="done" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <Card p="p-8" className="border-blue-500/20 bg-blue-900/5">
              <div className="flex justify-between items-start gap-8 mb-10">
                <div className="space-y-2">
                  <Badge variant="info">Medicine Found</Badge>
                  <h2 className="text-3xl font-bold text-white tracking-tight">{data.medicineName}</h2>
                </div>
                <div className="w-12 h-12 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-lg">
                  <Icon name="verified" size={24} filled />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                <div className="bg-stone-950 p-5 rounded-lg border border-white/[0.03]">
                  <p className="text-[9px] font-bold text-stone-600 uppercase tracking-[0.2em] mb-2 font-mono">Type</p>
                  <p className="text-lg font-bold text-stone-100">{data.tabletAnalysis?.stripType || "Standard Tablet"}</p>
                </div>
                <div className="bg-stone-950 p-5 rounded-lg border border-white/[0.03]">
                  <p className="text-[9px] font-bold text-stone-600 uppercase tracking-[0.2em] mb-2 font-mono">Used For</p>
                  <p className="text-lg font-bold text-stone-100">{data.purpose || "General Use"}</p>
                </div>
              </div>

              {/* Priority Selector */}
              <div className="mb-10 text-left">
                <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest flex items-center gap-2 mb-3">
                  <Icon name="flag" size={14} className="text-orange-400" /> Set Priority
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: "high", label: "High", sub: "Take immediately", icon: "priority_high", active: "bg-red-500/15 border-red-500/50 text-red-400", icon_c: "text-red-400" },
                    { value: "medium", label: "Medium", sub: "Take on schedule", icon: "flag", active: "bg-orange-500/15 border-orange-500/50 text-orange-400", icon_c: "text-orange-400" },
                    { value: "low", label: "Low", sub: "As convenient", icon: "low_priority", active: "bg-stone-600/30 border-stone-500/50 text-stone-300", icon_c: "text-stone-400" },
                  ].map(p => (
                    <button
                      type="button"
                      key={p.value}
                      onClick={() => setPriority(p.value)}
                      className={`ripple-btn py-4 px-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-2 transition-all ${
                        priority === p.value
                          ? p.active
                          : 'bg-stone-900 border-white/5 text-stone-500 hover:border-stone-600 hover:text-stone-300'
                      }`}
                    >
                      <Icon name={p.icon} size={20} className={priority === p.value ? p.icon_c : 'text-stone-600'} />
                      <div className="text-center">
                        <p className="text-xs font-bold leading-none">{p.label}</p>
                        <p className="text-[9px] text-stone-500 mt-1 font-medium tracking-wide hidden sm:block">{p.sub}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-3 pt-8 border-t border-white/[0.05]">
                <Button variant="ghost" className="flex-1 h-12" onClick={() => setState("idle")}>Scan Again</Button>
                <Button variant="primary" className="flex-[2] h-12" icon="save_as" onClick={() => {
                  const dosageWithPriority = `${data.dosage_instructions || 'Take as directed'} — Priority: ${priority}`;
                  onSave({ ...data, priority, dosage_instructions: dosageWithPriority });
                }}>Save Medicine</Button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Chat / Copilot View -------------------------------------------------------
export function ChatView({ meds }) {
  const [msgs, setMsgs] = useState([
    { role: "assistant", text: "Hi! I'm Dr. Zara, your AI health assistant. Ask me anything about your medicines or health!" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [msgs, loading]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = { role: "user", text: input };
    setMsgs([...msgs, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...msgs, userMsg].map(m => ({ role: m.role, content: m.text })),
          context: `Patient Medicines: ${meds.map(m => m.name).join(", ")}`
        })
      });
      const data = await res.text();
      setMsgs(prev => [...prev, { role: "assistant", text: data }]);
    } catch (err) {
      setMsgs(prev => [...prev, { role: "assistant", text: "I'm having trouble connecting. Please try again." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full h-[calc(100vh-8rem)] flex flex-col bg-[#0c0a07] rounded-2xl border border-white/[0.06] overflow-hidden shadow-2xl">
      <header className="px-6 py-4 border-b border-white/[0.05] bg-zinc-950 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-lg">
            <Icon name="smart_toy" size={24} />
          </div>
          <div className="space-y-0.5">
            <h2 className="text-base font-bold text-white tracking-tight leading-none">Dr. Zara AI</h2>
            <div className="flex items-center gap-2 mt-1">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest">Online & Ready</span>
            </div>
          </div>
        </div>
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar bg-white/[0.01]">
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] p-4 rounded-lg text-sm font-medium leading-relaxed ${m.role === 'user' ? 'bg-blue-600 text-white border border-blue-500' : 'bg-zinc-900 text-zinc-100 border border-white/[0.03]'}`}>
              {m.text}
            </div>
          </div>
        ))}
        {loading && <div className="flex justify-start"><div className="bg-zinc-900 px-4 py-2 rounded-lg border border-white/[0.03]"><div className="flex gap-1"><div className="w-1 h-1 bg-zinc-500 rounded-full animate-bounce" /><div className="w-1 h-1 bg-zinc-500 rounded-full animate-bounce [animation-delay:0.2s]" /><div className="w-1 h-1 bg-zinc-500 rounded-full animate-bounce [animation-delay:0.4s]" /></div></div></div>}
      </div>

      <div className="p-4 bg-zinc-950 border-t border-white/[0.05]">
        <div className="flex gap-2 p-1 bg-zinc-900 rounded-lg border border-white/[0.05] focus-within:border-blue-500/50 transition-all">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && send()}
            placeholder="Ask about your medicines..."
            className="flex-1 bg-transparent px-4 py-2 text-sm font-medium text-white placeholder:text-zinc-700 focus:outline-none"
          />
          <Button variant="primary" icon="send" onClick={send} disabled={loading} size="sm" className="h-10 px-4" />
        </div>
      </div>
    </div>
  );
}

// --- Add Medication View ------------------------------------------------------
const FREQUENCY_OPTIONS = [
  { value: "Once daily", label: "Once a Day" },
  { value: "Twice daily", label: "Twice a Day" },
  { value: "Three times daily", label: "3 Times a Day" },
  { value: "Every morning", label: "Every Morning" },
  { value: "Every night", label: "Every Night" },
  { value: "As needed", label: "As Needed" },
];

const UNIT_OPTIONS = ["Tablet(s)", "Capsule(s)", "ml", "mg", "Drop(s)", "Sachet(s)"];

const FOOD_OPTIONS = [
  { value: "before_food", label: "Before Food", icon: "restaurant" },
  { value: "after_food", label: "After Food", icon: "soup_kitchen" },
  { value: "with_food", label: "With Food", icon: "lunch_dining" },
  { value: "any_time", label: "Anytime", icon: "schedule" },
];

export function AddMedicationView({ onSave }) {
  const [form, setForm] = useState({
    name: "",
    dose_amount: "1",
    dose_unit: "Tablet(s)",
    frequency: "Once daily",
    food_timing: "after_food",
    reminder_time: "08:00",
    priority: "medium",
    purpose: "Manual Entry",
    strip_image_url: "",
  });
  const [loading, setLoading] = useState(false);
  const fileRef = useRef(null);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const base64 = await compressImage(file, 200);
        setForm(prev => ({ ...prev, strip_image_url: base64 }));
      } catch (err) {
        console.warn("Failed to process photo");
      }
    }
  };

  const set = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setLoading(true);
    const foodLabel = FOOD_OPTIONS.find(f => f.value === form.food_timing)?.label || "";
    const dosage_instructions = `${form.dose_amount} ${form.dose_unit} — ${form.frequency} — ${foodLabel} — ${form.reminder_time} — Priority: ${form.priority}`;
    try {
      await onSave({ 
        name: form.name, 
        purpose: form.purpose, 
        dosage_instructions,
        strip_image_url: form.strip_image_url || null
      });
    } catch (err) { 
      console.error(err);
      alert("Error saving medicine: " + err.message);
    } finally { 
      setLoading(false); 
    }
  };

  const inputCls = "w-full bg-zinc-950 border border-white/[0.05] rounded-lg px-4 py-3 text-sm font-bold text-white placeholder:text-zinc-700 outline-none focus:border-blue-500 focus:bg-blue-500/5 transition-all";
  const selectCls = "w-full bg-zinc-950 border border-white/[0.05] rounded-lg px-4 py-3 text-sm font-bold text-white outline-none focus:border-blue-500 transition-all appearance-none cursor-pointer";

  return (
    <div className="w-full space-y-8 pb-20">
      {/* Header */}
      <header className="space-y-1">
        <div className="flex items-center gap-3">
          <Icon name="add_task" size={18} className="text-blue-500" />
          <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Add Medicine</h2>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Add a New Medicine</h1>
      </header>

      <Card p="p-8">
        <form onSubmit={handleSubmit} className="space-y-8">

          {/* 1. Medicine Name */}
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
              <Icon name="medication" size={14} className="text-blue-500" /> Medicine Name
            </label>
            <input
              required
              className={inputCls}
              placeholder="e.g. Paracetamol, Metformin, Amlodipine..."
              value={form.name}
              onChange={e => set("name", e.target.value)}
            />
          </div>

          {/* 2. Dose */}
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
              <Icon name="pin" size={14} className="text-blue-500" /> How Many Tablets / Dose
            </label>
            <div className="flex gap-3">
              <input
                type="number"
                min="0.5"
                max="20"
                step="0.5"
                required
                className={`w-28 bg-zinc-950 border border-white/[0.05] rounded-lg px-4 py-3 text-xl font-black text-blue-400 text-center outline-none focus:border-blue-500 transition-all`}
                value={form.dose_amount}
                onChange={e => set("dose_amount", e.target.value)}
              />
              <select className={`${selectCls} flex-1`} value={form.dose_unit} onChange={e => set("dose_unit", e.target.value)}>
                {UNIT_OPTIONS.map(u => <option key={u} value={u} style={{ background: '#09090b' }}>{u}</option>)}
              </select>
            </div>
          </div>

          {/* 3. Frequency */}
          <div className="space-y-3">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
              <Icon name="event_repeat" size={14} className="text-blue-500" /> How Often?
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {FREQUENCY_OPTIONS.map(opt => (
                <button
                  type="button"
                  key={opt.value}
                  onClick={() => set("frequency", opt.value)}
                  className={`py-3 px-4 rounded-lg border text-xs font-bold text-left transition-all ${form.frequency === opt.value ? 'bg-blue-600 border-blue-500 text-white' : 'bg-zinc-900 border-white/5 text-zinc-400 hover:border-zinc-600 hover:text-white'}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Before / After Food */}
          <div className="space-y-3">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
              <Icon name="restaurant" size={14} className="text-blue-500" /> Before or After Food?
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {FOOD_OPTIONS.map(opt => (
                <button
                  type="button"
                  key={opt.value}
                  onClick={() => set("food_timing", opt.value)}
                  className={`py-4 px-3 rounded-lg border text-xs font-bold flex flex-col items-center gap-2 transition-all ${form.food_timing === opt.value ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-400' : 'bg-zinc-900 border-white/5 text-zinc-500 hover:border-zinc-600 hover:text-white'}`}
                >
                  <Icon name={opt.icon} size={20} className={form.food_timing === opt.value ? 'text-emerald-400' : 'text-zinc-600'} />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 5. Priority */}
          <div className="space-y-3">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
              <Icon name="flag" size={14} className="text-blue-500" /> Priority Level
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { value: "high", label: "High", sub: "Take immediately", icon: "priority_high", active: "bg-red-500/15 border-red-500/50 text-red-400", icon_c: "text-red-400" },
                { value: "medium", label: "Medium", sub: "Take on schedule", icon: "flag", active: "bg-amber-500/15 border-amber-500/50 text-amber-400", icon_c: "text-amber-400" },
                { value: "low", label: "Low", sub: "As convenient", icon: "low_priority", active: "bg-zinc-600/30 border-zinc-500/50 text-zinc-300", icon_c: "text-zinc-400" },
              ].map(p => (
                <button
                  type="button"
                  key={p.value}
                  onClick={() => set("priority", p.value)}
                  className={`py-4 px-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-2 transition-all ${
                    form.priority === p.value
                      ? p.active
                      : 'bg-zinc-900 border-white/5 text-zinc-500 hover:border-zinc-600'
                  }`}
                >
                  <Icon name={p.icon} size={20} className={form.priority === p.value ? p.icon_c : 'text-zinc-600'} />
                  <div className="text-center">
                    <p className="text-xs font-bold leading-none">{p.label}</p>
                    <p className="text-[9px] text-zinc-500 mt-1 font-medium tracking-wide">{p.sub}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Tablet Photo */}
          <div className="space-y-3">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
              <Icon name="add_a_photo" size={14} className="text-blue-500" /> Tablet Photo (Optional)
            </label>
            <div className="flex items-center gap-4">
              <div 
                onClick={() => fileRef.current?.click()}
                className="w-16 h-16 rounded-xl border border-dashed border-white/20 bg-zinc-900 flex items-center justify-center hover:border-blue-500/50 hover:bg-zinc-800 transition-all cursor-pointer overflow-hidden"
              >
                {form.strip_image_url ? (
                  <img src={form.strip_image_url} alt="Tablet" className="w-full h-full object-cover" />
                ) : (
                  <Icon name="camera_alt" size={20} className="text-zinc-600" />
                )}
              </div>
              <div>
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Help elders avoid confusion</p>
                <button type="button" onClick={() => fileRef.current?.click()} className="text-[11px] font-bold text-blue-400 uppercase tracking-widest mt-1 hover:text-blue-300">
                  {form.strip_image_url ? "Change Photo" : "Upload Photo"}
                </button>
                <input type="file" accept="image/*" ref={fileRef} onChange={handlePhotoUpload} className="hidden" />
              </div>
            </div>
          </div>

          {/* 6. Reminder Time */}
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
              <Icon name="schedule" size={14} className="text-blue-500" /> Reminder Time
            </label>
            <input
              type="time"
              required
              className={`${inputCls} font-mono text-lg`}
              value={form.reminder_time}
              onChange={e => set("reminder_time", e.target.value)}
            />
            <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-wider px-1">We'll remind you to take your medicine at this time</p>
          </div>

          {/* Live Summary */}
          <div className="p-5 bg-zinc-900/60 rounded-xl border border-white/[0.05] space-y-2">
            <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest mb-2">Summary Preview</p>
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-white">
                {form.name || <span className="text-zinc-600">Enter a medicine name</span>}
                {" — "}
                <span className="text-blue-400">{form.dose_amount} {form.dose_unit}</span>
              </p>
              {/* Priority badge */}
              <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest border ${
                form.priority === 'high' ? 'bg-red-500/10 border-red-500/30 text-red-400' :
                form.priority === 'medium' ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' :
                'bg-zinc-700 border-zinc-600 text-zinc-400'
              }`}>
                {form.priority} priority
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 font-medium">
              {FREQUENCY_OPTIONS.find(f => f.value === form.frequency)?.label}
              {" · "}
              {FOOD_OPTIONS.find(f => f.value === form.food_timing)?.label}
              {" · at "}
              {form.reminder_time}
            </p>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-white/[0.05] flex gap-3 justify-end">
            <Button variant="ghost" type="button" onClick={() => window.history.back()}>Cancel</Button>
            <Button variant="primary" type="submit" loading={loading} icon="check_circle" className="px-8">Save Medicine</Button>
          </div>
        </form>
      </Card>

      <div className="p-5 rounded-lg border border-amber-500/10 bg-amber-500/5 flex items-center gap-5">
        <Icon name="info" size={20} className="text-amber-500 shrink-0" />
        <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest leading-relaxed">Always check with your doctor before changing your medicine schedule.</p>
      </div>
    </div>
  );
}
