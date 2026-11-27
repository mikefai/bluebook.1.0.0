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

## Fix round 3: mount generations and synchronous exit recovery

- Added a unique runner mount token and captured it in autosave, completion, and checkpoint callbacks. Conflict adoption, catalog exit, completion, and Resume invalidate queued work; stale callbacks held behind a Web Lock cannot become valid when the same attempt is resumed at a newer revision.
- Added a strictly validated sessionStorage checkpoint with an isolated key. Pagehide, hidden-page, unmount, and catalog-return paths synchronously save the attempt identity, revision, exact durable base bytes, and full session snapshot. Mount reconciles it once inside the shared write lock only when the durable bytes and attempt identity still match. Successful save or external-state adoption clears it; denied and malformed storage is handled safely.
- Catalog return now freezes the runner synchronously and disables/inerts answer, elimination, input, navigation, review, submit, break, and return controls while the runner remains visible through its queued save. A separate mount token keeps this disabled instance from remounting during the wait.
- RED on pre-fix `c62a9fa`: `npm run test:run -- src/components/runner/ExamRunner.test.tsx -t "rejects queued autosaves|rejects queued completion|locks every runner control|recovers the synchronous page-exit checkpoint"` — 4 failed, 31 skipped. The checkpoint validator suite also failed as expected because `src/storage/runnerExitCheckpoint.ts` was absent: `npm run test:run -- src/storage/runnerExitCheckpoint.test.ts` — 1 failed suite, no tests collected.
- GREEN: `npm run test:run -- src/components/runner src/session src/storage src/components/catalog src/App.test.tsx` — 9 files, 110 tests passed.
- GREEN: `npm run typecheck` — passed.
- GREEN: `npm run build` — passed; Vite transformed 34 modules.
- GREEN: `npm run test:run` — 14 files, 187 tests passed.
- GREEN: `npm run guard:current` — all 19 protected files unchanged.
- GREEN: `git diff --check` — passed.

`ExamCatalog.test.tsx` now clears sessionStorage during teardown so the new tab-local checkpoint cannot leak across tests; its catalog, persistence, and cross-tab assertions remain intact. The deferred minor SPR `inputMode` finding remains out of scope for this round as requested.

## Fix round 2: serialized cross-tab writes and pacing checkpoints

- Added a shared named Web Lock around each complete storage read/compare/write operation. Browsers without Web Locks use an ordered same-document promise queue. Runner updates are queued in revision order; the critical section rechecks the exact durable raw snapshot and later queued stale revisions stop after a conflict.
- Preserved the last known durable raw snapshot when storage acquisition or `getItem` transiently fails. A resumed runner can keep local edits in memory and save them after reads recover if the durable bytes still match that base.
- Changed the expired Math M2 return path to finalize directly through the atomic completion write, avoiding a separate terminal-session write. Pagehide, hidden-page, and unmount checkpoints dispatch `ADD_QUESTION_TIME`, persist the resulting session, and advance the timing baseline.
- The unanswered confirmation now renders only for the stage that opened it, so timed expiry removes the modal before the next question or break receives focus.
- RED on pre-fix `ed3c0d4`: `npm run test:run -- src/components/runner/ExamRunner.test.tsx -t "serializes two AppShell starts|keeps the last durable base|checkpoints nine seconds|finalizes Math M2 atomically|closes an unanswered confirmation"` — 5 failed, 26 skipped. Failures showed the stale second runner activated and wrote during the compare/set gap, lost answer/flag edits after a transient read failure, omitted the pagehide checkpoint, left focus on the expired module submit control, and wrote terminal session plus history separately.
- GREEN: `npm run test:run -- src/components/runner src/session src/storage src/components/catalog src/App.test.tsx` — 8 files, 101 tests passed.
- GREEN: `npm run typecheck` — passed.
- GREEN: `npm run build` — passed; Vite transformed 33 modules.
- GREEN: `npm run test:run` — 13 files, 178 tests passed.
- GREEN: `npm run guard:current` — all 19 protected files unchanged.
- GREEN: `git diff --check` — passed.

The deferred minor SPR `inputMode` finding remains out of scope for this round as requested.

## Fix round 4: monotonic lifecycle checkpoints and failed recovery writes

- Updated the runner's synchronous session baseline after every lifecycle or catalog-return checkpoint. A pagehide followed immediately by `visibilitychange(hidden)` now reads the revision just checkpointed instead of the prior render's session.
- Made checkpoint storage reject a lower revision when the stored checkpoint has the same attempt ID and durable base. Checkpoints for another attempt or durable base are unaffected.
- When a validated checkpoint matches the durable raw snapshot and attempt but its localStorage write fails, AppShell now adopts its session in memory and retains it as an `UnsavedSnapshot` against the checkpoint's exact durable base. The sessionStorage checkpoint stays available for retry; Resume and a later answer/flag/navigation mutation can then save the recovered answers and pacing.
- RED against `ac37b1c`: `npm run test:run -- src/components/runner/ExamRunner.test.tsx -t "recovers nine seconds after pagehide|resumes an unsaved recovered checkpoint"` — 2 failed, 37 skipped. The immediate hidden event replaced the 9-second snapshot with one lacking elapsed time; failed recovery resumed answer A instead of checkpoint answer B.
- RED against `ac37b1c`: `npm run test:run -- src/storage/runnerExitCheckpoint.test.ts -t "lower revision overwrite"` — 1 failed, 3 skipped. The lower-revision write replaced the higher checkpoint.
- GREEN: `npm run test:run -- src/components/runner src/session src/storage src/components/catalog src/App.test.tsx` — 9 files, 113 tests passed.
- GREEN: `npm run typecheck` — passed.
- GREEN: `npm run build` — passed; Vite transformed 34 modules.
- GREEN: `npm run test:run` — 14 files, 190 tests passed.
- GREEN: `npm run guard:current` — all 19 protected files unchanged.
- GREEN: `git diff --check` — passed.

The deferred minor SPR `inputMode` finding remains out of scope for this round. No other Task 7 concerns remain.
