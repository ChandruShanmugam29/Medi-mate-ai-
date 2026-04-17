import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { medication_id, status, patient_id } = await request.json();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // 1. Log the intake
  const { data, error } = await supabase
    .from("medication_logs")
    .insert([{
      medication_id,
      patient_id: patient_id || user.id, // Can be logged by caregiver or elder
      status, // 'taken' | 'missed' | 'snoozed'
      logged_at: new Date().toISOString()
    }])
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // 2. Alert logic (Placeholder for Push Notifications)
  // If status is 'missed', we could trigger a server-side push to the caregiver
  if (status === 'missed') {
    // Logic to fetch caregiver's push subscription and send notification
    // This would use the existing web-push integration
  }

  return NextResponse.json(data);
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const patientId = searchParams.get("patient_id");

  if (!patientId) return NextResponse.json({ error: "Patient ID required" }, { status: 400 });

  const { data, error } = await supabase
    .from("medication_logs")
    .select(`
      *,
      medication:medications!medication_logs_medication_id_fkey(name)
    `)
    .eq("patient_id", patientId)
    .order("logged_at", { ascending: false })
    .limit(100);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data);
}
