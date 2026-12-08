# The 2026 Jury

> **Three AI Judges. One brutally honest 2026 Year in Review.**  
> Built for **Netlify Unwrapped — Week 2** (*Year in review* theme).

## What it does
Feed in your **GitHub username**, **Netlify deploy history** (read-only token, never stored), or **2026 highlights**. **The 2026 Jury** runs three distinct AI judges in parallel and generates an interactive 6-slide Wrapped deck with a permanent share link (`/r/:slug`), live community voting, and a downloadable PNG awards card:

- **Claude (`claude-sonnet-5-5`) — *The Empathetic Mentor***: surfaces your hidden craft, resilience, and underrated wins.
- **GPT (`gpt-6-luna`) — *The Brutal Roast Critic***: delivers a sharp, affectionate roast of your 2026 dev habits.
- **Gemini (`gemini-3.8-flash`) — *The 2027 Oracle***: crowns your Builder Archetype and makes 3 bold predictions for 2027.

## Netlify Primitives Used
1. **Netlify AI Gateway** (`netlify/functions/review.ts`): Calls Anthropic (`@anthropic-ai/sdk`), OpenAI (`openai`), and Google Gemini (`@google/genai`) in parallel using zero-config official SDKs with gateway-injected credentials—no manual provider API keys required.
2. **Netlify Database** (`@netlify/database` + `netlify/database/migrations/`): Managed Postgres storing every generated 2026 Jury dossier (`reviews`), community votes (`votes`), seeded instant demo decks, and the live **Community Judge Leaderboard**—with automatic migrations on deploy and isolated database branches for Deploy Previews.

## Local Development
```bash
npm install
npm run dev
```
> Note: Netlify AI Gateway requires at least one production deploy (`netlify deploy --prod`) on a credit-based Netlify plan to activate credentials.
