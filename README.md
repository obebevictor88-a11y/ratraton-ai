# RATRATON AI

**[Open RATRATON](https://ratraton-ai.obebevictor88.workers.dev/)**

RATRATON is a free AI assistant built by Victor. Chat, make pictures and short videos, run code, and create PDF and Word files on your phone.

---

# RATRATON AI (Power Upgrade 2)

## New in this version

- **Image generation** (Flux via Together or OpenRouter)
  - Menu → 🎨 Generate image
  - Agent can also call `generate_image` tool automatically
- **Multi-provider fallback**
  - Primary: Groq
  - Fallback: OpenRouter (if `OPENROUTER_API_KEY` is set)
- Higher daily limit (150)
- Images are shown safely in chat

## Required secrets (Cloudflare Worker)

| Secret | Required? | Purpose |
|--------|-----------|---------|
| `GROQ_API_KEY` | Yes (or OpenRouter) | Main chat models |
| `TAVILY_API_KEY` | Recommended | Web search + Agent search |
| `GEMINI_API_KEY` | Optional | Backup chat models |
| `TOGETHER_API_KEY` | For best images | Flux image generation |
| `OPENROUTER_API_KEY` | Optional | Chat fallback + alternative images |
| `INVITE_CODE` | Optional | Restrict registration |
| `OWNER` | Optional | Admin for Friends ban |

Get free/cheap keys:
- Together: https://api.together.xyz (Flux Schnell)
- OpenRouter: https://openrouter.ai

## Deploy

1. Commit `worker.js`, `research.js` and `.assetsignore` together.
2. Add the secrets above in Cloudflare Worker settings.
3. Deploy and test:
   - Normal streaming chat
   - Agent mode (can now generate images too)
   - Menu → 🎨 Generate image
   - Web search

## Tests

`node test/worker.test.mjs` and `node --test test/research.test.mjs` (Node 22.12 or newer). No keys or internet needed: AI and search are faked.

## Features summary

- Streaming replies
- Real tool-using Agent (web_search, calculator, remember, generate_image)
- Multi-provider (Groq → OpenRouter)
- Image generation (Flux)
- Vision, Coding, Pro, Fast, Smart models
- Memory, Friends, voice, document text extraction
