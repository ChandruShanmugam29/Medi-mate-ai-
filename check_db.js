import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Missing Supabase credentials in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkDatabase() {
  console.log("Checking Supabase connection...");
  
  // Try to query medications table
  let { data: meds, error: medsError } = await supabase
    .from('medications')
    .select('*')
    .limit(1);
    
  if (medsError) {
    if (medsError.code === '42P01') {
       console.log("Table 'medications' does NOT exist.");
    } else {
       console.log("Error checking medications:", medsError.message);
    }
  } else {
    console.log("Table 'medications' exists!");
  }
  
  // Try to query patients table
  let { data: pts, error: ptsError } = await supabase
    .from('patients')
    .select('*')
    .limit(1);
    
  if (ptsError) {
    if (ptsError.code === '42P01') {
       console.log("Table 'patients' does NOT exist.");
    } else {
       console.log("Error checking patients:", ptsError.message);
    }
  } else {
    console.log("Table 'patients' exists!");
  }

  // Try to query medication_logs table
  let { data: logs, error: logsError } = await supabase
    .from('medication_logs')
    .select('*')
    .limit(1);
    
  if (logsError) {
    if (logsError.code === '42P01') {
       console.log("Table 'medication_logs' does NOT exist.");
    } else {
       console.log("Error checking medication_logs:", logsError.message);
    }
  } else {
    console.log("Table 'medication_logs' exists!");
  }
}

checkDatabase();
