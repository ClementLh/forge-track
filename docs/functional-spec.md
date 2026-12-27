# ForgeTrack — Functional Specification

**Document version:** 0.1  
**Status:** Baseline approved for implementation  
**Product language:** French  
**Repository and commit language:** English

## 1. Product overview

ForgeTrack is a personal mobile-first training application for tracking strength training, CrossFit, and bodyweight work. It must help the athlete record sessions quickly, understand progress, and adapt the training schedule without relying on a paid AI service.

The application is intended for installation on Android and iOS as a Progressive Web App (PWA).

## 2. Confirmed product decisions

| Topic | Decision |
|---|---|
| Product name | ForgeTrack |
| Repository | `ClementLh/forge-track` |
| Repository visibility | Private |
| Target devices | Android and iOS |
| Delivery | Installable PWA |
| UI language | French |
| Visual direction | Dark, modern, sports-oriented |
| Cost target | 100% free to operate |
| AI integration | Manual exchange with the user's ChatGPT conversation |
| Data storage | Local-first, IndexedDB |
| Interchange format | Versioned JSON |
| Network/backend | No mandatory backend or paid API |
| Planning adaptation | Hybrid automation |
| Initial programme | The programme agreed in the December 22 coaching discussion; editable over time |

## 3. User profile and training context

The initial configuration must support:
- Strength and hypertrophy as the main training goals.
- CrossFit sessions normally scheduled on Tuesday and Thursday.
- Three strength sessions per week, initially organized as Push, Lower, and Pull.
- Bodyweight / street-workout movements where relevant.
- Individual progression rules per exercise.
- Optional body measurements and body-weight tracking.

The weekly schedule is a starting point, not a hard constraint. The athlete must be able to move sessions and edit training days.

## 4. Main application areas

### 4.1 Home dashboard
- Show today's planned session and the next scheduled sessions.
- Show the current training week.
- Highlight pending workout entries and schedule changes.
- Provide quick actions to start a workout, log a WOD, and prepare a coaching report.

### 4.2 Workout session
Each session contains ordered exercises with:
- Exercise name and optional instructions.
- Target sets and rep range.
- Suggested load or other target (time, distance, bodyweight, assistance).
- Rest duration.
- Previous performance for context.

During a session, the athlete can:
- Log each set quickly.
- Record load, reps, RIR and/or RPE.
- Record time or distance for applicable movements.
- Add a set, remove a planned set, or mark a set as failed.
- Replace an exercise for that session.
- Add notes and mark the session complete or incomplete.
- Consult previous performance without leaving the workout.

RIR and RPE are optional. The app must not require both; if both are entered, it should flag contradictory values for review rather than silently reconciling them.

### 4.3 CrossFit WOD log
A WOD entry supports:
- Date and optional name.
- Free-text workout description and movements.
- Duration and result/score (optional).
- Overall intensity.
- Muscle groups and movement patterns involved.
- Perceived fatigue and soreness.
- Optional notes.

The app may suggest muscle groups from the movements entered, but the athlete must be able to correct them. A WOD's muscle-impact estimate is a planning aid, not a medical assessment.

### 4.4 Training history
- Store every completed or partially completed session.
- Preserve the exact exercise order, sets, reps, loads, effort ratings, notes, and date as performed.
- Keep historical programme versions.
- Never rewrite completed workout data when the programme changes.

### 4.5 Progress and statistics
Planned indicators:
- Personal records by exercise.
- Load and repetition trends.
- Estimated strength trends where enough valid data exists.
- Training volume by session and muscle group.
- Session frequency and consistency.
- WOD history.
- Body weight and body measurements over time.

Statistics must explain their calculation and avoid presenting estimates as directly measured values.

### 4.6 Programme editor and calendar
- The Programme area edits the recurring seven-day template: reorder days, change day type/title/focus, select balanced/strength/hypertrophy mode, and add/remove/edit exercise templates.
- The Calendar area shows recorded workouts on their actual completion dates and projects future sessions from the active weekly template.
- Recorded sessions and active workout drafts are immutable when the programme changes.
- Calendar projections are clearly marked as planned, not completed. Past missed sessions are not fabricated.
- The current calendar is a read/launch view; moving an individual dated occurrence and maintaining an exception history remain future improvements.
- Programme versions are stored locally (last 10 snapshots) and the previous version can be restored.
- Seed the app with the agreed Push / Lower / Pull programme and Tuesday/Thursday CrossFit placeholders. Exercise templates, sets, rep ranges, and targets remain editable.

### 4.7 Rest timer
- Configurable rest duration per exercise or set.
- Start, pause, resume, and reset controls.
- Timer must remain usable while navigating within the active workout.

### 4.8 Body measurements
Optional tracking:
- Body weight.
- Waist, arms, forearms, shoulders, chest, and thighs.
- Dated entries and progress charts.
- Optional private progress photos stored locally only.

## 5. Hybrid adaptive planning

### 5.1 Goal
Adjust the upcoming schedule based on recent strength sessions, WOD content, muscle-group exposure, perceived intensity, fatigue, soreness, and recovery time.

### 5.2 Automatic actions
The rules engine may automatically:
- Swap compatible sessions (for example Pull and Lower) when a recent WOD heavily taxed the muscles needed for the next planned session.
- Move an uncompleted session to an available compatible day.
- Preserve fixed CrossFit commitments unless the athlete changes them.
- Recalculate the remaining weekly order after a session is moved.

Automatic changes must be:
- Explainable with a short reason.
- Visible in the schedule.
- Reversible.
- Recorded in an adaptation history.

### 5.3 Actions requiring approval
The app must ask the athlete before:
- Removing or permanently replacing an exercise.
- Making a substantial change to sets, reps, or training volume.
- Changing progression goals or progression strategy.
- Skipping a planned session or moving it beyond the current week when this affects the programme balance.
- Making structural changes to the programme.

### 5.4 Safety and uncertainty
- A pain report must not be treated as ordinary fatigue or automatically solved by swapping sessions.
- The app must flag unusual pain and recommend reassessing the planned movement; it must not diagnose injuries.
- If WOD information is incomplete or ambiguous, the engine should ask for clarification or use a conservative recommendation.
- Do not automatically schedule a hard session immediately after a highly demanding exposure to the same muscle groups.
- The athlete can override an automatic change.

### 5.5 Rules engine
The initial rules engine is deterministic and local. Rules and thresholds must be documented, testable, and configurable. It must not pretend to use AI.

## 6. Progression engine

- Each exercise has an individual progression model.
- Support rep-range progression, load increments, fixed targets, bodyweight, assistance, time, and distance.
- Use actual completed performance and effort ratings to suggest the next target.
- Detect repeated failure to meet targets and flag possible stagnation.
- Do not increase load solely because a single set reached the top of a range.
- Suggestions must include a reason and remain editable.
- Deload recommendations and substantial volume changes require athlete approval.

## 7. ChatGPT coaching workflow (no paid API)

### 7.1 Weekly export
A "Prepare coaching report" action generates:
1. A human-readable summary for easy copy/paste.
2. A versioned JSON export containing relevant athlete profile, goals, active programme, recent workouts, WODs, trends, fatigue/pain notes, schedule adaptations, and prior coach decisions.

The export should support configurable date ranges, with a default of the current training week.

### 7.2 Coach response import
ChatGPT may return a structured JSON programme update. The current import flow:
- Validates the `forgetrack-program-proposal` format and schema version.
- Requires the same seven day IDs, order and weekdays; ChatGPT cannot silently reschedule the weekly template.
- Shows a before/after comparison for every changed day.
- Allows each changed day to be accepted or rejected individually.
- Rejects malformed or out-of-range exercise templates safely.
- Preserves completed workout history and any active workout draft.

Changing weekly day order remains a deliberate action in the Programme editor. Future extensions may add progression-rule and dated-calendar changes.

The user manually transfers the report to ChatGPT and imports the response. No direct connection to ChatGPT memory or conversation APIs is assumed.

## 8. Data, privacy, and backup

- Store data locally in IndexedDB.
- Provide full JSON export and restore.
- Include a schema version and migration strategy.
- Warn that browser storage can be cleared or evicted.
- Do not send workout data to any server by default.
- Do not include personal workout exports, photos, or device data in Git.
- No analytics or telemetry by default.

## 9. Non-functional requirements

- Mobile-first responsive interface.
- Fast set entry with large touch targets.
- Accessible contrast and readable typography.
- Offline operation after initial app load.
- Robust validation and clear error messages.
- Automated tests for progression rules, schedule adaptation, import/export, and data migrations.
- No secret keys or paid service credentials in client code or repository.

## 10. Delivery milestones

### V1 — Workout log
- PWA shell and navigation.
- Initial editable programme.
- Exercise library.
- Active workout and set entry.
- Local persistence.
- Workout history.

### V1.1 — Progress
- Personal records.
- Progress charts.
- Rest timer.
- Body measurements.

### V1.2 — CrossFit and adaptive schedule
- WOD logging.
- Muscle-group tagging.
- Hybrid planning rules.
- Adaptation history and undo.

### V1.3 — ChatGPT exchange
- Weekly human-readable report.
- Versioned JSON export.
- Coach programme import with preview and validation.

### V1.4 — Advanced coaching support
- More detailed training-load trends.
- Stagnation and recovery indicators.
- Improved progression configuration.

## 11. Acceptance criteria for V1

V1 is considered usable when the athlete can:
1. Install the PWA on a supported phone.
2. Open the app and see the current planned workout.
3. Start a workout and log multiple sets with load and reps.
4. Add optional RIR/RPE and notes.
5. Finish or save an incomplete workout.
6. Close and reopen the app without losing saved data.
7. Review previous workouts and previous exercise performance.
8. Use core workout logging without an internet connection after the app has loaded.
9. Export a full backup in JSON.


## 12. Implementation status — December 2026

### Implemented
- Responsive navigation for Home, Training, Calendar, Programme, Progress, History, Body and Coach.
- Workout set logging, previous performance, progression recommendation and manual application.
- Active workout draft autosave and recovery after app restart; confirmation before replacing an unfinished session.
- Exercise rest timer with pause/resume and completion display.
- Structured CrossFit WOD entry with duration, score, intensity, fatigue, soreness, muscle groups and pain flag.
- Conservative recovery warning for high-fatigue/high-soreness WODs within 48 hours when muscle groups overlap the next strength session.
- Separate pain warning; no automatic exercise swap or injury diagnosis.
- Strength reference history and estimated 1RM.
- Bodyweight and circumference entries with weight/waist trend charts.
- Workout history and readable session details.
- Local coaching report (readable text + versioned JSON) for manual ChatGPT exchange, including the active weekly programme.
- Monthly calendar showing completed sessions by completion date and upcoming sessions projected from the recurring programme.
- Structured ChatGPT programme proposal import with schema validation, per-day diff, and selective approval.
- Full local JSON backup and structurally validated restore.
- Dexie v5 schema for workouts, max records, body measurements and active workout drafts; programme and its last ten versions are stored locally in browser storage.
- Unit tests for strength, progression, recovery, coach report generation and coach proposal validation; GitHub Actions validation workflow is manual-only to avoid automatic email notifications.

### Not yet implemented
- Dated calendar overrides: manually move a single occurrence, skip it, or add an extra session without changing the recurring weekly template.
- Automatic, reversible session swaps with a visible reason and adaptation history.
- Editing/deleting previously saved workouts and body measurements.
- Coach proposals for dated calendar moves, progression-rule changes, or multi-week programme restructuring.
- A richer exercise catalogue with fully custom exercise creation and movement metadata.
- Photo tracking and encrypted backup.
