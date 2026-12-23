# TEA Time

A structured conversation ritual for relationships: **Thoughts, Emotions, Actions**.
React Native / Expo SDK 54 (Expo Go compatible). **Local-first** by default, with optional **Option C end-to-end encrypted sync** via Supabase.

## Run it on your iPhone (Expo Go — free)
See **SETUP.md** for SDK details.

```bash
npm install
npx expo start --clear   # scan the QR code with Expo Go on your iPhone
```

To enable optional encrypted multi-device sync, see **supabase/SETUP-SYNC.md** (copies `.env.example` → `.env`). Without env vars, the app runs strictly local-only and makes zero network requests.

## Tests
```bash
npm test
```

## Read first
- **PHILOSOPHY.md** — what this app believes, in three lengths
- **SYNC.md** — Option C E2EE sync design & implementation status
- **supabase/SETUP-SYNC.md** — step-by-step free Supabase setup & account-deletion behavior
- **GROWTH.md** — adoption strategy
- **ROADMAP.md** — future Phase 2 proposals
- **PILOT-GUIDE.md** / **WINDOWS-PILOT.md** — getting it onto phones
- **LAUNCH-GUIDE.md** — public App Store checklist

## Files
```
index.js                   CSPRNG polyfill + Expo root registration
App.js                     shell, bottom nav, persistence, recovery, app lock, sync wiring
src/theme.js               WCAG AA-verified palette, fonts, T/E/A tokens
src/ids.js                 CSPRNG UUID v4 & random bytes (no Math.random)
src/domain.js              pure logic: solo isolation, dynamic names, timer, backup validation/merge
src/content.js             46 topic prompts (4 relationship kinds, starter tier), emotion families, scaffolds
src/storage.js             AsyncStorage w/ corruption backup, draft autosave, outbox, prefs
src/recap.js               session & all open promises -> shareable plain text
src/relationships.js       partner, family, friend, coparent
src/cups.js                glaze catalog + unlock logic
src/ui.js                  accessible buttons (>=44pt), fields, T/E/A rail, emotion picker
src/sync/                  Option C E2EE sync (XChaCha20-Poly1305 + PBKDF2-SHA256 + Supabase adapter)
src/screens/Home.js        Today: draft resume, ALL open/kept promises (w/ undo), private solo prep, cups
src/screens/Session.js     guided T->E->A->Mirror->Close flow w/ full-session timer & autosave
src/screens/Records.js     Log, Detail (w/ privacy warning & vow toggle), Patterns
src/screens/People.js      relationships, E2EE sync, JSON backup export/import, app lock, privacy, delete all
src/screens/Shelf.js       cup shelf
src/screens/Why.js         philosophy statement + verified crisis/support resources
supabase/schema.sql        Postgres schema, strict RLS, SECURITY DEFINER RPCs
supabase/SETUP-SYNC.md     Supabase setup guide
tests/                     node --test unit & integration suites
```

## Install as an iPhone Home Screen Web App (PWA)

TEA Time builds as a standalone offline-capable PWA ready for **GitHub Pages** (while remaining fully compatible with Expo Go SDK 54 on iOS & Android):

```bash
# Root path build
npm run build:web

# Subpath build (e.g., https://<user>.github.io/tea-time/)
EXPO_BASE_URL=/tea-time npm run build:web
```

**On iPhone:** Open the deployed HTTPS URL in **Safari** → tap **Share** → **Add to Home Screen**.

**GitHub Pages note:**
- GitHub Pages on a free personal account requires a **public** repository (the app code itself is public; all user data and encrypted records live in local browser storage or your Supabase project). For a private repo on a free tier, deploy the `dist/` output with **Vercel**, **Netlify**, or **Cloudflare Pages** instead.
- Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` under **GitHub repo → Settings → Secrets and variables → Actions → Variables** before running `.github/workflows/deploy-pages.yml` (only the public `anon` key — never `service_role`).

## Before public App Store submission
- [ ] Replace `com.CHANGEME.teatime` in `app.json` (both places)
- [ ] Run `eas init` to fill in the `projectId`
- [ ] Fill in `eas.json` submit credentials
- [ ] Host `PRIVACY.md` and set `PRIVACY_URL` in `src/screens/People.js`
- [ ] Add your contact email to `PRIVACY.md`
- [ ] Verify Apple App Privacy labels & export compliance if sync is enabled
