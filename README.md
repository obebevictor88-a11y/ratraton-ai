# RATRATON AI

RATRATON AI is a browser-based AI chat application with a Cloudflare Worker backend and Groq chat models.

## Included features

- Account registration and login (Cloudflare KV-backed)
- Groq-powered chat with Fast, Smart, Pro and Vision model selections
- Optional Tavily web search (requires a secret)
- User-requested memory saved in Cloudflare KV
- Browser speech recognition and text-to-speech where supported
- Image understanding and text extraction from supported documents
- Local browser chat history, code download and HTML preview
- A three-stage planning, execution and review agent mode

## Required Cloudflare bindings

The Worker expects these bindings configured in `wrangler.jsonc`:

- `ASSETS`: static assets binding
- `USERS`: KV namespace for accounts, sessions and saved memory
- `CHAT_LIMIT` and `AUTH_LIMIT`: rate-limit bindings

## Required Worker secrets

Set these in the Cloudflare Worker settings; do not put secret values in source code:

- `GROQ_API_KEY` (required for AI chat)
- `TAVILY_API_KEY` (optional; required when web search is enabled)
- `INVITE_CODE` (optional; if set, registration requires the matching invite code)

## Deploy

1. Keep the existing Cloudflare KV namespace and rate-limit configuration if they are already working.
2. Upload/commit `index.html`, `worker.js`, and `wrangler.jsonc` to the repository.
3. Confirm the Worker has the bindings and secrets listed above.
4. Deploy the Worker and test registration, login, chat, memory, web search and voice support.

## Important limitations

- Browser voice input/output depends on browser and device support.
- Web search works only when `TAVILY_API_KEY` is configured and the Web button is enabled.
- Image understanding is not the same as image generation. Image generation is not included in this version.
- Chat history is stored in the user's browser. Explicit saved memories are stored in the account KV namespace.
- Document uploads currently extract text for the model; this version does not create native PDF, Word or Excel files.
- Agent mode plans, drafts and reviews a response. It does not have unrestricted access to external websites, accounts, shell commands or third-party tools.

## Privacy and security

Never commit API keys, passwords or private credentials. Use Cloudflare Worker secrets. Review your privacy notice and data retention settings before making the app available to other people.
