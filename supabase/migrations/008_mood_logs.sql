-- 008: Add mood tracking support
-- Fixes: medication_logs CHECK constraint doesn't allow mood statuses
-- Solution: Create a dedicated mood_logs table

CREATE TABLE IF NOT EXISTS mood_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
    score INTEGER NOT NULL CHECK (score IN (1, 2, 3)),
    label TEXT,
    logged_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mood_logs_patient_date ON mood_logs(patient_id, logged_at);

ALTER TABLE mood_logs ENABLE ROW LEVEL SECURITY;

-- Patient can insert their own mood
CREATE POLICY "Patients can insert own mood" ON mood_logs
    FOR INSERT WITH CHECK (auth.uid() = patient_id);

-- Patients can view their own mood
CREATE POLICY "Patients can view own mood" ON mood_logs
    FOR SELECT USING (auth.uid() = patient_id);

-- Caregivers can view their linked elder's mood logs
CREATE POLICY "Caregivers can view linked elder mood" ON mood_logs
    FOR SELECT USING (
        auth.uid() IN (SELECT linked_caregiver_id FROM patients WHERE id = mood_logs.patient_id)
    );

-- Enable realtime for mood_logs
ALTER PUBLICATION supabase_realtime ADD TABLE mood_logs;
