-- Add role and family linking columns to patients
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        CREATE TYPE user_role AS ENUM ('elder', 'caregiver');
    END IF;
END $$;

ALTER TABLE patients 
ADD COLUMN IF NOT EXISTS role user_role DEFAULT 'elder',
ADD COLUMN IF NOT EXISTS family_code TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS linked_caregiver_id UUID REFERENCES patients(id);

-- Create medication logs for tracking adherence
CREATE TABLE IF NOT EXISTS medication_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    medication_id UUID REFERENCES medications(id) ON DELETE CASCADE,
    patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
    status TEXT CHECK (status IN ('taken', 'missed', 'snoozed')),
    logged_at TIMESTAMPTZ DEFAULT now(),
    caregiver_notified BOOLEAN DEFAULT false
);

-- Index for faster adherence lookups
CREATE INDEX IF NOT EXISTS idx_medication_logs_patient_date ON medication_logs(patient_id, logged_at);

-- Update RLS to allow caregivers to see their linked elders
ALTER TABLE medication_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Caregivers can view linked elder logs" ON medication_logs
FOR SELECT USING (
    auth.uid() = patient_id OR 
    auth.uid() IN (SELECT linked_caregiver_id FROM patients WHERE id = medication_logs.patient_id)
);

CREATE POLICY "Caregivers can manage linked elder meds" ON medications
FOR ALL USING (
    auth.uid() = patient_id OR 
    auth.uid() IN (SELECT linked_caregiver_id FROM patients WHERE id = medications.patient_id)
);

-- Policy to allow caregivers to view the elder's row in patients table
CREATE POLICY "Caregivers can view linked elder profiles" ON patients
FOR SELECT USING (
    auth.uid() = id OR 
    auth.uid() = linked_caregiver_id
);
