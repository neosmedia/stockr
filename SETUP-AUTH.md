# Stocker: real accounts with Supabase

Without keys the app runs as the original demo (demo code 123456, nothing is stored).
With keys, sign-up, login and profiles are real and stored in your Supabase project.

## 1. Create the project
1. supabase.com, New project. Note the **Project URL** and the **anon public key** (Settings, API). The anon key is meant to be public. Never put the `service_role` key in this app.
2. SQL Editor, paste `supabase/schema.sql`, Run.

## 2. Email one-time codes
1. Authentication, Providers, Email: enable it. Turn **Confirm email** on.
2. Authentication, Email Templates, **Magic Link**: replace the body so it shows the code, for example
   `<h2>Your Stocker code</h2><p>{{ .Token }}</p><p>It expires in 10 minutes.</p>`
   (Use `{{ .Token }}`, not `{{ .ConfirmationURL }}`.) Do the same for **Confirm signup**.
3. Authentication, Providers, Email: keep **OTP length = 6** and expiry 600 seconds.
4. The built-in mailer is limited to a few emails per hour. Before real users, Authentication, SMTP: add a sender such as Resend with your stockerup.com domain.

## 3. Google sign-in
1. Google Cloud Console, APIs and Services, Credentials, Create OAuth client ID (Web). Authorised redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`.
2. Supabase, Authentication, Providers, Google: paste the client ID and secret, enable.
3. Supabase, Authentication, URL Configuration: set Site URL to your site (for example `https://stockr-term.vercel.app`) and add it under Redirect URLs with a wildcard, `https://stockr-term.vercel.app/**`, plus `http://localhost:5173/**` for local work. The app calls `supabase.auth.signInWithOAuth({provider:'google', options:{redirectTo}})` with the page the user is on, so every path you want people to return to must match the allow-list or Supabase sends them to the Site URL instead.

## 4. Connect the app
Local: copy `.env.example` to `.env.local` and fill both values, then `npm run dev`.
Vercel: Project Settings, Environment Variables, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then redeploy.

## 5. Check it works
- Sign up with an email, enter the emailed code, finish onboarding, then Table Editor, `profiles`: one row with your 6-digit `sid`, handle and `onboarded = true`.
- Log out (Profile page), log in with the same email: you land in the app, not onboarding.
- Try a taken username: the field shows "already taken".

## Notes
- Apple sign-in is not enabled yet. It needs a paid Apple Developer account (Services ID and key); the button shows "coming soon".
- Plans and trading are still simulated. Premium is not stored or billed.
- Before launch: add Terms and a privacy policy, set Auth rate limits, enable CAPTCHA (Authentication, Attack Protection) and review the schema with a security pass.

## Magic link (optional, works alongside the code)
The app sends `emailRedirectTo` (your site's address), so a link in the email brings the person back signed in. To offer both, put the code and the link in the same template:
`<h2>Your Stocker code</h2><p>{{ .Token }}</p><p>Or <a href="{{ .ConfirmationURL }}">sign in with one tap</a>.</p>`
In Supabase, Authentication, URL Configuration: set Site URL to your Vercel address and add it (and `http://localhost:5173`) to Redirect URLs. Without that, the link is refused.

## MVP: link-only sign-in (current behavior with keys set)
With Supabase keys present the app shows "Check your email" and no code box. Use this in Magic Link and Confirm signup templates:
`<h2>Sign in to Stocker</h2><p><a href="{{ .ConfirmationURL }}">Tap here to sign in</a></p><p>If you did not ask for this, ignore this email.</p>`
The link must go to your Vercel address, so Site URL and Redirect URLs (above) must be set. When the link is opened in the same browser, the waiting page continues on its own. Without keys (the prototype), the code screen with 123456 still works, and "Screens > 1d Check your email" shows the link screen.

## Stocker IDs (sequential)
Stocker IDs count up in sign-up order: 000001, 000002 ... 999999, then 1000000 and up (7 digits), and so on. The number is handed out by the database when the account is created, so nobody can pick or change theirs.
- **New project:** `supabase/schema.sql` already does this.
- **Project you already ran the old schema on:** run `supabase/sequential-sid.sql` once in the SQL Editor. It renumbers existing profiles by sign-up time (the oldest becomes 000001). Read the warning at the top of that file first.
- A number can be skipped if a sign-up fails part-way, but a number is never given out twice.

## Sign in with GitHub and X (optional, free)

**GitHub.** GitHub, Settings, Developer settings, OAuth Apps, New OAuth App. Homepage URL: your site. Callback URL: `https://YOUR-PROJECT.supabase.co/auth/v1/callback`. Copy the Client ID, generate a Client secret, then paste both in Supabase, Authentication, Providers, GitHub, and turn it on.

**X (Twitter).** Create a project and app in the X Developer Portal, and choose OAuth 2.0. Turn on "Request email from users" in the app's authentication settings. Set the callback URL to the one shown in Supabase, Authentication, Providers, "X / Twitter (OAuth 2.0)". Copy the OAuth 2.0 Client ID and Client Secret into that Supabase provider and turn it on. Use the OAuth 2.0 provider (`x`), not the older OAuth 1.0a "Twitter" one.

Client secrets go only in the Supabase dashboard. Never in the repo or a `VITE_` variable.
