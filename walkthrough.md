# Security Summary

- **Exposed Firebase Client Config in Git Repository** — **Fixed (Source & Tracking)** / **Needs Follow-Up (Git History & Key Restriction)**
  - `firebase-applet-config.json` previously lived outside `.gitignore` and was statically imported by `src/lib/firebase.ts`, causing the project's Firebase Web API key and project identifiers to be tracked into public GitHub repositories.
  - Added `firebase-applet-config.json` to `.gitignore` so future commits and GitHub pushes exclude local credential config files while keeping AI Studio preview functional locally.
  - Replaced the hard static import in `src/lib/firebase.ts` with `resolveFirebaseConfig()` in `src/lib/firebaseConfig.ts`, prioritizing `VITE_FIREBASE_*` environment variables (and `.github/workflows/deploy.yml` repository secrets) and falling back to an optional `import.meta.glob` check only when `firebase-applet-config.json` exists on disk.
  - Guarded `db`, `auth`, `testFirestoreConnection()`, and all `src/lib/gameStats.ts` operations (`fetchTopGameStats`, `fetchSingleGameStat`, `fetchAllGameStatsPaginated`, `recordGlobalPlay`, `toggleGlobalLike`) so static builds without `VITE_FIREBASE_*` secrets gracefully fall back to local and baseline stats without runtime failures.
  - **External Follow-Up Required**: Because the previous key was already committed to GitHub, purge `firebase-applet-config.json` from prior Git commit history (`git filter-repo` or fresh branch push) and rotate or restrict the key in Google Cloud / Firebase Console (HTTP referrer restrictions for your domain and API restrictions limited strictly to required Firebase APIs).

### Safeguards Verified
- **Repository Secret Scan**: Scanned source, config, workflow, and environment template files; no literal Google/Firebase keys, private keys, or access tokens remain outside the gitignored local `firebase-applet-config.json`.
- **Dependency Audit**: Ran `bun audit` across 349 resolved packages with 0 known vulnerabilities.
- **Firestore Access Rules & Validation**: Confirmed `firestore.rules` scopes public read/write strictly to `gameStats/{gameId}` with field-set validation (`gameId`, `plays`, `likes`, `score`, `updatedAt`), integer bounds, and anti-counter-inflation checks, while denying all other paths by default.

## PoC Verification

1. **Environment Resolution & Missing-Config Fallback (`node:test`)**
   - Ran `npx --yes tsx --test src/lib/firebaseConfig.test.ts` verifying three cases:
     - `VITE_FIREBASE_*` environment variables override local module config cleanly.
     - Local config fallback loads only when `firebase-applet-config.json` exists on disk and env vars are unset.
     - Returning `null` when both env vars and local config are absent (simulating a public GitHub Actions build with no secrets configured), leaving `isFirebaseConfigured = false` and `db = null`.
2. **Clean Repo Static Build Check (Without `firebase-applet-config.json`)**
   - Verified `npx tsc --noEmit` and a clean `vite build` without `firebase-applet-config.json` present both succeed without bundler or missing-module errors, and confirmed zero Firebase API key strings exist in the unconfigured `dist/` output.
3. **Live App Verification in Preview**
   - Verified the running app at `http://localhost:3000` loads the Home page and leaderboard cleanly with 0 console errors.
