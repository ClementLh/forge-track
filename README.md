# ForgeTrack

Local-first personal training tracker for a hybrid strength + CrossFit routine.

## Open ForgeTrack on your phone

**[Launch ForgeTrack](https://clementlh.github.io/forge-track/)**

Open this link from your phone's browser. To install it like an app:
- **Android (Chrome):** open the link, then use the browser menu and choose **Install app** or **Add to Home screen**.
- **iPhone (Safari):** open the link, tap **Share**, then **Add to Home Screen**.

Your training data stays in the browser on the device where you enter it. It is not automatically synchronized between your phone and computer; use the app's backup/export and restore/import features to transfer it.

## Requirements
- Node.js 20.19+ or 22.12+ (LTS recommended)
- npm (included with Node.js)
- IntelliJ IDEA with JavaScript and TypeScript support

## Run locally
1. Open this repository in IntelliJ IDEA.
2. Open the integrated terminal in the project root.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open the local URL printed by Vite (normally http://localhost:5173).

## User guide
See [docs/using-forgetrack.md](docs/using-forgetrack.md) for the calendar/programme distinction, workout logging, ChatGPT proposal import and a recommended first two-week routine.

## Publish and install on mobile
See [docs/deploy-mobile.md](docs/deploy-mobile.md) for the GitHub Pages publication and mobile installation procedure. The tracked application source uses neutral defaults; personal training data belongs only in each user's local browser storage and private backups.

## Commands
- `npm run dev` — start the development server
- `npm run typecheck` — run strict TypeScript checks
- `npm test` — run the unit test suite once
- `npm run test:watch` — run tests in watch mode
- `npm run build` — type-check and create the production build
- `npm run preview` — preview the production build

## Current features
- Editable weekly programme with configurable days, exercises, sets, rep ranges and rest periods.
- Monthly calendar: recorded workouts appear on their completion dates; upcoming sessions are projected from the current weekly programme.
- Coach programme import with per-day preview and selective approval.
- Workout logging with load, reps, RIR, completed sets, notes and previous performance.
- Automatic active-session draft saving and recovery after reopening the app.
- Explainable double-progression suggestions; no automatic programme mutation.
- Exercise rest timer with pause, resume and completion state.
- Structured CrossFit WOD logging: duration, score, intensity, fatigue, soreness, muscle groups and pain flag.
- Recovery warnings after demanding WODs; pain is treated as a separate warning.
- Strength references, estimated 1RM trends and target working loads.
- Bodyweight and circumference tracking with weight/waist trend charts.
- Workout history with session details and training volume summaries.
- Weekly coaching report as readable text and versioned JSON for manual ChatGPT exchange.
- Full local JSON backup and validated restore, including the customized weekly programme and active workout draft.
- IndexedDB persistence through Dexie. No API key, paid service or mandatory remote database.

## Data and privacy
ForgeTrack is local-first. Workouts, maxes, body measurements, active drafts and the editable programme are stored in the current browser on the current device. The app does not send this information to a ForgeTrack server and has no account system, remote database or analytics SDK. The public website serves the application code only; it does not expose another visitor's browser storage.

A backup JSON contains personal information and must remain private. Never commit it to GitHub or upload it to the public repository. Data is not automatically synchronized between devices; use the built-in export and restore functions. If you manually attach a report or backup to ChatGPT, that file is shared with ChatGPT in that conversation.

GitHub Pages websites are public. This repository's published `main` branch has a sanitized history that no longer contains the original development commit chain. Never commit personal training data, local database files or backup JSON to this repository.

## Quality checks
Automatic CI triggers are disabled to avoid email notifications. A manual validation workflow remains available for dependency audit, strict TypeScript checks, unit tests and a production build. A separate Pages workflow builds and deploys the public app.

Unit tests cover strength calculations, progression recommendations, recovery warnings, coaching reports, programme proposal validation, backup/restore and active workout draft persistence.

## Foundation
React + TypeScript + Vite + PWA plugin + Dexie + Vitest.
