import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

/**
 * Account Linking Logic:
 * A Caregiver submits a family_token (code) to link an Elder's profile.
 * This pairs the Elder's profile with the Caregiver for real-time monitoring.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { code } = await request.json();

  if (!code) {
    return NextResponse.json({ error: "Code is required" }, { status: 400 });
  }

  // 1. Find the Elder with this code
  const { data: elder, error: findError } = await supabase
    .from("patients")
    .select("id, full_name, role")
    .eq("family_code", code)
    .single();

  if (findError || !elder) {
    return NextResponse.json({ error: "Invalid or expired family code" }, { status: 404 });
  }

  // 2. Get current user (Caregiver)
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 3. Link the accounts
  const { error: linkError } = await supabase
    .from("patients")
    .update({ linked_caregiver_id: user.id })
    .eq("id", elder.id);

  if (linkError) {
    return NextResponse.json({ error: "Failed to link accounts" }, { status: 500 });
  }

  return NextResponse.json({
    success: true,
    message: `Successfully linked to ${elder.full_name}'s profile`,
    elder: elder
  });
}

/**
 * GET current account status and family token
 */
export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    console.error("Auth session missing or invalid:", authError?.message);
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let { data: profile, error } = await supabase
    .from("patients")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error || !profile) {
    console.log(`Profile missing for user ${user.id}, creating clinical default...`);
    // Auto-create profile if missing
    const { data: newProfile, error: createError } = await supabase
      .from("patients")
      .insert([
        { 
          id: user.id, 
          full_name: user.email?.split('@')[0] || (user.is_anonymous ? "Guest Clinical User" : "New User"),
          role: 'elder' 
        }
      ])
      .select()
      .single();

    if (createError) {
      console.error("Clinical profile creation failed:", createError);
      return NextResponse.json({ error: "System was unable to initialize your clinical profile. Please contact support." }, { status: 404 });
    }
    profile = newProfile;
  }

  // If Elder doesn't have a code, generate one
  if (profile.role === 'elder' && !profile.family_code) {
    const newCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    await supabase.from("patients").update({ family_code: newCode }).eq("id", user.id);
    profile.family_code = newCode;
  }

  return NextResponse.json(profile);
}

/**
 * PUT update account role
 */
export async function PUT(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { role } = await req.json();
  if (!role || !['elder', 'caregiver'].includes(role)) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }

  const { error } = await supabase
    .from("patients")
    .update({ role })
    .eq("id", user.id);

  if (error) {
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
