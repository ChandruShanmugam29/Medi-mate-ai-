import { NextResponse } from 'next/server';
import webpush from 'web-push';
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

const LOG_FILE = "d:\\medi-mate-ai\\push_debug.log";
function logToFile(msg: string) {
  const timestamp = new Date().toISOString();
  try {
    fs.appendFileSync(LOG_FILE, `[${timestamp}] ${msg}\n`);
  } catch(e) {}
}

export async function POST(req: Request) {
  logToFile("POST handler started!");
  try {
    // Setup VAPID details locally
    const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;

    if (!vapidPublicKey || !vapidPrivateKey) {
      logToFile("Error: Missing VAPID keys");
      return NextResponse.json({ error: 'Missing VAPID keys' }, { status: 500 });
    }

    try {
      webpush.setVapidDetails(
        'mailto:hello@medimate.ai',
        vapidPublicKey,
        vapidPrivateKey
      );
    } catch(e: any) {
      logToFile(`VAPID Init Failed: ${e.message}`);
      return NextResponse.json({ error: 'VAPID Init Failed', msg: e.message }, { status: 500 });
    }

    // Setup Supabase locally
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseKey) {
        logToFile("Error: Missing Supabase credentials in POST handler");
        return NextResponse.json({ error: 'Missing Supabase credentials' }, { status: 500 });
    }
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get optional payload from request
    let payload;
    try {
      const body = await req.json();
      payload = {
        title: body.title || '💊 Medication Reminder',
        body: body.body || 'It is time to take your upcoming medication!',
        tag: 'med-reminder'
      };
    } catch {
      payload = {
        title: '💊 Medication Reminder',
        body: 'It is time to take your upcoming medication!',
        tag: 'med-reminder'
      };
    }
    const payloadStr = JSON.stringify(payload);

    logToFile("Fetching subscriptions from Supabase...");
    // Fetch all push subscriptions
    const { data: subscriptions, error } = await supabase
      .from('push_subscriptions')
      .select('*');

    if (error) {
      logToFile(`Supabase Error: ${error.message}`);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    logToFile(`Found ${subscriptions?.length || 0} subscriptions`);

    if (!subscriptions || subscriptions.length === 0) {
      return NextResponse.json({ message: 'No subscriptions found' });
    }

    // Send push to all subscriptions
    const pushPromises = subscriptions.map((sub: any) => {
      const pushSubscription = {
        endpoint: sub.endpoint,
        keys: sub.keys
      };

      return webpush.sendNotification(pushSubscription, payloadStr)
        .catch(async (err) => {
          if (err.statusCode === 410 || err.statusCode === 404) {
            logToFile(`Subscription expired, removing: ${sub.endpoint}`);
            await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
          } else {
            logToFile(`Error sending push to ${sub.endpoint}: ${err.message}`);
          }
        });
    });

    logToFile("Waiting for all push notifications to complete...");
    await Promise.all(pushPromises);

    logToFile("Push operation successful");
    return NextResponse.json({ success: true, sentCount: subscriptions.length });
  } catch (err: any) {
    logToFile(`FATAL ERROR: ${err.message}\n${err.stack}`);
    return NextResponse.json({ error: 'Failed to send push notifications', details: err.message }, { status: 500 });
  }
}
