# GymForge

Schede di allenamento generate a partire dalle macchine che hai davvero nella tua palestra.

## Avvio

```bash
cp .env.example .env.local   # URL e chiave pubblica di Supabase (vedi supabase/README.md)
npm install
npm run dev
```

| Script              | Cosa fa                                   |
| ------------------- | ----------------------------------------- |
| `npm run dev`       | server di sviluppo (http://localhost:5173) |
| `npm run build`     | typecheck + build statico in `dist/`      |
| `npm run preview`   | serve `dist/` su `/gymforge/`             |
| `npm test`          | tutti i test (Vitest), RLS incluso         |
| `npm run test:rls`  | solo i test delle policy RLS (PGlite)     |
| `npm run check:rls-live` | verifica RLS sul progetto Supabase reale (chiave pubblica) |
| `npm run scan:secrets` | cerca segreti in `dist/` e nei file per git |
| `npm run gen:edge`  | rigenera i dati del catalogo per la Edge Function |
| `npm run check:edge` | type-check della Edge Function con Deno  |
| `npm run lint`      | lint (oxlint)                             |

## Struttura

```
src/
  app/          router (HashRouter, per GitHub Pages) e config di navigazione
  components/   ui/ (componenti base) · layout/ (shell, nav, AI Coach FAB)
  features/     gym · workout · coach · auth (logica per dominio)
  data/         catalogo macchinari
  lib/          utility (localStorage sicuro, cn)
  pages/        una pagina per rotta
supabase/       migration SQL + Edge Functions
public/images/machines/   foto locali dei macchinari
```

## Deploy su GitHub Pages

Il workflow `.github/workflows/deploy.yml` a ogni push su `main` esegue: `npm ci`, `npm audit`, lint,
test (RLS inclusi), type-check della Edge Function, build, scansione segreti, controllo CSP; se tutto
passa pubblica `dist/` su Pages. Sulle pull request esegue gli stessi controlli senza pubblicare.

Configurazione una tantum su GitHub:
1. *Settings → Pages → Build and deployment → Source:* **GitHub Actions**.
2. *Settings → Secrets and variables → Actions → **Variables*** (non Secrets: sono valori pubblici):
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (chiave publishable). Senza, l'app va online in modalità ospite.
3. Su Supabase: `ALLOWED_ORIGINS=https://<utente>.github.io` (segreto della funzione) e, in
   *Authentication → URL Configuration*, Site URL / Redirect URL `https://<utente>.github.io/<repo>/`.

Il base path (`/<repo>/`) viene ricavato dal nome del repository.

## Sicurezza

- Nel frontend solo variabili `VITE_*` pubbliche (URL e anon key di Supabase). Le chiavi private stanno solo nei segreti delle Edge Function (`supabase secrets set`).
- I file `.env*` sono ignorati da git, tranne `.env.example`.
- Nel build di produzione viene iniettata una Content-Security-Policy restrittiva (vedi `vite.config.ts`).
- La build fallisce se una variabile `VITE_*` sembra un segreto; il client rifiuta chiavi `service_role` / `sb_secret_`.
- Database: RLS strict su ogni tabella, nessun accesso anonimo. Dettagli e setup in `supabase/README.md`.
- Senza configurazione Supabase l'app funziona in modalità ospite (solo `localStorage`).
- AI: Edge Function con JWT obbligatorio, CORS in allowlist, Zod, rate limit per utente e difese da prompt injection (`supabase/README.md`).
- CI: Actions fissate a SHA, permessi minimi, `npm ci --ignore-scripts`, Dependabot per npm e Actions.
- Limite noto: GitHub Pages non permette header HTTP personalizzati, quindi niente `frame-ancestors`
  (protezione dal clickjacking) né altri header: la CSP è solo in `<meta>`.
