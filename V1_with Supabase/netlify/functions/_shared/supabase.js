const { createClient } = require('@supabase/supabase-js');

let client = null;

// Server-side only. Uses the service role key, which bypasses RLS.
// Never import this from any code path that ships to the browser.
function getServiceClient() {
  if (!client) {
    client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });
  }
  return client;
}

module.exports = { getServiceClient };
