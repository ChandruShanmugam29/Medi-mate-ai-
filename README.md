# Medi-Mate AI — Enterprise

Voice-enabled medication management SaaS for elderly patients. Built with Next.js 14, Supabase, and Claude AI.

## Quick Start

```bash
npm install
cp .env.local.example .env.local
# Fill in your keys in .env.local
npm run dev
```

## Environment Variables

See `.env.local.example` for all required keys:
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon key
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service role key
- `ANTHROPIC_API_KEY` — Anthropic Claude API key
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY` — Web Push public key
- `VAPID_PRIVATE_KEY` — Web Push private key

## Database Setup

```bash
npx supabase init
npx supabase db push
```

Run migrations in order:
1. `001_initial_schema.sql`
2. `002_rls_policies.sql`
3. `003_indexes.sql`
4. `004_pg_cron.sql`

## Features

- **Dashboard** — Clinic-wide patient adherence overview
- **Patients** — Full patient list with search + detail panel
- **Scan & OCR** — Tesseract.js + Claude AI medicine explanation in Tamil & English
- **AI Chat** — Live Claude-powered bilingual chat assistant
- **Reminders** — Supabase Realtime + Web Push notifications
- **Analytics** — 28-day adherence heatmap, medication charts
- **Settings** — Org config, notification toggles, language preference

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| UI | React 18 + Tailwind CSS |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth (OTP) |
| AI | Anthropic Claude 3.5 |
| OCR | Tesseract.js |
| Voice | Web Speech API |
| Notifications | Web Push + Supabase Realtime |
| Hosting | Vercel |

## Folder Structure

```
src/
├── app/
│   ├── api/
│   │   ├── chat/route.ts
│   │   ├── ocr/route.ts
│   │   └── reminders/route.ts
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   └── MediMateEnterprise.jsx   ← Main app component
├── lib/
│   ├── ai/prompts.ts
│   ├── supabase/client.ts
│   ├── supabase/server.ts
│   └── voice/speech.ts
supabase/
├── migrations/
│   ├── 001_initial_schema.sql
│   ├── 002_rls_policies.sql
│   ├── 003_indexes.sql
│   └── 004_pg_cron.sql
└── functions/
    └── trigger-reminders/index.ts
```
