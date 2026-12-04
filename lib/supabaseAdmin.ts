import { createClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://keolpijcsvwsrzkjqtkc.supabase.co';

const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
const supabaseUrl =
  rawUrl.startsWith('https://') || rawUrl.startsWith('http://')
    ? rawUrl
    : DEFAULT_SUPABASE_URL;

const supabaseServiceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

if (!supabaseServiceKey) {
  throw new Error(
    'Missing SUPABASE_SERVICE_ROLE_KEY environment variable. Enable it for Preview/Production in Vercel.'
  );
}

export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});
