# Md. Ibrahim's CAREERSPACE

Bilingual (**Bengali & English**) executive portfolio, interactive Curriculum Vitae, and **24/7 AI Customer Care & Voice Callback** web application for **Md. Ibrahim** (Computer Science & Technology student at National Polytechnic College, Founder of **RNI Graphics**, and IT & Digital Operations Specialist).

## Highlights

- **Bilingual Executive Portfolio & Interactive CV**: Seamless Bengali (`বাংলা`) and English switching, light/dark modes, inline A4 PDF CV preview, printable resume export, and verified social/agency showcase.
- **24/7 Live Chat & Human-Like Voice Call Support**: Bilingual conversational concierge powered by Gemini with natural Bengali & English voice call support.
- **Dedicated 24/7 Callback Hotline Integration**: Visitors can request an instant callback from the app's dedicated 24/7 desk (`+8809611525249`) with optional Twilio voice webhook bridging.
- **Meeting Scheduler & Owner Studio**: One-click WhatsApp/Email consultation booking and protected Owner Studio editing panel.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Motion, Lucide Icons
- **Backend**: Node.js, Express, `@google/genai`, optional Twilio Voice/TwiML bridge

## Local Development

1. Copy `.env.example` to `.env` and add your `GEMINI_API_KEY` (and optional Twilio voice credentials if using outbound PSTN/GSM ringing):

   ```bash
   cp .env.example .env
   ```

2. Install dependencies and start the development server on port `3000`:

   ```bash
   npm install
   npm run dev
   ```

3. Run type checking, unit tests, and production build:

   ```bash
   npm run lint
   npx --yes tsx --test src/utils/portfolioLogic.test.ts src/utils/serviceBookingLogic.test.ts
   npm run build
   ```

## GitHub Pages Deployment (100% Static Web Ready)

This repository is configured to work on **GitHub Pages** without white screens or 404 errors under any GitHub Pages setting:

- **Option A — GitHub Actions (Recommended)**: Push to `main`/`master` and choose **Settings → Pages → Build and deployment → Source → GitHub Actions**. `.github/workflows/deploy.yml` runs lint, unit tests, builds `dist/`, preserves the SPA `404.html` redirect & `.nojekyll`, and deploys automatically.
- **Option B — Deploy from a branch (`main` → `/docs` or `/ (root)`)**: Pre-built production assets are mirrored in `docs/`, and root `index.html` automatically forwards raw `.github.io` root requests to `./docs/` so the site renders even if GitHub Pages is pointed at `main / (root)`.

> **Direct WhatsApp & Automatic Receipt Delivery**: Service advance bookings (bKash / Nagad Send Money to `01752736311`) and meeting requests automatically format a verified confirmation directly to `+8801752736311` on WhatsApp and generate an instant on-screen & downloadable A4 PDF receipt (works 100% on static GitHub Pages too).
