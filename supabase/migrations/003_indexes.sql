CREATE INDEX idx_reminders_patient_time ON reminders(patient_id, scheduled_time, is_active);
CREATE INDEX idx_reminder_logs_reminder ON reminder_logs(reminder_id, triggered_at);
CREATE INDEX idx_medications_patient ON medications(patient_id, is_active);
