# Task 7: Core Exam Runner and Review Drawer

Date: 2026-11-25

## Implemented

- Added a reducer-driven `ExamRunner` and focused components for the module header, MC choices, SPR input, question pane, module navigation, and review drawer.
- Added keyboard-accessible radio behavior, option elimination that does not select an answer, module question status, modal focus trapping/restoration, and unanswered-submit confirmation.
- Added passage/question split layout and centered Math layout. Practice solutions appear only after `Check answer`; Timed mode does not expose solutions.
- Integrated absolute-deadline expiry through `sessionReducer`, including closing a pending unanswered confirmation when its module expires.
- Updated `AppShell` to load exam content only after Start/Resume, persist runner session changes through the existing failure-aware storage path, and save completed attempts. Returning to the catalog leaves the active session resumable.
- Updated prior catalog integration assertions for the new runner route and used a live timed fixture so the Resume test checks a non-expired session. Existing storage failure, cross-tab, lazy-load, and stale-resume assertions remain.

## Red-to-green evidence

- RED: `npm run test:run -- src/components/runner` exited 1 because the planned `./ExamRunner` module did not exist.
- GREEN: `npm run test:run -- src/components/runner` — 1 file, 13 tests passed.
- GREEN: `npm run test:run -- src/components/runner src/session` — 3 files, 29 tests passed.
- GREEN: `npm run test:run -- src/components/catalog src/App.test.tsx` — 3 files, 21 tests passed.
- GREEN: `npm run typecheck` — passed.
- GREEN: `npm run build` — passed; Vite transformed 32 modules.
- GREEN: `npm run test:run` — 12 files, 155 tests passed.
- GREEN: `npm run guard:current` — all 19 protected files unchanged.
- GREEN: `git diff --cached --check` — passed.

## Additional regression-test scope

`ExamCatalog.test.tsx` is outside the original Task 7 file list. Its focused updates are required because Start and Resume now intentionally leave the catalog for the runner. The timed Resume fixture now starts at the test clock rather than 400 ms in the past; the test still asserts that Resume does not create a new session. The failed-write test returns to the catalog without abandoning the saved in-memory session, then retains its conflicting-start assertions.

## Concerns

No unresolved Task 7 concerns. Browser E2E and visual checks were not run as they are assigned to later plan tasks.

## Fix round 1: conflict safety, timing, and review lifecycle

- Added stable `attemptId` and monotonic `revision` to session state. Storage validation remains strict; V1 snapshots without these fields are normalized to a deterministic legacy identity. Existing terminal snapshots are scored and moved into history in one conflict-checked write.
- Replaced stage-time comparison with exact durable-snapshot compare-and-save. Failed local writes retain the newest in-memory session while the durable bytes remain at the recorded base. Storage events and read-before-write conflicts adopt the newer snapshot and leave the stale runner. Completion uses the attempt identity and writes history plus `activeSession: null` atomically; duplicate finalization cannot append the same attempt twice.
- Runner actions check the injected clock at answer, flag, elimination, navigation, review-check, and submission boundaries. Fractional time is dispatched through `ADD_QUESTION_TIME` on navigation, module submission, expiry, and return to catalog, and reaches final scoring.
- Restricted the MC radiogroup keyboard handler to the group and radio buttons, so Enter/Space on an elimination control keeps its native toggle behavior. Review and unanswered dialogs are bound to their opening stage; module and break transitions close them and focus the incoming question or break heading.
- RED: `npm run test:run -- src/components/runner` against the pre-fix implementation exited 1 with 11 failures and 12 passes in the initial regression batch.
- GREEN: `npm run test:run -- src/components/runner src/session src/storage src/components/catalog src/App.test.tsx` — 7 files, 96 tests passed.
- GREEN: `npm run typecheck` — passed.
- GREEN: `npm run build` — passed; Vite transformed 32 modules.
- GREEN: `npm run test:run` — 12 files, 173 tests passed.
- GREEN: `npm run guard:current` — all 19 protected files unchanged.
- GREEN: `git diff --check` — passed.

The deferred minor SPR `inputMode` finding remains out of scope for this round as requested.
