# GymForge

**Workout plans built around the machines your gym actually has.**

🔗 **Live demo:** [simone2304.github.io/gymforge](https://simone2304.github.io/gymforge/)

> ⚠️ **Heads-up: this is a vibe-coded, "AI slop" project built purely for fun.**
> It's a personal experiment in building an app together with AI tools. It is **not** a commercial
> product, and it is **not** a professional coaching, medical or physiotherapy tool. Use the workouts
> and tips at your own risk, and ask a qualified trainer when in doubt.

GymForge is a mobile-first, dark-mode web app for people who train in a real gym. You pick the machines
and equipment your gym has from a visual catalog. GymForge then builds training plans that use **only
that equipment**, so you never get a program that needs a cable station or a leg press you don't have.

The app is in Italian.

## Features

### Equipment catalog
- **164 machines and pieces of equipment** from brands common in Italian gyms:
  - Technogym, Panatta, Matrix, Life Fitness, Cybex, Hammer Strength and Body-Solid;
  - plus generic equipment found almost everywhere.
- **Categories:** selectorized and plate-loaded machines, cables, free weights, racks & benches,
  bodyweight and functional gear.
- **Core / abs equipment:**
  - abdominal crunch machines (Technogym, Panatta, Matrix, Life Fitness, Cybex, generic);
  - rotary torso;
  - captain's chair;
  - decline ab bench;
  - ab wheel.
- **Search and filters** by name, brand, muscle group and category.
- Every item has an indicative photo (see [Credits](#credits--attribution)). Images are lazy-loaded,
  and a clean placeholder appears if one fails to load.

### My Gym
- Select what is in your gym, or start from a one-tap set of basics.
- Save **up to 10 gyms** (home, office, holiday gym…) and switch between them. This works in both
  guest mode and with an account.

### Workout generator
- **Options:**
  - an optional **plan name** (if you leave it empty, a name based on the split is used);
  - split: full body, upper/lower, push/pull/legs, or a custom session on the muscle groups you pick;
  - days per week;
  - level (beginner / intermediate / advanced);
  - goal (strength / hypertrophy / endurance);
  - session length.
- **Advanced section** (collapsible): set an **exact number of exercises per session** (3–10) instead
  of letting the session length decide.
- **Two engines:**
  - a **local generator**, which is instant and works offline;
  - an **AI generator** (signed-in users only), which uses an open-source LLM through a Supabase Edge
    Function.
- AI output is validated and filtered on both the server and the client. A plan can only contain
  exercises your equipment allows, and each day respects the chosen split (e.g. no leg exercises on
  a "Push" day).
- The library has **81 exercises** (20 for core / abs). Every selectorized or plate-loaded machine also
  counts as its own exercise.

### Manual workout builder
- Create a plan **without AI**, from the Home page or from "My workouts".
- Give it a name and an optional note, then add up to 6 days and rename or remove them.
- Pick exercises from **your gym** or the **full catalog**, with search and a muscle-group filter.
- Set sets, reps and rest for each exercise, then reorder (move up/down) or remove exercises.
- **Edit** any saved plan later, whether it was generated or built by hand.

### Workout view & exercise guides
- A day-by-day plan with sets × reps, rest time and an estimated session length.
- A **"Come si fa" (how-to) button** on every exercise opens a sheet with:
  - start and end position photos that alternate like a GIF (with a pause button);
  - a short written cue on posture and execution;
  - a **YouTube search button**. It opens a search for brand + machine name + "esecuzione". There are
    no embedded videos.

### Progress tracking
- Log every set straight from a saved workout:
  - **weight in kg × reps** for machines and free weights;
  - **reps**, with optional extra load, for bodyweight exercises (pull-ups, dips, crunches…);
  - **seconds** for timed holds (plank, side plank, hollow body…);
  - an optional short note. The date is recorded automatically.
- Each exercise shows **what to beat**, e.g. "Ultima volta · 21 dic: 60 kg × 9", plus today's sets.
- A **history sheet** for each exercise:
  - a small SVG trend chart (best set per session);
  - a chronological list grouped by day, where any set can be deleted.
- A **Progress page** lists every exercise you've logged, with its last value and a sparkline.

### Rest timer
- A floating timer with presets (30 s, 1, 1:30, 2 and 3 min), ±15 s adjustments, pause and reset.
- Tap the rest time of any exercise to start the timer with exactly that duration.
- When the rest is over:
  - a soft three-note chime, generated with the **Web Audio API** (no audio files, works offline);
  - vibration on supported devices;
  - a visual cue.
- A **mute toggle** is remembered on the device. Audio is unlocked on the first tap, as iOS Safari
  requires.

### AI Coach
- A floating chat assistant that knows your gym's equipment. Ask it for an alternative when a machine
  is busy, or for advice on sets, reps and technique.
- Available to signed-in users. Replies are rendered as plain Markdown, with no raw HTML.

### Accounts & persistence
- **Guest mode:** everything except the AI features works without signing up. Data is saved in
  `localStorage` on your device.
- **Account:** sign up with email and password (Supabase Auth), with email confirmation, password reset
  and password change.
- **Sync** for signed-in users: gyms, workouts and progress logs sync across devices. It works offline
  first, retries when you're back online, and merges your guest data on first login.
- Signing out removes the account's data from the device.

### Not implemented
- **No PWA:** there is no web manifest, no service worker and no install prompt. The app is a regular
  website. It is mobile-friendly, but it doesn't work offline after a reload.
- **No in-app account deletion.**

## Tech stack

| Area | Tools |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, React Router (hash routing), lucide-react |
| Validation | Zod (user input, `localStorage`, API payloads and AI output) |
| Backend | Supabase: Auth, Postgres with Row Level Security, Edge Functions (Deno) |
| AI | Open model (NVIDIA Nemotron 3.5 Lightning) via NVIDIA NIM's OpenAI-compatible API, called only from the Edge Function. OpenRouter can be configured instead |
| AI rendering | `react-markdown`, with raw HTML, links and images disabled |
| Testing | Vitest. RLS policies are tested against real Postgres (PGlite) |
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
| `npm run check:media` | check that every exercise image URL is reachable |
| `npm run gen:edge` | regenerate the catalog data used by the Edge Function |

## Project structure

```
src/
  app/          routing and navigation
  components/   UI primitives and layout (shell, nav, sheets, AI Coach button)
  data/         machine catalog, exercise library, exercise images and guides
  features/     gym · workout · progress · ai · coach · timer · auth · sync
  pages/        one component per route
supabase/
  migrations/   database schema, RLS policies, AI rate limiting, progress logs
  functions/    "ai" Edge Function (generator + coach) and shared modules
  tests/        RLS and quota tests
scripts/        secret scanning, live RLS checks, media checks, code generation
```

## Deployment

Every push to `main` runs the GitHub Actions workflow:
1. Installs the exact lockfile with install scripts disabled.
2. Runs `npm audit`, lint, all tests and the Edge Function type-check.
3. Builds the app, scans the output for secrets and checks the CSP.
4. If every step passes, publishes `dist/` to GitHub Pages.

The public Supabase values come from repository **Variables** (`VITE_SUPABASE_URL`,
`VITE_SUPABASE_ANON_KEY`). Database migrations and the Edge Function are deployed separately with the
Supabase CLI.

## Security

- **Keys:** only public values reach the browser. The AI provider key and Supabase's service role key
  exist only as Edge Function secrets. The build fails if a `VITE_*` variable looks like a secret.
- **Database:**
  - Row Level Security is enabled and forced on every table (`profiles`, `gyms`, `gym_equipment`,
    `workouts`, `exercise_logs`). Users can only access their own rows, and anonymous users have no
    table access.
  - Progress logs can only be read, inserted and deleted, never updated.
  - Check constraints and per-user row limits protect against abuse.
- **AI Edge Function:**
  - requires a valid user session;
  - allows only listed origins (CORS);
  - validates every request with Zod and caps message size and count;
  - applies per-user hourly and daily limits;
  - defends against prompt injection.
- **AI output:** never rendered as HTML. Generated plans are checked against the user's own equipment.
- **Frontend:**
  - a strict Content Security Policy;
  - no `dangerouslySetInnerHTML` or `eval`;
  - only `https://` or local image URLs are accepted;
  - external links open with `noopener noreferrer`.
- **Known limitation:** GitHub Pages can't set custom HTTP headers, so the CSP is delivered via
  `<meta>` and there is no `frame-ancestors` protection.

## Credits & Attribution

- **Exercise images:** [free-exercise-db](https://github.com/yuhonas/free-exercise-db) by
  [yuhonas](https://github.com/yuhonas), released into the public domain
  ([Unlicense](https://github.com/yuhonas/free-exercise-db/blob/main/LICENSE)).
  - Images are loaded from a pinned commit through the [jsDelivr](https://www.jsdelivr.com/) CDN.
  - Photos show the closest matching movement, so they are **indicative**. They are not pictures of the
    specific branded machine.
- **Videos (YouTube):** GymForge **doesn't reference any specific YouTube channel or video**, and it
  embeds nothing. The "Guarda i video su YouTube" button opens a regular YouTube search
  (`youtube.com/results?search_query=…`) for the brand, machine name and "esecuzione". Credit for any
  video you watch goes to its creator on YouTube.
- **Exercise cues:** the short Italian execution tips were written for this project. They are general
  guidance, not professional advice.
- **AI model:** NVIDIA Nemotron 3.5 Lightning, served through [NVIDIA NIM](https://build.nvidia.com/).
- **Icons:** [Lucide](https://lucide.dev/) (ISC license).
- **Brands:** machine names and brands (Technogym, Panatta, Matrix, Life Fitness, Cybex, Hammer
  Strength, Body-Solid) belong to their respective owners. They are used only to describe equipment.
  This project is not affiliated with or endorsed by any of them.

## Disclaimer

GymForge is a hobby project. It gives general fitness guidance and is not a substitute for a qualified
coach, physiotherapist or medical advice.
