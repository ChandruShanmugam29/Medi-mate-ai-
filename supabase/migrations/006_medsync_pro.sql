-- Migration 006: Med-Sync Pro
-- Adds fields for SOS, Inventory, and Mood Tracking

-- 1. Patients Update
ALTER TABLE patients 
ADD COLUMN IF NOT EXISTS emergency_phone TEXT,
ADD COLUMN IF NOT EXISTS last_mood_check TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS current_gps_lat DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS current_gps_long DOUBLE PRECISION;

-- 2. Medications Update
ALTER TABLE medications
ADD COLUMN IF NOT EXISTS stock_count INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS min_threshold INT DEFAULT 5,
ADD COLUMN IF NOT EXISTS pills_per_dose INT DEFAULT 1;

-- 3. Mood Tracking Table
CREATE TABLE IF NOT EXISTS mood_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
    mood_score INT CHECK (mood_score BETWEEN 1 AND 3), -- 1: Sad, 2: Neutral, 3: Happy
    note TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. SOS Logs (to track emergency events)
CREATE TABLE IF NOT EXISTS sos_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
    location_lat DOUBLE PRECISION,
    location_long DOUBLE PRECISION,
    status TEXT DEFAULT 'active', -- active, resolved
    created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS for new tables
ALTER TABLE mood_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE sos_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mood_logs_own" ON mood_logs FOR ALL USING (patient_id = auth.uid());
CREATE POLICY "sos_logs_own" ON sos_logs FOR ALL USING (patient_id = auth.uid());

-- Caregivers can view elder mood/sos
CREATE POLICY "caregiver_view_mood" ON mood_logs FOR SELECT USING (
    auth.uid() IN (SELECT linked_caregiver_id FROM patients WHERE id = mood_logs.patient_id)
);
CREATE POLICY "caregiver_view_sos" ON sos_logs FOR SELECT USING (
    auth.uid() IN (SELECT linked_caregiver_id FROM patients WHERE id = sos_logs.patient_id)
);
