This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Project rules (gym tracker)

Read `docs/PLAN.md` before starting a milestone, and `README.md` for the data conventions.

- **SDK is pinned to what App Store Expo Go supports (58).** Never upgrade the Expo SDK until the user confirms the Expo Go on their iPhone supports the new version.
- **Expo Go only.** Use only modules included in Expo Go. Anything needing a development build is out of scope.
- **Database:** `src/db/schema.ts` is the only schema definition. Workflow: edit schema → `npm run db:generate` → read the SQL (table rebuilds, no commas in index expressions) → `npm run check:db`. Never edit or regenerate a migration that has run on the phone.
- **Schema changes are additive only:** new tables, or new columns that are nullable or have a default. Never rename, drop or tighten a column. Expo Go can launch an older cached copy of the app offline against a database a newer version already migrated, and that older code must keep working.
- Write files with `File.writeSync()` (or `await file.write()`): since SDK 58 `File.write()` is async, and an un-awaited write can leave a backup incomplete.
- All reads/writes go through `src/repo/`. Screens never run SQL.
- Timestamps are unix seconds via `nowUnix()`. Weights follow `src/domain/conventions.ts`.
- No Zustand or other global store: SQLite is the single source of truth, and every edit is written immediately.
- Pure logic goes in `src/domain/` with Jest tests.
- Repo functions take the database as their first argument (`AppDb`, `src/db/types.ts`) and are tested against real SQLite via `createTestDb()` (sql.js, `src/test-utils/test-db.ts`). Don't import `@/db/client` in repo code.
- Build every in-app link with `src/routes.ts`. Expo Router's typed routes are OFF (`app.json`): on Windows its generator lists every file under `src/` as a route and breaks `tsc`.
- `useLiveQuery` only re-runs when the query's main table changes; for joins, watch every table involved.
- Done means: `npm run typecheck`, `npm run lint`, `npm test`, `npm run check:db` all pass.
- **Git:** this is a personal, public repo. Commit only with the repo-local identity configured here (check `git config --local user.email` first), never a global or workplace identity. Keep employer, client and machine-specific details out of files and commit messages.
