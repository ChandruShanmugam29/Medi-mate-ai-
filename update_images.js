require("dotenv").config({ path: ".env.local" });
const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const images = [
    "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=200&h=200&fit=crop",
    "https://images.unsplash.com/photo-1550572017-edb73ab9487b?w=200&h=200&fit=crop",
    "https://images.unsplash.com/photo-1585830812416-a6c8672c7b1e?w=200&h=200&fit=crop",
    "https://images.unsplash.com/photo-1616886475752-6c2ab279fc40?w=200&h=200&fit=crop"
  ];

  console.log("Fetching medications...");
  const { data: meds } = await supabase.from("medications").select("id, name");

  if (!meds) {
    console.log("No meds found.");
    return;
  }

  for (let i = 0; i < meds.length; i++) {
    const med = meds[i];
    const image = images[i % images.length];
    
    await supabase.from("medications").update({ strip_image_url: image }).eq("id", med.id).is("strip_image_url", null);
    console.log(`Updated ${med.name}`);
  }
  console.log("Done updating images!");
}

run();
