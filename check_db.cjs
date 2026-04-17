const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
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
  
  // Try to query push_subscriptions table
  let { data: subs, error: subsError } = await supabase
    .from('push_subscriptions')
    .select('*')
    .limit(1);
    
  if (subsError) {
    if (subsError.code === '42P01') {
       console.log("Table 'push_subscriptions' does NOT exist.");
    } else {
       console.log("Error checking push_subscriptions:", subsError.message);
    }
  } else {
    console.log("Table 'push_subscriptions' exists!");
  }
}

checkDatabase();
