"use client";
import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

// Modular Hooks
import { useMediMate } from "../hooks/useMediMate";

// Professional Layouts & UI
import AppLayout from "./layout/AppLayout";
import { Card, Button, Icon, Badge } from "./ui/Enterprise";

// Domain-Specific Views
import ElderDashboard from "./elder/ElderDashboard";
import CaregiverDashboard from "./caregiver/CaregiverDashboard";
import { HistoryView, ScannerView, ChatView, AddMedicationView } from "./shared/EnterpriseViews";
import { InventoryView } from "./shared/InventoryView";

// ─── Constants ───────────────────────────────────────────────────────────────
const ELDER_NAV = [
  { id: "home", label: "Home", icon: "dashboard" },
  { id: "scan", label: "Scan Medicine", icon: "document_scanner" },
  { id: "chat", label: "Ask Dr. AI", icon: "smart_toy" },
  { id: "history", label: "Past Records", icon: "history" },
  { id: "settings", label: "Settings", icon: "settings" },
];

const CAREGIVER_NAV = [
  { id: "home", label: "Dashboard", icon: "speed" },
  { id: "inventory", label: "Medicine Stock", icon: "inventory_2" },
  { id: "add", label: "Add Medicine", icon: "add_task" },
  { id: "logs", label: "Activity History", icon: "description" },
  { id: "settings", label: "Settings", icon: "settings_suggest" },
];

// ─── Main Application Shell ──────────────────────────────────────────────────
export default function MediMateApp() {
  const {
    profile, loading, error, meds, logs, moodLogs, linkedElders,
    addMedication, deleteMedication, logIntake, refresh, updateRole, linkElder, replenishStock, login
  } = useMediMate();

  const [view, setView] = useState("home");
  const [tempRole, setTempRole] = useState(null);

  if (loading) return <LoadingScreen />;
  if (error === "UNAUTHORIZED") return <AuthScreen onLogin={login} />;
  if (error) return <ErrorScreen error={error} onRetry={refresh} />;

  // Initial Role Selection for New Sessions
  if (!profile?.role && !tempRole) {
    return (
      <RoleSelection
        onSelect={(role) => {
          setTempRole(role);
          updateRole(role);
        }}
      />
    );
  }

  const activeRole = profile?.role || tempRole;
  const navItems = activeRole === "elder" ? ELDER_NAV : CAREGIVER_NAV;

  return (
    <ErrorBoundary>
      <div className="relative min-h-screen bg-zinc-950 font-sans">
        <AppLayout
          view={view}
          setView={setView}
          navItems={navItems}
          user={profile}
          activeRole={activeRole}
          onRoleSwitch={updateRole}
        >
          <AnimatePresence mode="wait">
            {activeRole === "elder" ? (
              <ElderContent
                key="elder-content"
                view={view}
                setView={setView}
                profile={profile}
                meds={meds}
                logs={logs}
                onLogIntake={logIntake}
                onSaveScan={addMedication}
                onUpdateRole={updateRole}
                onDeleteMedication={deleteMedication}
              />
            ) : (
              <CaregiverContent
                key="caregiver-content"
                view={view}
                setView={setView}
                profile={profile}
                linkedElders={linkedElders}
                meds={meds}
                logs={logs}
                moodLogs={moodLogs}
                onAddMedication={() => setView("add")}
                addMedication={addMedication}
                onReplenish={replenishStock}
                onUpdateRole={updateRole}
                onLink={linkElder}
              />
            )}
          </AnimatePresence>
        </AppLayout>
      </div>
    </ErrorBoundary>
  );
}

// ─── Sub-Layout Orchestrators ───────────────────────────────────────────────

function ElderContent({ view, setView, profile, meds, logs, onLogIntake, onSaveScan, onUpdateRole, onDeleteMedication }) {
  const componentProps = { profile, meds, logs, onLogIntake, setView, onLogMood: () => { }, onDeleteMedication };

  switch (view) {
    case "home": return <ElderDashboard {...componentProps} />;
    case "scan": return <ScannerView onSave={async (d) => { await onSaveScan(d); setView("home"); }} />;
    case "chat": return <ChatView meds={meds} />;
    case "history": return <HistoryView logs={logs} />;
    case "settings": return <SettingsView user={profile} onUpdateRole={onUpdateRole} />;
    default: return <ElderDashboard {...componentProps} />;
  }
}

function CaregiverContent({ view, setView, profile, linkedElders, meds, logs, moodLogs, onAddMedication, addMedication, onReplenish, onUpdateRole, onLink }) {
  switch (view) {
    case "home": return <CaregiverDashboard profile={profile} linkedElders={linkedElders} meds={meds} logs={logs} moodLogs={moodLogs} onAddMedication={onAddMedication} onReplenish={onReplenish} onLink={onLink} />;
    case "inventory": return <InventoryPage meds={meds} onReplenish={onReplenish} />;
    case "add": return <AddMedicationView onSave={async (d) => { await addMedication(d); setView("home"); }} />;
    case "logs": return <HistoryView logs={logs} />;
    case "settings": return <SettingsView user={profile} onUpdateRole={onUpdateRole} />;
    default: return <CaregiverDashboard profile={profile} linkedElders={linkedElders} meds={meds} logs={logs} onAddMedication={onAddMedication} onReplenish={onReplenish} onLink={onLink} />;
  }
}

function InventoryPage({ meds, onReplenish }) {
  return (
    <div className="w-full space-y-8">
      <header className="flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-14 h-14 rounded-xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-500">
            <span className="material-symbols-outlined text-[28px]">inventory_2</span>
          </div>
          <div>
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em] leading-none mb-1">Clinical Stock Suite</p>
            <h1 className="text-3xl font-bold tracking-tight text-white leading-none">Tablet Inventory</h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/5 border border-emerald-500/20 rounded-lg">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Protocol Auto-Sync: Active</span>
          </div>
        </div>
      </header>
      <InventoryView meds={meds} onReplenish={onReplenish} />
    </div>
  );
}

// ─── Utility Components ──────────────────────────────────────────────────────

function LoadingScreen() {
  const Shimmer = ({ className }) => (
    <div className={`rounded-lg bg-zinc-800/50 animate-pulse ${className}`} />
  );
  return (
    <div className="min-h-screen bg-zinc-950 flex">
      {/* Sidebar skeleton */}
      <div className="w-72 border-r border-white/5 p-6 space-y-4 shrink-0">
        <div className="flex items-center gap-3 mb-8">
          <Shimmer className="w-9 h-9 rounded-xl" />
          <div className="space-y-1.5 flex-1">
            <Shimmer className="h-3 w-24" />
            <Shimmer className="h-2 w-16" />
          </div>
        </div>
        <Shimmer className="h-8 w-full rounded-lg" />
        <div className="space-y-1.5 mt-4">
          {[...Array(5)].map((_, i) => <Shimmer key={i} className="h-9 w-full rounded-lg" />)}
        </div>
      </div>

      {/* Main skeleton */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="h-16 border-b border-white/[0.04] px-8 flex items-center justify-between">
          <Shimmer className="h-3 w-20" />
          <Shimmer className="h-8 w-40 rounded-xl" />
        </div>
        {/* Content */}
        <div className="flex-1 p-8 space-y-6">
          {/* KPI strip */}
          <div className="grid grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <Shimmer key={i} className="h-24 rounded-xl" />)}
          </div>
          {/* Header row */}
          <div className="flex items-center justify-between">
            <Shimmer className="h-8 w-48" />
            <Shimmer className="h-8 w-32 rounded-lg" />
          </div>
          {/* Medicine cards */}
          <div className="grid grid-cols-1 gap-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-center gap-4 p-4 bg-zinc-900/60 rounded-xl border border-white/[0.04]">
                <Shimmer className="w-10 h-10 rounded-lg shrink-0" />
                <div className="flex-1 space-y-2">
                  <Shimmer className="h-3 w-32" />
                  <Shimmer className="h-2 w-20" />
                </div>
                <Shimmer className="h-7 w-16 rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function AuthScreen({ onLogin }) {
  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-8">
      <Card className="max-w-md w-full text-center border-white/[0.05] bg-white/[0.02] p-12">
        <div className="w-20 h-20 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-8 shadow-xl">
          <Icon name="clinical_notes" size={40} className="text-white" />
        </div>
        
        <Badge variant="info" className="mb-6">Welcome</Badge>
        
        <h1 className="text-3xl font-bold text-white mb-4 tracking-tight">MediMate <span className="text-blue-500">AI</span></h1>
        
        <p className="text-xs text-zinc-500 font-medium mb-12 leading-relaxed">
          Your personal medicine management assistant. Sign in to track medications, set reminders, and get AI health guidance.
        </p>

        <Button variant="primary" onClick={onLogin} icon="login" className="w-full h-14">
          Sign In
        </Button>
        <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-[0.2em] mt-8">
          Secure & Private
        </p>
      </Card>
    </div>
  );
}

function ErrorScreen({ error, onRetry }) {
  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-8">
      <Card className="max-w-md w-full text-center border-red-500/20 bg-red-500/5 p-10">
        <div className="w-14 h-14 bg-red-500/10 rounded-xl flex items-center justify-center mx-auto mb-6 border border-red-500/20">
          <Icon name="error_outline" size={32} className="text-red-500" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2 tracking-tight">Something Went Wrong</h2>
        <p className="text-[10px] text-zinc-500 font-bold mb-8 uppercase tracking-widest">{error}</p>
        <Button variant="danger" onClick={onRetry} icon="refresh" className="w-full h-12">Try Again</Button>
      </Card>
    </div>
  );
}

function RoleSelection({ onSelect }) {
  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-8">
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card hover p="p-10" className="flex flex-col items-center text-center group" onClick={() => onSelect('elder')}>
          <div className="w-16 h-16 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-6 group-hover:bg-emerald-500 transition-all">
            <Icon name="patient_list" size={32} className="text-emerald-500 group-hover:text-white" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-3 tracking-tight">I'm a Patient</h2>
          <p className="text-[11px] text-zinc-500 font-medium uppercase tracking-widest leading-relaxed mb-10">View your medicines, log doses, and get AI health help.</p>
          <Button variant="success" className="w-full" size="md">Continue as Patient</Button>
        </Card>

        <Card hover p="p-10" className="flex flex-col items-center text-center group" onClick={() => onSelect('caregiver')}>
          <div className="w-16 h-16 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mb-6 group-hover:bg-blue-500 transition-all">
            <Icon name="monitoring" size={32} className="text-blue-500 group-hover:text-white" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-3 tracking-tight">I'm a Caregiver</h2>
          <p className="text-[11px] text-zinc-500 font-medium uppercase tracking-widest leading-relaxed mb-10">Monitor your patient's medicines, stock levels, and activity.</p>
          <Button variant="primary" className="w-full" size="md">Continue as Caregiver</Button>
        </Card>
      </div>
    </div>
  );
}

function SettingsView({ user, onUpdateRole }) {
  const targetRole = user?.role === 'elder' ? 'caregiver' : 'elder';
  const roleLabel = targetRole === 'elder' ? 'Patient View' : 'Caregiver View';

  return (
    <div className="w-full space-y-6 pb-20">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card p="p-6">
          <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-6">Your Account</p>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-lg bg-zinc-900 border border-white/[0.05] flex items-center justify-center text-blue-500">
              <Icon name="fingerprint" size={28} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight">{user?.full_name || 'User'}</h3>
              <Badge variant={user?.role === 'elder' ? 'success' : 'info'} className="mt-1">{user?.role?.toUpperCase()} MODE</Badge>
            </div>
          </div>
        </Card>

        {user?.role === 'elder' && (
          <Card p="p-6" className="border-blue-500/10">
            <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest mb-4">Your Link Code</p>
            <div className="flex items-center justify-between p-4 bg-zinc-900 rounded-lg border border-white/[0.05]">
              <div>
                <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest">Share with your Caregiver</p>
                <span className="font-mono text-xl font-bold text-blue-500">{user?.family_code || '--- ---'}</span>
              </div>
              <Icon name="hub" size={20} className="text-blue-500/20" />
            </div>
          </Card>
        )}
      </div>

      <Card p="p-6">
        <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-6">Account Actions</p>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" icon="cached" size="sm" onClick={() => onUpdateRole(targetRole)}>
            Switch to {roleLabel}
          </Button>
          <Button variant="danger" icon="power_settings_new" size="sm" onClick={() => window.location.reload()}>
            Sign Out
          </Button>
        </div>
      </Card>
    </div>
  );
}

class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null };
  static getDerivedStateFromError(error) { return { hasError: true, error }; }
  render() {
    if (this.state.hasError) return <ErrorScreen error={this.state.error} onRetry={() => window.location.reload()} />;
    return this.props.children;
  }
}
