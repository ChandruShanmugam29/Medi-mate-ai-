import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { role } = await request.json();

  if (!role || !['elder', 'caregiver'].includes(role)) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Use upsert to create or update the profile
  const { error } = await supabase
    .from("patients")
    .upsert({ 
      id: user.id, 
      role,
      full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || "User"
    }, { onConflict: 'id' });

  if (error) {
    if (error.code === '42P01') {
      return NextResponse.json({ 
        error: "Table 'patients' missing. Please run the SQL migration in your Supabase dashboard.",
        sql_hint: "Check 001_initial_schema.sql and 005_caregiver_migration.sql"
      }, { status: 500 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, role });
}
