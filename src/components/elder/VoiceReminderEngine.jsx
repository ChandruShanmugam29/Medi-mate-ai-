"use client";
import React, { useEffect } from "react";
import { speak } from "../../lib/voice/speech";

export function VoiceReminderEngine({ meds, isEnabled }) {
  useEffect(() => {
    if (!meds || meds.length === 0) return;

    const checkTimeAndSpeak = () => {
      if (!isEnabled) return;
      const now = new Date();
      // Current time in HH:MM format
      const currentHHMM = now.toTimeString().substring(0, 5);
      const todayDate = now.toLocaleDateString();

      // Find any due medicines matching EXACTLY the current minute
      meds.forEach(med => {
        if (med.reminder_time === currentHHMM) {
          const spokenKey = `has_spoken_${med.id}_${todayDate}`;
          const alreadySpoken = localStorage.getItem(spokenKey);

          if (!alreadySpoken) {
            localStorage.setItem(spokenKey, "true");
            // Play the alert twice consecutively
            const dosePhrase = med.dose_amount && med.dose_unit ? `${med.dose_amount} ${med.dose_unit} of ` : "";
            const textToSpeak = `Hello. It is time to take ${dosePhrase} ${med.name}. Please take your medicine.`;
            
            speak(textToSpeak, "en-IN", 2).catch(console.error);
          }
        }
      });
    };

    // Check immediately on mount
    checkTimeAndSpeak();

    // Check repeatedly every 15 seconds
    const interval = setInterval(checkTimeAndSpeak, 15000);
    return () => clearInterval(interval);
  }, [meds]);

  return null; // This is a headless background engine
}
