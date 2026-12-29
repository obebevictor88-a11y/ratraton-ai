# RATRATON AI (Upgraded)

RATRATON AI is a browser-based AI chat application with a Cloudflare Worker backend and Groq models.

## What was upgraded

- **Streaming replies** – answers appear live as the model generates them
- **Real tool-using Agent** – when Agent mode is on, the model can call tools:
  - `web_search` (Tavily)
  - `calculator` (safe math)
  - `remember` (save facts to long-term memory)
- **Stronger model selection** – Pro / Smart / Fast / Coding / Vision
- Slightly higher daily limit and better system prompt

## Included features

- Account registration and login (Cloudflare KV-backed)
- Groq-powered chat with streaming
- Optional Tavily web search (requires a secret)
- User-requested memory saved in Cloudflare KV
- Browser speech recognition and text-to-speech where supported
- Image understanding and text extraction from supported documents
- Local browser chat history, code download and HTML preview
- Real multi-step tool-using Agent mode
- Friends / social features (Durable Object)

## Required Cloudflare bindings

The Worker expects these bindings configured in `wrangler.jsonc`:

- `ASSETS`: static assets binding
- `USERS`: KV namespace for accounts, sessions and saved memory
- `CHAT_LIMIT` and `AUTH_LIMIT`: rate-limit bindings
- `SOCIAL`: Durable Object (already in wrangler)

## Required Worker secrets

Set these in the Cloudflare Worker settings; do not put secret values in source code:

- `GROQ_API_KEY` (required for AI chat)
- `TAVILY_API_KEY` (optional but recommended – enables web search + Agent search tool)
- `INVITE_CODE` (optional; if set, registration requires the matching invite code)
- `OWNER` (optional; username that can ban users in Friends)

## Deploy

1. Keep the existing Cloudflare KV namespace and rate-limit configuration if they are already working.
2. Upload/commit the new `index.html`, `worker.js`, and `wrangler.jsonc`.
3. Confirm the Worker has the bindings and secrets listed above.
4. Deploy the Worker and test:
   - Normal chat (should stream)
   - Agent mode (should use tools when useful)
   - Web search button
   - Memory (“Remember that …”)
   - Vision / image upload

## Important notes

- Agent mode now uses a real tool loop on the server. It is more powerful than the old 3-step plan→draft→review.
- Streaming works for both normal chat and the final answer of Agent mode.
- Image generation is still not included in this version.
- Chat history is stored in the browser + account. Explicit memories are stored in KV.

## Privacy and security

Never commit API keys, passwords or private credentials. Use Cloudflare Worker secrets.
