// Public connection details. Both values are safe in the browser: the database decides who sees what (RLS).
// Next.js inlines NEXT_PUBLIC_* only when the name is written out in full.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** False until the environment has Supabase set up. The app then keeps running on demo data only. */
export const isSupabaseConfigured = Boolean(url && publishableKey);

export function supabaseEnv() {
  if (!url || !publishableKey) {
    throw new Error("Supabase is not configured. Copy .env.example to .env.local and fill it in (CONTRIBUTING.md).");
  }
  return { url, publishableKey };
}
