-- Enable RLS
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE medications ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminder_logs ENABLE ROW LEVEL SECURITY;

-- Patients: own data only
CREATE POLICY "patients_own" ON patients FOR ALL USING (id = auth.uid());

-- Medications: own data only
CREATE POLICY "medications_own" ON medications FOR ALL USING (patient_id = auth.uid());

-- Reminders: own data only
CREATE POLICY "reminders_own" ON reminders FOR ALL USING (patient_id = auth.uid());

-- Reminder logs: own data only
CREATE POLICY "logs_own" ON reminder_logs FOR ALL USING (patient_id = auth.uid());
