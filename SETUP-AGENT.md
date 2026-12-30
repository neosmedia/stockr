# Agent (real LLM) setup

The agent works with no setup in demo mode (local engine). To let a real model write the answers:

1. `supabase secrets set ANTHROPIC_API_KEY=sk-ant-... SITE_URL=https://stockr-term.vercel.app` (optionally `ANTHROPIC_MODEL=...`)
2. `supabase functions deploy agent-chat` (keep JWT verification on: only signed-in users can call it)

How it works: the app plans the answer from its own data (tables, charts, actions), sends the question, recent chat and the matched tickers to `agent-chat`,
and shows the model's text as the opening paragraph. If the call is slow (over 9 seconds) or fails, the local text is used, so the chat never hangs.
The key never reaches the browser. The function caps input size and allows 100 messages per user per day (in-memory; use a table before heavy use).
