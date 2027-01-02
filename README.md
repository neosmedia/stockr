# Stockr (web app prototype)

Clickable prototype of Stockr: a 24-hour, all-markets trading terminal with an agent-first interface. Think Bloomberg Terminal crossed with Google Finance and a Claude-style chat. Domain: stockrr.ai (TBD).

This folder is the Vite + React version. The same prototype also ships as a single file, `../index.html`, which needs no install.

## Run it

Requires Node 20.19 or newer (22 works).

```bash
cd app
npm install
npm run dev        # http://localhost:5173
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |

If `npm install` reports a peer dependency conflict, check that `vite` is on version 7. `@vitejs/plugin-react` 4.x does not support Vite 8.

With no environment variables the app runs in **demo mode**: sign-in, payments, the agent and quotes are simulated and nothing leaves the browser. To go live, follow the setup guides below.

## What is in it

- **Onboarding:** SSO (Google, Apple), email magic link, a profile with a unique, sequential Stockr ID (SID) and live handle check, markets of interest, and the first agent workflows.
- **Home:** Dashboard and Chat views. Chat is a full-screen agent with suggestions and an `@` mention picker for companies, people, files and reports.
- **Markets:** exchange filters, recent IPOs, startups, ETFs, and a buy and sell ticket with a Review then Confirm step.
- **Terminal:** company page with price chart, compare two companies on one chart, financials, balance sheet, earnings, leadership, analyst targets and forecasts. ETFs and companies loaded on demand show a shorter page (Overview, Orders, News).
- **Watchlist, Portfolio, Favs, Trending.**
- **Hub:** community feed, Top 100 leaderboard, copy trading (Premium), public profiles at `/u/username`.
- **Leagues, streaks, gems and the weekly reload** (see below).
- **Paper Trading Challenge:** a weekly AI vs Human sprint on `/challenge`, with seasons (calendar quarters), a year in review, winner cards with real return curves, countdowns and share cards.
- **Premium:** Founders, Connected partners, Copy trades, VIP. Monthly or annual, with a trial confirmation.
- **Settings:** about 135 controls in 14 sections, including the paper-money switch and a preview of every feature flag.
- **Markets around the clock:** the Home dashboard and the top-bar chip show which of six exchanges are open, using each exchange's own time zone (daylight saving included), lunch breaks, weekends, 2027 holidays and early closes. It refreshes every 30 seconds. Holiday lists live in `MKT` in the DATA section and must be checked against each exchange before launch.
- **Command bar:** press Cmd+K, then type a company and a function code, as on Bloomberg.

### Leagues, gems and the weekly reload

- **Leagues:** Green, Bronze, Silver, Gold, Iridium, Diamond, set by realized return on the $5,000 play-money account: Bronze 2%, Silver 11%, Gold 26%, Iridium 41%, Diamond 61% (the same bands live in `sim_league()` and `sim_league_boosted()` in SQL and `LEAGUES` in the app). Your league moves both ways: it rises with your return and you are demoted if it falls below a band (gems are paid once per level and never taken back). A 7 day streak lifts you 1 league and a 30 day streak lifts you 2.
- **Gems:** 10 gems each time you reach a new league. Gems use the base league (return only), so a streak boost never pays gems. A level-up shows a toast in the league colour.
- **Rank:** profiles show `Rank #N`. Ties on return are broken by gems: more gems ranks higher (`rankFor` in `data.js`).
- **Weekly reload:** each sprint week (Friday to Thursday, midnight Pacific; week 1 opens Jan 1, 2027) you can claim a new $5,000. A countdown shows when it is due, then a Claim button appears. Claiming resets cash to $5,000 and clears open positions and orders. The old balance never carries over. League, gems and trade history stay.
- **Red dots:** a small red dot marks the Portfolio nav item, your avatar and the Claim button when there is something to claim, and your avatar when you have new gems.

### Seasons and winners

- A **week** runs Friday to Thursday and resets at midnight Pacific. Week 1 opens Fri Jan 1, 2027. The weekly winner is announced at each reset.
- A **season** is a calendar quarter on New York time. Season 1 is Q1 2027, Season 2 is Q2 2027, and so on (Season 5 is Q1 2028). The season score is the sum of weekly returns, counting only the part of a week that falls inside the quarter.
- The **year in review** shows only in the first week of January, for the year just ended. In demo builds a button previews it.
- Winner cards draw the real winner's return curve. The weekly reload still happens every week.

### Gem Shop

Company pages: About, Careers and Contact open at `/about`, `/careers` and `/contact` (linked under "Company" in the site footer and in the in-app footer). Contact saves to `contact_messages` (`contact.sql`: anyone can insert, nobody can read through the app, 3 per email per hour) and the daily summary email lists new messages. No email address is stored in the app; the owner address stays in the `NOTIFY_EMAIL` secret. Redeploy `daily-summary` after pulling: `supabase functions deploy daily-summary --no-verify-jwt`.

Gems buy paper-trading cash (play money, never real money). The shop is a small modal with six tiles: $500/10 gems, $1,000/20, $2,000/30, $2,750/40, $3,500/50, $7,500/100. Tiles you cannot afford dim and their button is disabled. It opens from the top-bar gem chip, the account menu, the Gems card, the trade ticket when cash is short, help and the `GEMS` command. The same tiers live in `GEM_TIERS` (app) and `supabase/gem-shop-tiers.sql`: change both together, then re-run that SQL file. The gem icon is defined once (`GemArt`, override with `GEM_IMG`).

### Feature flags

Every rewards feature can be switched off: `paper_money`, `weekly_reload`, `leagues`, `streaks`, `league_webhooks` and `real_funds` (off by default). A flag that is off hides its screens completely and stops its awards, but keeps stored counts. Gems have no flag: the gem count always shows, number first and then the pink gem.

- In production the flags live in the database (`feature_flags`, with per-user overrides in `user_flags`) and the app reads them with `my_flags()`. See `SETUP-FLAGS.md`.
- In the prototype they start from `FLAG_DEFAULTS` in `src/App.jsx`. Settings, Trading lets you flip each one to preview the result.
- Turning **paper money off** (to use real funds only) works only when `real_funds` is on and the account's real-funds status is `active`. Otherwise the person joins a waitlist and paper money stays on.
- League, gem, streak and reload events can be sent to webhook endpoints (signed with HMAC SHA-256). See `SETUP-FLAGS.md`.

### Command bar examples

| Type | Result |
| --- | --- |
| `NVDA GP` | Price chart |
| `AAPL DES` | Profile and leadership |
| `NVDA FA` | Financial statements |
| `NVDA ANR` | Analyst targets |
| `NVDA N` | News |
| `AAPL COMP NVDA` | Compare two companies |
| `NVDA ERN`, `NVDA DVD` | Ask the agent about earnings or dividends |
| `PORT`, `WL`, `SET`, `ALRT`, `HELP` | Portfolio, Watchlist, Settings, alert settings, all codes |

## Project structure

```
app/
  index.html
  vite.config.js
  src/
    main.jsx              entry
    App.jsx               state, routing, feature flags hook, keyboard shortcuts
    styles/
      tokens.css          design tokens: Base palette, light and dark
      app.css             components, motion rules, empty states, toast, red dot
    data/data.js          companies, ETFs, startups, indices, users, posts, news, rankFor
    lib/
      lazy.jsx            dynamic import() wrappers for the big screens (code splitting)
      context.js          app context (useS)
      helpers.js          formatting, leagues, null-safe helpers
      auth.js             Supabase auth and RPC wrappers (demo mode when no keys)
      quotes.jsx          live quote feed, snapshot fallback, on-demand company loading
    components/
      shell.jsx           sidebar, top bar, modals, search, command bar, Settings
      chat.jsx            agent chat, planner, mention picker, result blocks
      charts.jsx          line, bar, donut, sparkline and target-range charts
      icons.jsx           icon set, Wordmark, avatars
      ui.jsx              shared cards, tables, Empty state, GemIco and RedDot
      challenge.jsx       weekly challenge, ReloadCard, GemsCard
      sharecard.jsx       share-card images
      advertise.jsx, legal.jsx, payment.jsx, shield.jsx, discover.jsx, routes.jsx
    pages/
      pages.jsx           Home, Markets, Terminal, Watchlist, Portfolio, Hub, Profile, Premium (lazy chunk)
      onboarding.jsx      sign-up flow (in the main bundle: it is the first screen)
  supabase/               SQL scripts and edge functions (see order below)
  scripts/                quote snapshot and securities seed scripts
  public/                 static files (quote snapshot, icons)
```

### Code splitting

`src/lib/lazy.jsx` wraps `pages`, `sharecard`, `payment` and `discover` in `React.lazy` + `Suspense`, so Vite builds each as its own chunk and the first load only downloads the shell, chat, onboarding and a React vendor chunk. After the first screen is up, `App` fetches the other chunks while the browser is idle (`preloadAll`), so navigation stays instant. A chunk that fails to load (for example right after a deploy) reloads the page once. League badge and streak helpers live in `components/league.jsx`, outside `pages.jsx`, so small shared code does not pull the whole pages chunk into the main bundle. To lazy-load another module, add it to `LAZY` in the split script.

`src/` is generated from the single-file prototype by a split script, so changes made in the single file reach this folder the same way. Edit with that in mind.

## Setup guides

| File | Covers |
| --- | --- |
| `SETUP-AUTH.md` | Supabase project, SSO, magic link, environment variables |
| `SETUP-STRIPE.md` | Premium checkout and the billing portal |
| `SETUP-AGENT.md` | The agent edge function and model key |
| `SETUP-QUOTES.md` | Live US quotes (Finnhub) and the snapshot fallback |
| `SETUP-UNIVERSE.md` | Securities table, search and on-demand company pages |
| `SETUP-FLAGS.md` | Feature flags, gems, weekly reload and league webhooks |
| `SETUP-SHIELD.md`, `SETUP-NOTIFY.md`, `DOMAIN.md` | Anti-abuse, owner email, moving to the real domain |
| `DESIGN-SYSTEM.md` | Colours, type, components, motion and the rules for each |
| `DESIGN.md` | Design brief: principles, patterns and a merge checklist |

### SQL order (Supabase SQL editor)

Run once each: `schema.sql`, `sequential-sid.sql`, `profile-url.sql`, `avatar.sql`, `play-money-5k.sql`, `streak-local-day.sql`, `league-streak-boost.sql`, `referrals.sql`, `challenge.sql`, `universe.sql`, `feature-flags.sql`, `league-moves.sql`, `social.sql`, `feedback.sql`, `gem-shop.sql`, `sim-account.sql`, `gem-daily.sql` (it replaces the daily-claim function from gem-shop.sql), `gem-shop-tiers.sql` (gem shop tiers, replaces buy_paper_cash), `market-interest.sql` (Notify me on non-US placeholders), `contact.sql` (Contact page form), `referral-gems.sql` (25 gems per successful referral; replaces claim_referral, run after referrals.sql and gem-shop.sql). Do not re-run gem-shop.sql afterwards without re-running gem-daily.sql and gem-shop-tiers.sql. The SQL is not tested against a live database yet.

**Secrets rule:** never put a service-role key, Stripe secret or email key in the app or in a `VITE_` variable. Those go only in Supabase secrets or a gitignored `.env.local` on your own computer.

## Design system

- Based on Uber's Base Web: black and white, 16px cards, pill buttons, soft shadows, tinted tiles, and a Base colour palette (blue, green, yellow, orange, red, purple, fuchsia in light, mid and dark).
- All colours are CSS variables in `tokens.css`. Light is the default and dark follows the system, or the theme switch.
- Type: DM Sans for UI and Roboto Mono for every number in tables, cards, forms, counts and badges. Only jumbo hero numbers stay in DM Sans. The wordmark is DM Sans Light.
- Gems use a pink gem icon (fuchsia hue), always written as the number then the icon. Premium is a gold-foil crown, never a diamond. Streaks use an orange flame. Notifications are small red dots.
- Category color uses one tinted-tile recipe (deep tint, lighter outline, mid fill) that works in light and dark. The rules and patterns are in `DESIGN.md`.
- **Accessibility:** colour pairs were checked against WCAG 2.1 AA. Settings adds a colour-blind safe palette, text size, high contrast and reduce motion. Motion respects `prefers-reduced-motion`.

## Data: what is real and what is not

- **Live (when configured):** US stock and ETF quotes through the `quotes` edge function (Finnhub). The footer says which source is showing: live, snapshot, or illustrative.
- **Real at a point in time:** the bundled company facts (leadership, IPO details) with as-of dates. New blue chips, ETFs and startup valuations are marked indicative.
- **Illustrative:** price history charts, financial statements, balance sheets, earnings tables, most analyst targets, community users, posts, the leaderboard and AI agent results.
- Nothing here is investment advice and no order reaches a market. Trades only change play-money state.

## Testing

There is no unit-test framework yet. The prototype is checked with Playwright scripts that drive the built app in a headless browser: tour and onboarding, trade and Premium flows, the challenge (seasons, time travel with a fake clock, countdowns, winner cards), the Gem Shop buy flow, the market clock (time zones, lunch, holidays), mobile overflow from 320 to 430px, and a bundle check with esbuild that catches missing imports. Run a bundle check before you commit:

```
npm run build
```

Before merging a UI change, use the checklist in `DESIGN.md`. Adding a real test suite (Vitest for helpers such as the season maths and the market status, Playwright for flows) is on the next-steps list.

## Known limitations

- Prototype state (watchlists, holdings, gems, claims, flags) lives in memory and resets on reload. With Supabase connected, gems, claims and flags are kept by the database functions.
- The logged-out public profile page does not read feature flags yet.
- The SQL scripts, edge functions and live Finnhub calls have not been run against real services.
- Real-money trading is a locked placeholder. It needs a licensed brokerage partner (Stripe does not hold securities). The flags and `real_funds_status` are the groundwork.

## Next steps

1. Run the SQL and deploy the edge functions, then check each against the real services.
2. Persist watchlists, follows and workspaces per account.
3. Real-funds onboarding with a brokerage partner (KYC, funding, custody), plus legal review.
4. Server-side quote table so trade prices never come from the client.
5. SEO prerender for `/u/*`, `/challenge` and companies loaded on demand.
6. More markets: load `scripts/universe-wave2-us.txt` with the seed script. Companies from Tokyo, Hong Kong, Germany, France, Denmark and India (`scripts/universe-wave2-global.csv`) need a data provider that covers them.
7. Unit tests for the season, market-status and trade maths.

## Related files

- `../index.html`: single-file version of the prototype.
- Design boards: the Stockr design artboards in Claude (Home, Terminal, Markets, Hub, Profile, Public profile, Settings, Design system and more).
