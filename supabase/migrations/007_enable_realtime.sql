-- Migration 007: Enable Supabase Realtime for Core Tables
-- This allows the Caregiver dashboard to receive instant updates when a patient takes action.

-- Add tables to the supabase_realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE medication_logs;
ALTER PUBLICATION supabase_realtime ADD TABLE medications;
ALTER PUBLICATION supabase_realtime ADD TABLE mood_logs;
ALTER PUBLICATION supabase_realtime ADD TABLE patients;
ALTER PUBLICATION supabase_realtime ADD TABLE sos_logs;

-- Ensure replica identity is set to FULL for these tables if we want to see old data in updates (usually not needed for basic sync)
-- ALTER TABLE medication_logs REPLICA IDENTITY FULL;
