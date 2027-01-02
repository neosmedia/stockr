# Stocker Shield: anti-bot and anti-spam

The prototype ships a **placeholder** layer (`src/components/shield.jsx`). It makes the UX real but is not security: a script can skip anything that runs in the browser. Before launch, enforce the same rules on the server.

## What is in the UI today
| Control | Where | Status |
|---|---|---|
| "I am not a bot" check (`HumanCheck`) | Sign-up, log-in, Advertise form | Fake: always passes after ~1s. Swap for Cloudflare Turnstile or hCaptcha |
| Honeypot field | Same forms | Real pattern: hidden field that humans never fill. Server must reject too |
| Minimum fill time (2.5 s) | Same forms | Client only |
| Rate limits (`SHIELD.rate`) | Code requests 5/hr, orders 10/min, chat 12/min, ads 3/hr | Client only |
| Link cap in ad pitch (2 links) | Advertise form | Client only; repeat on the server |
| Bot-like usernames blocked | Onboarding step 2 | Client only |
| Report button | Other users' profiles | Shows a toast; needs a `reports` table and moderator queue |
| Leaderboard hides reported accounts | Hub | Copy only; needs a `reported` flag in the `leaderboard` view |

## Turning it on for real
1. **Captcha at sign-in.** In Supabase: Authentication > Attack Protection > enable CAPTCHA, pick Turnstile or hCaptcha, paste the secret. Put the site key in `.env.local` (`VITE_CAPTCHA_SITE_KEY`) and replace the body of `HumanCheck` with the vendor widget. It must call `onChange(token)`. `AUTH.sendCode` already forwards any non-demo token as `captchaToken`.
2. **Rate limits.** Supabase Auth already limits OTP emails per hour. For `agent-chat`, `create-ad-checkout` and `sim_trade`, move the in-memory counters to a table (user_id, action, window) or Upstash Redis, keyed by user and IP.
3. **Ad form.** Verify the captcha token in `create-ad-checkout`, re-run the link and content checks, and keep ads pending until a human approves them.
4. **Reports.** Create `reports(id, reporter, target_handle, reason, created_at)` with RLS so users can insert only. Auto-hide a profile from `leaderboard` after N distinct reporters.
5. **Account quality.** Require a verified email before copy trading or ads, and consider holding new accounts out of the leaderboard for 24 hours.
