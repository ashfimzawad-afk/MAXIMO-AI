# MAXIMO AI

A free-to-start, responsive AI chat platform for web, Android (PWA), and desktop.

## Stack
- React + TypeScript + Vite
- Cloudflare Workers API
- Gemini, OpenAI, and Groq provider adapters
- PWA-ready manifest and service worker

## Local development
1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Run `npm run dev`.

The chat UI runs locally. To use live models, deploy the Worker and configure provider API keys as Worker secrets (never put keys in frontend code).

## Worker setup
1. Install Wrangler: `npm install`.
2. Set secrets with `npx wrangler secret put GEMINI_API_KEY`, `OPENAI_API_KEY`, and/or `GROQ_API_KEY`.
3. Deploy with `npm run deploy`.

The backend accepts POST `/api/chat` with `{ provider, message, history }`. Provider keys are read only from Worker environment secrets.
