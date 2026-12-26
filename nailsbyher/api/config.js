export default function handler(_request, response) {
  const url = process.env.SUPABASE_URL || "";
  const anonKey = process.env.SUPABASE_ANON_KEY || "";
  response.setHeader("Cache-Control", "no-store");
  response.status(200).json({ configured: Boolean(url && anonKey), url, anonKey });
}
