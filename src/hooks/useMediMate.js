"use client";
import { useState, useEffect, useCallback } from "react";
import { createClient } from "../lib/supabase/client";

export function useMediMate() {
  const [profile, setProfile] = useState(null);
  const [meds, setMeds] = useState([]);
  const [logs, setLogs] = useState([]);
  const [moodLogs, setMoodLogs] = useState([]);
  const [linkedElders, setLinkedElders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [hasFetched, setHasFetched] = useState(false);

  // 1. Startup Fail-safe: Force release loading state after 3s
  useEffect(() => {
    const t = setTimeout(() => {
      if (loading) {
        console.warn("⚠️ Handshake timeout: Forcing clinical session release.");
        setLoading(false);
      }
    }, 3000);
    return () => clearTimeout(t);
  }, [loading]);

  const fetchData = useCallback(async () => {
    if (hasFetched && loading) return; // Prevent double trigger
    console.log("🧬 Initializing Clinical Handshake...");
    setLoading(true);
    setError(null);

    // Helper for timeout fetch
    const fetchWithTimeout = async (url, options = {}, timeout = 15000) => {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), timeout);
      try {
        const response = await fetch(url, { ...options, signal: controller.signal });
        clearTimeout(id);
        return response;
      } catch (e) {
        clearTimeout(id);
        throw e;
      }
    };

    try {
      // 1. Fetch Profile
      const profRes = await fetchWithTimeout("/api/family/link");
      
      if (!profRes.ok) {
        const errorData = await profRes.json().catch(() => ({}));
        if (profRes.status === 401) {
          throw new Error("UNAUTHORIZED");
        }
        throw new Error(errorData.error || "Profile synchronization failed.");
      }

      const profData = await profRes.json();
      setProfile(profData);

      let targetPatientId = profData?.id;

      // 2. Fetch Linked Elders if Caregiver
      if (profData?.role === "caregiver") {
        const eldersRes = await fetchWithTimeout("/api/family/elders");
        if (eldersRes.ok) {
          const elders = await eldersRes.json();
          setLinkedElders(elders);
          if (elders.length > 0) {
            targetPatientId = elders[0].id;
          } else {
            setMeds([]);
            setLogs([]);
            return;
          }
        }
      }

      // 3. Fetch Data for the active context
      if (targetPatientId) {
        const [mRes, lRes, moRes] = await Promise.allSettled([
          fetchWithTimeout(`/api/meds?patient_id=${targetPatientId}`),
          fetchWithTimeout(`/api/meds/log?patient_id=${targetPatientId}`),
          fetchWithTimeout(`/api/mood?patient_id=${targetPatientId}`),
        ]);

        // Helper to parse dosage_instructions into structured fields
        const parseMedication = (med) => {
          const match = med.dosage_instructions?.match(/Priority:\s*(high|medium|low)/i);
          const extractedPriority = match ? match[1].toLowerCase() : 'medium';
          
          let structured = {};
          if (med.dosage_instructions && med.dosage_instructions.includes(" — ")) {
            const parts = med.dosage_instructions.split(" — ");
            if (parts.length >= 4) {
              const [dosage, freq, food, time] = parts;
              const [amount, ...unitArr] = dosage.split(" ");
              let foodTiming = "any_time";
              if (food === "Before Food") foodTiming = "before_food";
              else if (food === "After Food") foodTiming = "after_food";
              else if (food === "With Food") foodTiming = "with_food";

              structured = {
                dose_amount: amount,
                dose_unit: unitArr.join(" "),
                frequency: freq,
                food_timing: foodTiming,
                reminder_time: time,
                is_structured: true
              };
            }
          }
          return { ...med, priority: extractedPriority, ...structured };
        };

        if (mRes.status === 'fulfilled' && mRes.value.ok) {
          const rawMeds = await mRes.value.json();
          setMeds(rawMeds.map(parseMedication));
        }
        if (lRes.status === 'fulfilled' && lRes.value.ok) setLogs(await lRes.value.json());
        if (moRes.status === 'fulfilled' && moRes.value.ok) setMoodLogs(await moRes.value.json());
      }
    } catch (err) {
      console.error("Handshake Logic Error:", err);
      setError(err.name === 'AbortError' ? "Network timeout" : err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ─── Realtime Subscriptions ────────────────────────────────────────────────
  useEffect(() => {
    const supabase = createClient();
    const targetPatientId = getActivePatientId();
    
    if (!targetPatientId || !profile) return;

    // Create a single channel for all relevant patient data
    const channel = supabase
      .channel(`telemetry_${targetPatientId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'medication_logs',
          filter: `patient_id=eq.${targetPatientId}`
        },
        () => fetchData()
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'medications',
          filter: `patient_id=eq.${targetPatientId}`
        },
        () => fetchData()
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'mood_logs',
          filter: `patient_id=eq.${targetPatientId}`
        },
        () => fetchData()
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'patients',
          filter: `id=eq.${targetPatientId}`
        },
        () => fetchData()
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'sos_logs',
          filter: `patient_id=eq.${targetPatientId}`
        },
        (payload) => {
          fetchData();
          // Optional: Trigger a browser notification or a special state alert
          console.log("🚨 SOS Signal Received!", payload);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile, linkedElders, fetchData]);

  // Helper for mutations
  const getActivePatientId = () => {
    if (profile?.role === 'caregiver' && linkedElders.length > 0) return linkedElders[0].id;
    return profile?.id;
  };

  // Re-define internal parser to be used by addMedication dynamically
  const parseMedication = (med) => {
    const match = med.dosage_instructions?.match(/Priority:\s*(high|medium|low)/i);
    const extractedPriority = match ? match[1].toLowerCase() : 'medium';
    let structured = {};
    if (med.dosage_instructions && med.dosage_instructions.includes(" — ")) {
      const parts = med.dosage_instructions.split(" — ");
      if (parts.length >= 4) {
        const [dosage, freq, food, time] = parts;
        const [amount, ...unitArr] = dosage.split(" ");
        let foodTiming = "any_time";
        if (food === "Before Food") foodTiming = "before_food";
        else if (food === "After Food") foodTiming = "after_food";
        else if (food === "With Food") foodTiming = "with_food";
        structured = { dose_amount: amount, dose_unit: unitArr.join(" "), frequency: freq, food_timing: foodTiming, reminder_time: time, is_structured: true };
      }
    }
    return { ...med, priority: extractedPriority, ...structured };
  };

  const addMedication = async (medData) => {
    const patientId = getActivePatientId();
    const res = await fetch("/api/meds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...medData, patient_id: patientId })
    });
    if (res.ok) {
      const newMedRaw = await res.json();
      const newMed = parseMedication(newMedRaw);
      setMeds(prev => [newMed, ...prev]);
      return newMed;
    }
    throw new Error("Failed to add medication");
  };

  const deleteMedication = async (id) => {
    const res = await fetch(`/api/meds?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setMeds(prev => prev.filter(m => m.id !== id));
      return true;
    }
    throw new Error("Failed to delete medication");
  };

  const logIntake = async (medicationId, status) => {
    const patientId = getActivePatientId();
    // Optimistic Update
    const tempId = Date.now();
    const optimisticLog = {
      id: tempId,
      medication_id: medicationId,
      status,
      logged_at: new Date().toISOString(),
      medication: meds.find(m => m.id === medicationId)
    };

    setLogs(prev => [optimisticLog, ...prev]);

    try {
      const res = await fetch("/api/meds/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ medication_id: medicationId, status, patient_id: patientId })
      });
      if (!res.ok) throw new Error("Failed to log intake");

      // 2. Refresh real logs
      const updatedLogsRes = await fetch(`/api/meds/log?patient_id=${patientId}`);
      setLogs(await updatedLogsRes.json());

      // 3. Auto-decrement stock for non-snoozed intake
      if (status === 'taken') {
        const med = meds.find(m => m.id === medicationId);
        if (med && med.stock_count > 0) {
          const newStock = Math.max(0, med.stock_count - (med.pills_per_dose || 1));
          await fetch("/api/meds", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: medicationId, stock_count: newStock })
          });
          setMeds(prev => prev.map(m => m.id === medicationId ? { ...m, stock_count: newStock } : m));
        }
      }
    } catch (err) {
      // Revert optimistic update
      setLogs(prev => prev.filter(l => l.id !== tempId));
      throw err;
    }
  };

  const logMood = async (score) => {
    const patientId = getActivePatientId();
    try {
      const res = await fetch("/api/mood", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mood_score: score, patient_id: patientId })
      });
      if (!res.ok) throw new Error("Failed to log mood");
    } catch (err) {
      setError(err.message);
    }
  };

  const triggerSOS = async (coords) => {
    const patientId = getActivePatientId();
    try {
      const res = await fetch("/api/emergency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lat: coords.lat, long: coords.long, patient_id: patientId })
      });
      if (!res.ok) throw new Error("Failed to trigger emergency protocol");
    } catch (err) {
      setError("Emergency signal failed. Please call 911 directly.");
    }
  };

  const linkElder = async (code, suppressGlobalError = false) => {
    setLoading(true);
    try {
      const res = await fetch("/api/family/link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to link account");
      }

      // Optimistic update: Add the elder to the list manually
      if (data.elder) {
        setLinkedElders(prev => [...prev, data.elder]);
      }

      await fetchData(); // Refresh everything in the background
      return { success: true };
    } catch (err) {
      if (!suppressGlobalError) {
        setError(err.message);
      }
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  const updateRole = async (newRole) => {
    setLoading(true);
    try {
      const res = await fetch("/api/family/link", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole })
      });
      if (!res.ok) throw new Error("Failed to update role");
      await fetchData(); // Refresh everything
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const login = async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInAnonymously();
      if (signInError) throw signInError;
      await fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const replenishStock = async (medicationId, unitsToAdd) => {
    const med = meds.find(m => m.id === medicationId);
    if (!med) return;
    const newStock = (med.stock_count || 0) + unitsToAdd;
    try {
      const res = await fetch("/api/meds", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: medicationId, stock_count: newStock })
      });
      if (!res.ok) throw new Error("Failed to replenish stock");
      setMeds(prev => prev.map(m => m.id === medicationId ? { ...m, stock_count: newStock } : m));
    } catch (err) {
      setError(err.message);
    }
  };

  return {
    profile,
    meds,
    logs,
    moodLogs,
    linkedElders,
    loading,
    error,
    refresh: fetchData,
    addMedication,
    deleteMedication,
    logIntake,
    updateRole,
    logMood,
    triggerSOS,
    linkElder,
    replenishStock,
    login
  };
}
