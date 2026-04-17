import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

const MOOD_LABELS: Record<number, string> = {
  3: "Feeling Great 😊",
  2: "Feeling Okay 😐",
  1: "Feeling Unwell 😟 — Needs Attention",
};

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const score: number = body.score ?? 2;
  const label = MOOD_LABELS[score] || "Unknown";

  // Insert into dedicated mood_logs table (no CHECK constraint issues)
  const { error } = await supabase
    .from("mood_logs")
    .insert([{ patient_id: user.id, score, label, logged_at: new Date().toISOString() }]);

  if (error) {
    console.error("Mood insert error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Push notification to caregiver
  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .single();

    const patientName = profile?.full_name || "Your patient";
    const urgency = score === 1 ? "🚨 URGENT: " : "";

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    await fetch(`${appUrl}/api/webhooks/push`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `${urgency}Patient Health Update`,
        body: `${patientName} is ${label}`,
        tag: "mood-update",
      }),
    });
  } catch (e) {
    console.warn("Push notification failed:", e);
  }

  return NextResponse.json({ success: true, score, label });
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const patientId = searchParams.get("patient_id");

  if (!patientId) return NextResponse.json({ error: "patient_id required" }, { status: 400 });

  const { data, error } = await supabase
    .from("mood_logs")
    .select("*")
    .eq("patient_id", patientId)
    .order("logged_at", { ascending: false })
    .limit(20);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data ?? []);
}
