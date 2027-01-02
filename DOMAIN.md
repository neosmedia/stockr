# Moving Stocker to your own domain

> Domain: **stockerup.com**. The product is named Stocker (it was Stockr, and the old wordmark was Stockrr). Every `stockerup.com` below is the address to buy and set.

The app now reads one setting, `VITE_SITE_URL` (for example `https://stockerup.com`). With it set, the canonical links, social preview tags, sitemap, robots.txt, legal email addresses, share-card watermark and referral links all use the new domain. Sign-in and checkout redirects already use whatever address the visitor is on. Without it, everything falls back to `https://stockr-term.vercel.app` and `stockerup.com` as the display name.

Replace `stockerup.com` below with the domain you buy. Do the steps in order and keep the old Vercel address working until the end.

## 1. Vercel (hosting)
1. Project, Settings, Domains: add `stockerup.com` and `www.stockerup.com`. Make one the primary and set the other to redirect (permanent, 308) to it. Use the apex (`stockerup.com`) as primary.
2. At your registrar, add the DNS records Vercel shows (usually an A record for the apex and a CNAME for `www`). Wait until both show Valid.
3. Project, Settings, Environment Variables: add `VITE_SITE_URL=https://stockerup.com` for Production. Redeploy.
4. Keep `stockr-term.vercel.app` as a domain on the project set to redirect to the new one.

## 2. Supabase (auth)
1. Authentication, URL Configuration: Site URL = `https://stockerup.com`. Redirect URLs: add `https://stockerup.com/**` and `https://www.stockerup.com/**`. Keep the Vercel and localhost entries until testing is done.
2. Google sign-in: in Google Cloud, Credentials, your OAuth client, add `https://stockerup.com` under Authorized JavaScript origins. The redirect URI stays the Supabase one (`https://<project>.supabase.co/auth/v1/callback`), so it does not change. Apple sign-in, when added, needs the same.
3. Email templates keep working: `{{ .ConfirmationURL }}` is built from the Site URL.

## 3. Edge function secrets
`supabase secrets set SITE_URL=https://stockerup.com`

This is the one allowed origin for the browser calls and the return address after Stripe checkout. Set it after the domain is live. Functions that use it: agent-chat, create-checkout-session, create-ad-checkout, create-portal-session.

## 4. Stripe
Webhook URL points at Supabase, so it does not change. In Stripe, Settings, Branding and Public details, set the website to `https://stockerup.com`. Customer portal: add the new domain to the return URL if you set one there.

## 5. Email (Resend)
1. Resend, Domains: add `stockerup.com` and add the SPF, DKIM and DMARC records at your registrar. Wait for Verified.
2. Supabase, Authentication, SMTP: sender `no-reply@stockerup.com` (or similar).
3. Create the mailboxes or forwards the app lists: `hello@` and `privacy@`. The Terms and Privacy pages show them.
4. Daily summary email: update the from address in the function secrets if it names the old domain.

## 6. Social previews and search
1. Share the home page in a preview checker (X, LinkedIn, Facebook) to refresh the cached image. Cached previews keep the old URL for a while.
2. Google Search Console: add `https://stockerup.com`, submit `https://stockerup.com/sitemap.xml`.
3. Optional: use Search Console's change of address once the old domain redirects.

## 7. Files that mention the domain
- `src/lib/context.js` `SITE`: the one place the app reads the domain.
- `vite.config.js`: rewrites canonical, og tags, sitemap, robots and legal emails at build time from `VITE_SITE_URL`.
- `seo-pages.json`, `index.html`: contain the old default and are rewritten at build.
- Docs `SETUP-AUTH.md`, `SETUP-AGENT.md`, `SETUP-STRIPE.md` mention the Vercel address as an example. Use the new one.
- Pitch deck and design canvas already show "stockerup.com".

## 8. Check
Open the new domain in a private window. Check: the page title and canonical link, `/terms` shows the new email, sign in with email and Google, a share card shows the new domain, `/robots.txt` and `/sitemap.xml` use it, and the old address redirects.
