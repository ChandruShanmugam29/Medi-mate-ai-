import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async () => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );
  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}:00`;
  const currentDay = now.getDay() || 7;

  const { data: dueReminders, error } = await supabase
    .from("reminders")
    .select("*, medications(name, ai_explanation_tamil, ai_explanation_english), patients(phone, preferred_language, push_subscription)")
    .eq("is_active", true)
    .contains("days_of_week", [currentDay]);

  if (error) return new Response(JSON.stringify({ error }), { status: 500 });

  let triggered = 0;
  for (const reminder of dueReminders ?? []) {
    await supabase.channel(`reminders:${reminder.patient_id}`).send({
      type: "broadcast",
      event: "due",
      payload: {
        reminder_id: reminder.id,
        med_name: reminder.medications?.name,
        explanation: reminder.patients?.preferred_language === "tamil"
          ? reminder.medications?.ai_explanation_tamil
          : reminder.medications?.ai_explanation_english,
      },
    });
    await supabase.from("reminder_logs").insert({
      reminder_id: reminder.id,
      patient_id: reminder.patient_id,
      status: "sent",
      channel: "push",
    });
    await supabase.from("reminders").update({ last_triggered_at: new Date().toISOString() }).eq("id", reminder.id);
    triggered++;
  }
  return new Response(JSON.stringify({ triggered }), { headers: { "Content-Type": "application/json" } });
});
