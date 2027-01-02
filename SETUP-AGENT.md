# Agent (real LLM) setup

The agent works with no setup in demo mode (local engine). To let a real model write the answers:

1. `supabase secrets set ANTHROPIC_API_KEY=sk-ant-... SITE_URL=https://stockr-term.vercel.app` (optionally `ANTHROPIC_MODEL=...`)
2. `supabase functions deploy agent-chat` (keep JWT verification on: only signed-in users can call it)

How it works: the app plans the answer from its own data (tables, charts, actions), sends the question, recent chat and the matched tickers to `agent-chat`,
and shows the model's text as the opening paragraph. If the call is slow (over 9 seconds) or fails, the local text is used, so the chat never hangs.
The key never reaches the browser. The function caps input size and allows 100 messages per user per day (in-memory; use a table before heavy use).

## Support agent (Sam)

Help and feedback in the account menu opens a chat with Sam, an AI support assistant that answers from the FAQ and can hand a chat to the team.
1. Run `supabase/support.sql` (adds the `support` kind, a `transcript` column and a `status` column to `feedback`).
2. `supabase functions deploy support-chat` (uses the same `ANTHROPIC_API_KEY` and `SITE_URL` secrets as agent-chat; keep JWT verification on).
3. Read escalated chats in the dashboard: Table editor > feedback (`kind` is `bug` or `support`, `transcript` holds the chat).
To change an answer, edit `SUPPORT_FAQ` in `src/components/shell.jsx` (demo mode) and `supabase/functions/support-chat/faq.ts` (live), then redeploy the function.
