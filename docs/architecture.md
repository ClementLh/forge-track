# ForgeTrack — Technical Architecture

## 1. Architecture principles

- Local-first and offline-capable after the first successful load.
- No mandatory backend, paid API, analytics or telemetry.
- Domain logic independent from the UI and persistence.
- Versioned and validated JSON import/export contracts.
- Completed workout records are preserved when the programme changes.
- Deterministic, explainable progression and recovery rules.

## 2. Stack

| Concern | Technology |
|---|---|
| UI | React + TypeScript |
| Build tooling | Vite |
| PWA | Vite PWA plugin |
| Local persistence | IndexedDB via Dexie |
| Unit tests | Vitest |
| Icons | Lucide React |

## 3. Layers

1. **Presentation:** feature pages, shared components, forms and navigation.
2. **Application:** use cases orchestrating repositories and workflows.
3. **Domain:** pure calculations for progression, strength, recovery and coaching reports.
4. **Infrastructure:** Dexie repositories, IndexedDB migrations and JSON backup/restore.

Domain rules do not import React or access IndexedDB.

## 4. Current project structure

```text
src/
  application/
    backupUseCases.ts
    workoutDraftUseCases.ts
    bodyMeasurementUseCases.ts
    loadDashboardData.ts
    strengthUseCases.ts
    workoutUseCases.ts
  components/
    NotificationToast.tsx
    RestTimer.tsx
    ProgramRow.tsx
  config/
    movements.ts
  data/
    database.ts
    repositories/
      bodyMeasurementRepository.ts
      maxRecordRepository.ts
      workoutRepository.ts
      workoutDraftRepository.ts
  domain/
    coach-program-proposal.ts
    coach-report.ts
    exercises.ts
    program.ts
    progression.ts
    recovery.ts
    strength.ts
    training-session.ts
  features/
    calendar/
      CalendarPage.tsx
    body/
      BodyMetricsPage.tsx
    coach/
      CoachReportPage.tsx
    history/
      HistoryPage.tsx
    progress/
      ProgressionPage.tsx
    training/
      TrainingPage.tsx
  App.tsx
  main.tsx
  styles.css
tests/
  config/
    movements.test.ts
  domain/
    coach-program-proposal.test.ts
    coach-report.test.ts
    progression.test.ts
    recovery.test.ts
    strength.test.ts
vitest.config.ts
.github/
  workflows/
    ci.yml
```

## 5. Responsibility boundaries

- **App.tsx:** composition, navigation and shared application state. It calls application use cases, not Dexie.
- **application/**: orchestration of user workflows and repository calls.
- **features/**: page-level UI grouped by user capability.
- **components/**: reusable presentation components.
- **domain/**: pure business rules and calculations.
- **config/**: canonical movement options and baseline references.
- **data/repositories/**: the only modules allowed to query or mutate Dexie tables.
- **data/database.ts:** typed IndexedDB schema and versioned migrations.

## 6. Persistence model

Dexie database name: `forgetrack-local`.

Schema v5 stores:
- `workouts`: strength sessions and structured WOD records.
- `maxRecords`: baseline and manually recorded strength references.
- `bodyMeasurements`: dated bodyweight and circumference measurements.
- `workoutDrafts`: one recoverable active session, automatically updated while a workout is being edited.

The v4 migration adds the body measurement table without deleting existing workouts or max records. The v5 migration adds active workout draft storage.

Backup format v1 contains workouts, max records and body measurements. Restore validates record structure before replacing the local tables in a single IndexedDB transaction.

## 7. Progression and recovery rules

- Progression only increases load after all target sets reach the top of the rep range with at least 2 RIR.
- The latest attempt is authoritative, including an unsuccessful attempt; the engine does not fall back to an older successful workout.
- Suggested increments are conservative and never applied without the athlete's action.
- A recent WOD can trigger a recovery reminder when muscle exposure overlaps the next strength session and fatigue or soreness is high.
- A pain report is surfaced separately and is never interpreted as ordinary fatigue or an automatic scheduling signal.

These rules are deterministic and covered by unit tests. They are training aids, not medical assessments.

## 8. Calendar and manual ChatGPT coaching exchange

The Calendar feature derives completed entries from workout `completedAt` timestamps and displays upcoming occurrences from the active seven-day programme template. It does not create database rows for projected events. The calendar is therefore a view over the programme and workout history, not a separate scheduling database. Dated exceptions, skipped sessions and one-off rescheduling are future work.

The coaching report is generated locally and includes a readable summary plus versioned JSON with the active programme. The user manually shares it in their existing ChatGPT conversation. No API key or automatic conversation access is used.

ChatGPT returns a `forgetrack-program-proposal` JSON document. The domain validator enforces the schema, seven stable day IDs, existing order/weekdays, and exercise-template ranges. The UI previews changed days and lets the user approve them individually. Applying a proposal updates only the recurring programme; completed workouts and active drafts remain untouched.

## 9. Testing and CI

Vitest runs with `npm test`. Current coverage includes strength calculations, progression recommendations, movement catalogue invariants, recovery checks, coaching report generation, backup/restore integration tests, and active draft persistence tests against fake IndexedDB.

GitHub Actions automatic push and pull-request triggers are paused to avoid email notifications. The workflow remains manually runnable through `workflow_dispatch` and runs dependency audit reporting, `npm run typecheck`, `npm test` and `npm run build`.

The current suite includes coach proposal validation and selective merge tests. The calendar is currently covered through the UI implementation and should receive component-level tests when the UI test harness is introduced.

Next test milestones:
- Calendar component behavior and dated schedule adaptation.
- Component tests for set entry and workout completion.
- End-to-end tests for offline workout and backup restore.

## 10. Security and privacy

- No remote analytics or telemetry.
- No secrets or personal workout backups in source control.
- Imported JSON is treated as untrusted input and structurally validated.
- Backup restore is user-triggered and replaces local data only after explicit confirmation.
- Future remote integrations must be opt-in and separately reviewed.
