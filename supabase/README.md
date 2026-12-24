# Supabase · setup

## 1. Applica lo schema

**Opzione A, dashboard:** *SQL Editor → New query*, incolla ed esegui **in ordine**:
1. `migrations/20261224150000_init.sql` (tabelle e RLS)
2. `migrations/20261224160000_ai_rate_limit.sql` (rate limit AI)

**Opzione B, CLI:**
```bash
npx supabase login
npx supabase link --project-ref <ref-del-progetto>
npx supabase db push
```

Poi verifica dal tuo computer che un client anonimo non possa fare nulla:
```bash
npm run check:rls-live
```

## 2. Impostazioni Auth (Dashboard → Authentication)

| Dove | Valore |
| --- | --- |
| URL Configuration → Site URL | `https://<utente>.github.io/gymforge/` |
| URL Configuration → Redirect URLs | `http://localhost:5173/` e `https://<utente>.github.io/gymforge/` (senza `#`) |
| Sign In / Providers → Email | attivo, **Confirm email: ON** |
| Sign In / Providers → Email → Password | lunghezza minima 8, requisito lettere e numeri |
| Attack Protection | CAPTCHA consigliato se apri le registrazioni al pubblico |

L'app usa solo **email e password** (nessun provider OAuth).

### Email di conferma
Il servizio email integrato di Supabase è pensato per i test: invia solo agli indirizzi dei membri
del progetto e con un limite orario molto basso. Agli altri indirizzi Supabase risponde
`email_address_not_authorized`, e l'app mostra "non possiamo inviare email a questo indirizzo".
Per aprire le registrazioni a tutti configura un SMTP tuo in *Authentication → Emails → SMTP Settings*
(Resend, Brevo, Postmark… hanno piani gratuiti).

## 3. Edge Function `ai` (generatore + AI Coach)

```bash
npx supabase login
npx supabase link --project-ref <ref-del-progetto>

# Segreti (solo lato server, mai nel frontend né in git)
npx supabase secrets set NVIDIA_API_KEY=nvapi-...
npx supabase secrets list   # controlla che NVIDIA_API_KEY ci sia (il valore non viene mostrato)

npx supabase functions deploy ai
npm run check:rls-live      # deve dare 401 senza token e nessun CORS per origini estranee
```

| Segreto | Obbligatorio | Default |
| --- | --- | --- |
| `NVIDIA_API_KEY` | sì (oppure `OPENROUTER_API_KEY`) | — |
| `ALLOWED_ORIGINS` | no | `https://simone2304.github.io` è sempre ammessa; aggiungi qui altre origini (solo schema + host, senza `/gymforge/`) |
| `NVIDIA_MODEL` (o `AI_MODEL`) | no | `nvidia/nemotron-3.5-lightning-30b-a3b` |
| `NVIDIA_BASE_URL` (o `AI_BASE_URL`) | no | `https://integrate.api.nvidia.com/v1` (la funzione aggiunge `/chat/completions`) |
| `AI_CHAT_PER_HOUR` / `AI_GENERATE_PER_HOUR` | no | 20 / 6 per utente |
| `AI_PER_DAY` / `AI_GLOBAL_PER_HOUR` | no | 60 per utente / 300 totali |
| `ALLOW_LOCALHOST` | no | `true` (metti `false` quando sei in produzione) |

`SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` vengono iniettati da Supabase
nella funzione: la service role serve solo a chiamare `consume_ai_quota` e non esce mai dal server.

**Protezioni della funzione** (`functions/_shared/handler.ts`, coperte da test):
- CORS con allowlist (mai `*`); le origini non ammesse ricevono 403 prima di qualsiasi lavoro.
- JWT obbligatorio, verificato con Supabase Auth (`auth.getUser`): utenti anonimi e token falsi ricevono 401.
- Body ≤ 16 KB (contando i byte veri); input validato con Zod `strictObject` (nessun campo extra, ruolo `system` vietato).
- Chat: massimo 12 messaggi, 1000 caratteri ciascuno, 6000 in totale. Generatore: **nessun testo libero**, solo parametri enumerati e id di attrezzi.
- Rate limit atomico per utente, per tipo, giornaliero e globale (`consume_ai_quota`, con lock per utente).
- Prompt injection: istruzioni solo nel messaggio di sistema; attrezzi ricostruiti lato server da id validati;
  token speciali e caratteri invisibili rimossi; tentativi evidenti bloccati senza chiamare il modello.
- Output: la scheda AI può contenere solo id di esercizi ammessi, con numeri nei limiti, e viene ri-validata dal client;
  la chat è ripulita da HTML e link e resa senza HTML grezzo (`react-markdown` senza `rehype-raw`).
- Errori generici verso il client; nei log nessun contenuto dell'utente né chiavi.

## 4. Modello di sicurezza

- RLS **abilitato e forzato** su `profiles`, `gyms`, `gym_equipment`, `workouts`, `exercise_logs`: ogni policy è
  `auth.uid() = user_id`, solo per il ruolo `authenticated`.
- Il ruolo `anon` non ha alcun privilegio sulle tabelle, nemmeno in lettura.
- `user_id` è impostato dal DB (`default auth.uid()`), il client non lo invia mai.
- FK composta `(gym_id, user_id)`: non si possono agganciare attrezzi o schede alla palestra di un altro.
- `exercise_logs` (progressi, una riga per serie): solo `select`, `insert`, `delete` sulle proprie righe;
  nessun `update` (né privilegio né policy). Vincoli su id esercizio, testi (niente `<>`/caratteri di controllo),
  carico 0–1000 kg, rep 1–1000, secondi 1–3600, data non futura.
- Limiti anti-abuso: 10 palestre e 200 schede per utente, 400 attrezzi per palestra, 5000 serie registrate per utente, scheda ≤ 64 KB.
- Le funzioni trigger non sono invocabili via API; `handle_new_user` è `SECURITY DEFINER` con `search_path` vuoto.

## Test

`npm run test:rls` applica le migration a un Postgres reale in memoria (PGlite), con uno stub di
`auth.uid()` e dei grant di default di Supabase, poi verifica che:
anon non legge né scrive nulla; l'utente B non vede, modifica, elimina o sovrascrive (upsert) i dati di A;
non può inserire record a nome di A né agganciarsi alla sua palestra; vincoli e limiti reggono;
eliminando l'account si eliminano tutti i dati.
