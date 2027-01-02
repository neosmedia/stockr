# Feature flags, gems, weekly reload and league webhooks

Everything is controlled from the database. The app reads the flags and calls server functions. Clients can never write a flag, a gem count or a balance.

## 1. Run the SQL once
Supabase, SQL Editor, paste `supabase/feature-flags.sql` and run. Run it after `schema.sql`, `challenge.sql` and `league-streak-boost.sql`. Safe to run again. Then run `supabase/league-moves.sql`, which records promotions and demotions and adds the `league.demoted` event.

Then make the two one-time edits it describes at the bottom of section 5, in `schema.sql`'s functions:
- `sim_trade()`: add `if not public.paper_allowed(uid) then raise exception 'paper money is off'; end if;` after the sign-in check.
- `touch_streak()`: after the streak is updated, add `if new_streak in (7, 30) then perform public.emit_event('streak.milestone', uid, jsonb_build_object('days', new_streak)); end if;`

## 2. The switches
| Flag | What it does | Default |
|---|---|---|
| `paper_money` | The $5,000 play-money account | on |
| `weekly_reload` | A new $5,000 each sprint week, claimed by hand | on |
| `leagues` | League badges, cards, promotions | on |
| `streaks` | Daily streak counter and badges | on |
| `league_webhooks` | Sends events to webhook endpoints | on |
| `real_funds` | Real-money trading and funding | **off** |

Turn one off for everyone:
```sql
update public.feature_flags set enabled = false, updated_at = now() where key = 'streaks';
```
Turn one off (or on) for one person:
```sql
insert into public.user_flags(user_id, key, enabled) values ('<user uuid>', 'streaks', false)
on conflict (user_id, key) do update set enabled = false;
```
Turning a feature off hides it and stops new awards. Stored counts (streak, claimed week) are kept, so turning it back on loses nothing. Gem counts are always shown and have no flag; new gems are paid only while paper money and leagues are on.

## 3. Paper money off, real funds on
- A person turns paper money off in Settings, Trading. The database allows it only when the `real_funds` flag is on **and** their `real_funds_status` is `active`. Otherwise they join the waitlist (`waitlist`) and paper money stays on.
- `real_funds_status`: `none`, `waitlist`, `kyc`, `active`. Your brokerage onboarding moves it along. Set it from a server function or the SQL editor, never from the browser.
- With paper money off, `sim_trade()` refuses trades, gems and reloads stop, and Portfolio shows the real-funds account.

## 4. Gems and the weekly reload
- `award_league_gems()` pays 10 gems the first time someone reaches each league, based on return only (a streak boost never pays gems). The app calls it after trades. It is safe to call repeatedly.
- `claim_weekly_reload()` runs when someone taps Claim $5,000. It sets cash to $5,000 and clears open positions. Return, league, gems and trade history stay. One claim per person per week (`reload_ledger`).
- Sprint week 1 starts 2027-01-01 00:00 Vancouver time. `current_sprint_week()` returns 0 before that.
- Ledgers: `gem_ledger` and `reload_ledger` (a person can read only their own rows).

## 5. Webhooks
1. Add an endpoint (service role or SQL editor):
```sql
insert into public.webhook_endpoints(url, secret, events)
values ('https://example.com/hooks/stocker', encode(gen_random_bytes(32),'hex'),
        '{league.promoted,league.demoted,gems.awarded,streak.milestone,reload.claimed,paper_money.changed}');   -- empty array = all events
select id, secret from public.webhook_endpoints order by id desc limit 1;   -- give the secret to the receiver once
```
2. Deploy the sender: `supabase functions deploy webhooks`, then `supabase secrets set CRON_SECRET=<long random string>`.
3. Schedule it every minute (Supabase, Integrations, Cron) with an HTTP request to `https://<project>.supabase.co/functions/v1/webhooks` and the header `x-cron-secret: <same string>`.

Each delivery is a JSON POST with `x-stocker-event`, `x-stocker-delivery` and `x-stocker-signature: t=<unix>,v1=<hex>`. The signature is an HMAC SHA-256 of `<t>.<raw body>` with the endpoint secret. Receivers should verify it and reject timestamps older than 5 minutes. Failed deliveries retry with backoff (5 minutes up to 6 hours) and are marked `failed` after 8 attempts. Delivery log:
```sql
select event, status, attempts, last_error, created_at from public.webhook_outbox order by id desc limit 20;
```

## 6. Real funds with a brokerage partner (next)
Stripe cannot hold securities or open brokerage accounts. It stays on Premium and ads. Real-money trading needs a licensed broker API (for example Alpaca, DriveWealth or Apex) for identity checks, account opening, funding and custody, plus legal and compliance review. The flags above are built for it: keep `real_funds` off, move people through `waitlist`, `kyc` and `active`, then turn it on.
