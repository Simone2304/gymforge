# GymForge

**Workout plans built around the machines your gym actually has.**

🔗 **Live demo:** [simone2304.github.io/gymforge](https://simone2304.github.io/gymforge/)

GymForge is a mobile-first web app for people who train in a real gym. You pick the machines and
equipment available in your gym from a visual catalog, and GymForge creates training plans that use
**only that equipment**. No more programs built around a cable station or a leg press you don't have.

## Features

- **Real machine catalog** — 159 machines and pieces of equipment from 8 manufacturers.
  - Categories: selectorized and plate-loaded machines, cables, free weights, racks & benches,
    bodyweight and functional.
  - Search, filters, and photos where available.
- **Your gym, your setup** — choose what is in your gym, with a one-tap starter set. You can save up
  to 10 gyms (home, office, holiday gym) and switch between them.
- **Workout generator** — choose a split, days per week, level, goal and session length. You get a
  structured plan with sets, reps and rest times.
  - Splits: full body, upper/lower, push/pull/legs, or a custom session focused on the muscles you pick.
  - The **local generator** works instantly and offline.
  - The **AI generator** uses an open-source LLM. Everything it returns is validated, so the plan can
    only contain exercises you can do with your equipment.
- **AI Coach** — a floating chat assistant that knows your gym's equipment. Ask it for an
  alternative when a machine is busy, or for advice on sets, reps and technique.
- **Rest timer** — a small floating timer for rest between sets while you follow a plan.
  - Quick presets from 30 s to 3 min, ±15 s adjustments, pause and reset.
  - Tap any exercise's rest time to start the timer with exactly that duration.
  - When the time is up: a soft chime, a vibration on supported devices and a visual cue.
- **Guest mode or account** — everything works without signing up, with data saved on your device.
  Sign in with email and password to sync gyms and plans across devices.

## Tech stack

| Area | Tools |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, React Router (hash routing), lucide-react |
| Validation | Zod (user input, local storage, API payloads and AI output) |
| Backend | Supabase: Auth, Postgres with Row Level Security, Edge Functions (Deno) |
| AI | Open model (NVIDIA Nemotron 3.5 Lightning) through NVIDIA NIM's OpenAI-compatible API, called only from the Edge Function |
| AI rendering | `react-markdown` with raw HTML, links and images disabled |
| Testing | Vitest; RLS policies tested against real Postgres with PGlite |
| CI/CD | GitHub Actions → GitHub Pages |

## Getting started

```bash
cp .env.example .env.local   # add your Supabase URL and publishable key (optional)
npm install
npm run dev                  # http://localhost:5173
```

Without Supabase settings the app runs in guest-only mode. To set up the database, auth and the AI
function, see [`supabase/README.md`](supabase/README.md).

| Script | What it does |
| --- | --- |
| `npm run dev` | development server |
| `npm run build` | type-check + production build in `dist/` |
| `npm run preview` | serve the production build |
| `npm test` | all tests (including RLS and Edge Function tests) |
| `npm run lint` | lint with oxlint |
| `npm run scan:secrets` | look for leaked secrets in `dist/` and in tracked files |
| `npm run check:rls-live` | probe the live Supabase project with the public key |
| `npm run check:edge` | type-check the Edge Function with Deno |
| `npm run gen:edge` | regenerate the catalog data used by the Edge Function |

## Project structure

```
src/
  app/          routing and navigation
  components/   UI primitives and layout (shell, nav, AI Coach button)
  data/         machine catalog and exercise library
  features/     gym · workout · ai · coach · timer · auth · sync
  pages/        one component per route
supabase/
  migrations/   database schema, RLS policies, AI rate limiting
  functions/    "ai" Edge Function (generator + coach) and shared modules
  tests/        RLS and quota tests
scripts/        secret scanning, live RLS checks, code generation
```

## Deployment

Every push to `main` runs the GitHub Actions workflow:
1. Installs the exact lockfile with install scripts disabled.
2. Runs `npm audit`, lint, all tests and the Edge Function type-check.
3. Builds the app, scans the output for secrets and checks the CSP.
4. If every step passes, publishes `dist/` to GitHub Pages.

The public Supabase values come from repository **Variables** (`VITE_SUPABASE_URL`,
`VITE_SUPABASE_ANON_KEY`).

## Security

- **Keys:** only public values reach the browser. The AI provider key and Supabase's service role key
  exist only as Edge Function secrets. The build fails if a `VITE_*` variable looks like a secret.
- **Database:** Row Level Security is enabled and forced on every table. Users can only read and write
  their own rows, and anonymous users have no table access.
- **AI Edge Function:**
  - requires a valid user session;
  - allows only listed origins (CORS);
  - validates every request with Zod and caps message size and count;
  - applies per-user hourly and daily limits;
  - defends against prompt injection.
- **AI output:** never rendered as HTML. Generated plans are checked against the user's own equipment.
- **Frontend:** strict Content Security Policy; no `dangerouslySetInnerHTML` or `eval`; image URLs are
  validated.
- **Known limitation:** GitHub Pages can't set custom HTTP headers, so the CSP is delivered via
  `<meta>` and there is no `frame-ancestors` protection.

## Disclaimer

GymForge gives general fitness guidance and is not a substitute for a qualified coach or medical advice.
Machine names and brands belong to their respective owners and are used only to describe equipment.
