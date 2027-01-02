# Stripe setup (Premium subscriptions)

Flow: app -> `create-checkout-session` (Edge Function) -> Stripe Checkout -> `stripe-webhook` -> `subscriptions` table -> app reads it.
The browser never holds a Stripe secret key. Premium is granted only by the webhook, so users cannot edit their way to it.

1. Stripe Dashboard (test mode): create product "Stocker Premium" with two recurring prices (monthly $9.95, annual $99.50) and a one-time price "Advertise" ($19.95). Copy both `price_...` ids.
   Turn on the Customer Portal (Settings, Billing, Customer portal).
2. Run the new "Billing" block at the bottom of `supabase/schema.sql`.
3. Set secrets (never commit): 
   `supabase secrets set STRIPE_SECRET_KEY=sk_test_... STRIPE_PRICE_MONTHLY=price_... STRIPE_PRICE_ANNUAL=price_... STRIPE_PRICE_AD=price_... SITE_URL=https://stockr-term.vercel.app`
4. Deploy: `supabase functions deploy create-checkout-session create-portal-session create-ad-checkout agent-chat` and `supabase functions deploy stripe-webhook --no-verify-jwt`
5. Stripe Dashboard, Developers, Webhooks: endpoint `https://<project-ref>.supabase.co/functions/v1/stripe-webhook`, events
   `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`.
   Then `supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...`
6. Test with card 4242 4242 4242 4242. Then repeat in live mode with live keys.

Before launch: tax (Stripe Tax), receipts/terms/privacy links, the trial-ending email, and the Advertise product (one-off payments) can reuse the same pattern with `mode: 'payment'`.
