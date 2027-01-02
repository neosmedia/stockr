# Daily summary email

Every day Stocker emails you the new signups and advertising requests from the last 24 hours.

1. **Resend.** Create a free account at resend.com, then API Keys, Create. Copy the key. Until you verify a domain, Resend only delivers to the email you signed up with, so use that address as `NOTIFY_EMAIL`.
2. **Secrets.** From the repo folder (Supabase CLI installed and linked):
   ```
   supabase secrets set RESEND_API_KEY=re_xxx NOTIFY_EMAIL=you@example.com CRON_SECRET=pick-a-long-random-string
   ```
3. **Deploy.** `supabase functions deploy daily-summary --no-verify-jwt` (the function checks `CRON_SECRET` itself).
4. **Schedule.** Supabase, Database, Extensions: enable `pg_cron` and `pg_net`. Then run this in the SQL editor (replace the project ref and the secret). It sends at 16:00 UTC, which is 8:00 am Vancouver in winter:
   ```sql
   select cron.schedule('stockr-daily-summary', '0 16 * * *', $$
     select net.http_post(
       url := 'https://YOUR-PROJECT-REF.supabase.co/functions/v1/daily-summary',
       headers := jsonb_build_object('x-cron-secret', 'SAME-CRON-SECRET')
     );
   $$);
   ```
5. **Test now.** Run the `net.http_post` part on its own, or `curl -X POST -H "x-cron-secret: ..." https://YOUR-PROJECT-REF.supabase.co/functions/v1/daily-summary`.

Notes: the service role key stays inside Supabase (functions get it automatically). It is never in the app. To stop the emails, run `select cron.unschedule('stockr-daily-summary');`.
