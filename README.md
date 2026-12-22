# Stockr (web app prototype)

Clickable prototype of Stockr: a 24-hour, all-markets trading terminal with an agent-first interface. Think Bloomberg Terminal crossed with Google Finance and a Claude-style chat. Domain: stockr.ai (TBD).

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

## What is in it

- **Onboarding:** SSO (Google, Apple) or email, profile with a unique Stockr ID (SID) and live handle check, markets of interest, plan, and the first agent workflows.
- **Home:** Dashboard and Chat views, switched from inside the page. Chat is a full-screen agent with suggestions and an `@` mention picker for companies, people, files and reports.
- **Markets:** exchange filters (NASDAQ, NYSE, XETRA, TSE and more), recent IPOs, and a buy and sell ticket with a Review then Confirm step.
- **Terminal:** company page with price chart, compare two companies on one chart, financials, balance sheet, earnings, leadership, analyst targets and forecasts.
- **Watchlist, Portfolio, Favs, Trending.**
- **Hub:** community feed, Top 100 leaderboard, copy trading, profiles.
- **Premium:** Founders, Connected partners, Copy trades, VIP. Monthly or annual, with a trial confirmation.
- **Settings:** about 125 controls in 14 sections (trading defaults, risk controls, charts, alerts matrix, agents, shortcuts, privacy, security, billing, data and API, accessibility).
- **Command bar:** press Cmd+K, then type a company and a function code, as on Bloomberg.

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
    App.jsx               state, routing, keyboard shortcuts
    styles/
      tokens.css          Base Web inspired design tokens, light and dark
      app.css             components, hover and motion rules, empty states
    data/data.js          companies, indices, users, posts, news
    lib/
      context.js          app context (useS)
      helpers.js          formatting and null-safe helpers
    components/
      shell.jsx           sidebar, top bar, modals, search and command bar, Settings
      chat.jsx            agent chat, planner, mention picker, result blocks
      charts.jsx          line, bar, donut, sparkline and target-range charts
      icons.jsx           icon set, Wordmark, avatars
      ui.jsx              shared cards, tables and the Empty state
    pages/
      pages.jsx           Home, Markets, Terminal, Watchlist, Portfolio, Hub, Profile, Premium
      onboarding.jsx      sign-up flow
```

## Design system

- Based on Uber's Base Web: black and white, 8px radius, pill buttons, mono numerals, semantic positive and negative colours.
- All colours are CSS variables in `tokens.css`. Light is the default and dark follows the system, or the theme switch.
- Type: DM Sans for UI, JetBrains Mono for numbers. The wordmark is DM Sans Light, type only.
- **Accessibility:** colour pairs were checked against WCAG 2.1 AA (4.5:1 for text, 3:1 for input borders and switches). White text sits on green and red buttons in light mode, and black text in dark mode. Settings adds a colour-blind safe palette, text size, high contrast and reduce motion.
- Motion is limited to short transitions and respects `prefers-reduced-motion`.

## Data: what is real and what is not

- **Real, as of Dec 17 to 18, 2026:** price, daily change, market cap, P/E, dividend yield, leadership, and IPO details for the companies in `data/data.js`. Each company carries an as-of date, and some quotes are older, which the UI labels.
- **Illustrative:** price history charts, financial statements, balance sheets, earnings tables, most analyst targets, community users, posts and the leaderboard. The UI marks these as illustrative.
- Nothing here is investment advice and no order reaches a market. Trades only change local state.

## Known limitations

- Prototype state lives in memory. Reloading resets watchlists, holdings and most settings.
- Only a few Settings change the app: theme, density, colour-blind palette, text size, high contrast, reduce motion, sidebar collapse, public profile and shortcuts. The rest are stored for the session only.
- Sign-in, payments, the agent and market data are simulated. The agent's answers come from a local planner over the sample data.
- Only a short list of companies is covered. Some exchange filters, such as LSE and HKEX, show an empty state.

## Next steps

1. Connect a market data feed and replace the sample series.
2. Wire the agent to a real model with the sources listed in Settings, Agents.
3. Persist settings, workspaces and watchlists per account.
4. Build the saved workspaces list shown in the design boards.
5. Real SSO and a brokerage connection.

## Related files

- `../index.html`: single-file version of the prototype.
- Design boards: the Stockr design artboards in Claude, 16 screens including Settings.
