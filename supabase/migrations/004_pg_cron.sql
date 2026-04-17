-- Schedule reminder trigger every minute
SELECT cron.schedule(
  'trigger-reminders',
  '* * * * *',
  $$
    SELECT net.http_post(
      url := current_setting('app.supabase_url') || '/functions/v1/trigger-reminders',
      headers := json_build_object('Authorization', 'Bearer ' || current_setting('app.service_role_key'))::jsonb,
      body := '{}'::jsonb
    );
  $$
);
