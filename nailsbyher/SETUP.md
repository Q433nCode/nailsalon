# Nails by Her bookings

The five public pages stay the same. Booking requests, private customer accounts, and the owner dashboard use Supabase Auth and a Supabase Postgres database.

## Connect Supabase

1. Create a Supabase project and run `supabase/schema.sql` in its SQL Editor.
2. In the Vercel project settings, add these environment variables for Production (and Preview if needed):
   - `SUPABASE_URL` — Project URL
   - `SUPABASE_ANON_KEY` — publishable/anon key
   - `SUPABASE_SERVICE_ROLE_KEY` — service role key; keep this server side and private
   - `STUDIO_OWNER_EMAIL` — the exact email address used by the business owner to sign in
3. Redeploy after adding or changing the environment variables.
4. In Supabase Auth URL Configuration, set the site URL to the deployed domain and allow the matching preview URLs if previews should support sign-in.

Customers create accounts with email and password, request a service/date/time, see only their own bookings, and can cancel pending requests. The owner email receives a private dashboard to confirm or cancel requests. Customer records are scoped by database row security. The service role key never goes to the browser.

Until these values are set, the public pages display, while sign-in and bookings report that the account service is not connected.
