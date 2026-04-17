const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

// We cannot easily run ALTER TABLE with supabase-js unless we use postgres connection string, but we can use REST API through rpc if available.
// ACTUALLY, for local pg we can run it or I can just use raw psql if the env is local.
// Because it's supabase cloud, we have to use postgres connection string. Wait! The user's env has anon key and service role key. We cannot run raw DDL queries by just using `.from()`.

