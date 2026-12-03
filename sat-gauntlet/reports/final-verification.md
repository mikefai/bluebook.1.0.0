# Final Verification — SAT Gauntlet 11–15

Final verification completed for the five-exam SAT Gauntlet. The checked-in aggregate audit reports 490 questions and zero blocking findings. The original root SAT app remains unchanged.

## Dependency versions

Versions pinned in `package.json`:

| Package | Version |
| --- | ---: |
| Node.js minimum | 22.12.0 |
| npm minimum | 11 |
| React / React DOM | 19.3.1 |
| TypeScript | 7.0.2 |
| Vite | 8.3.8 |
| Zod | 4.6.7 |
| KaTeX | 0.19.1 |
| Vitest | 5.1.1 |
| jsdom | 31.0.1 |
| Playwright / @playwright/test | 1.65.1 |
| Testing Library React | 16.3.3 |
| Testing Library user-event | 14.6.13 |
| Testing Library jest-dom | 8.0.0 |
| @vitejs/plugin-react | 6.3.0 |
| @types/react | 19.3.0 |
| @types/react-dom | 19.3.0 |

Final runtime used Node.js **v26.14.0** and npm **11.21.3**, both above the project minimums.

## Content audit

Task 21's reported full audit passed with:

- Five exams and 490 unique, schema-valid questions: 270 Reading and Writing and 220 Math.
- 435 multiple-choice and 55 student-produced-response questions.
- 240 substantive Very Hard questions and 70 contextual Math questions.
- 220 independent Math validator results, zero blocking findings, and zero cross-exam near duplicates at threshold 0.78.
- Complete source metadata and zero official or scaled-score wording claims.

The reports recorded the per-exam multiple-choice answer counts as balanced (each letter appears 21 or 22 times) and no key-pattern issues.

## Browser coverage

Task 22's final Playwright run passed seven tests with no uncaught page or console errors. Responsive checks covered **360×800**, **768×1024**, and **1440×900**. The catalog and runner were checked at each viewport, and the Exam 13 results view was checked at all three widths. Exam 11 verified answers, eliminated choices, flags, highlights, notes, and SPR response after reload/resume. Exam 13 verified the derived raw/domain counts, answer key/status, and exact 30-second pacing result. Timed transitions, module locking, Math-only tools, keyboard operation, and reduced motion were also covered.

Primary visual review inspected the catalog, Reading and Writing question, review drawer, Math multiple-choice and SPR questions, calculator, and results at desktop and mobile widths. The app has one light visual theme; emulating a dark OS color preference leaves the interface legible in that same light palette. No separate dark theme is implemented.

## Gate matrix

| Gate | Recorded result | Evidence / refresh |
| --- | --- | --- |
| `npm ci` | PASS | Clean install added 102 packages; 0 vulnerabilities. |
| `npm run typecheck` | PASS | Included in the final composite check. |
| `npm run test:run` | PASS — 38 files, 530 tests | Includes the README and release-script contract assertions. |
| `npm run audit:content -- --all --write-report` | PASS — 5 exams, zero blocking findings | Generated the per-exam and aggregate reports; checked-in aggregate artifacts remained unchanged. |
| `npm run build` | PASS — 90 modules | Existing Vite advisory: JavaScript chunk 1,417.03 kB before gzip (417.03 kB gzip), above 500 kB. |
| `npm run test:e2e` | PASS — 7/7 tests | Includes persisted elimination and SPR state, deterministic score/pacing results, and all target viewports. |
| `npm run guard:current` | PASS — 19/19 protected files | Includes root `index.html`. |
| `npm run check` | PASS | Typecheck, 530 tests, aggregate audit, build, and protected guard; exit code 0. |
| `node verify_app.js` | PASS — 374/374 | Existing root app regression. |
| `node test_challenger_fix_2.js` | PASS — 602/602 | Existing root app regression. |
| `node test_ui_a11y_challenger2.js` | PASS — 78/78 | Existing root app regression. |
| `node solve_all_tests.js` | PASS — 1,007/1,007 | Existing root app end-to-end solver. |
| Protected-root diff | PASS | `git diff --exit-code` returned 0 for protected application paths. |
| `git diff --check` | PASS | No whitespace errors. |

## Design hook triage

- Fixed the overused Inter font by self-hosting Atkinson Hyperlegible and replacing the answer-review side stripe with a full border and tinted background.
- Suppressed no findings.
- Left the hero eyebrow chip and section kicker unchanged, as the hook prompt explicitly scoped this work to the supplied attribution-unknown findings and instructed not to broaden it.

## Product limitations and preservation

These forms are deliberately harder than the current project's hardest tier and use a fixed route. They are an unofficial practice tool, not an adaptive SAT simulator. Results contain raw/percentage and diagnostic feedback only; there is no official score conversion or calibration claim. Attempts use `SAT_GAUNTLET_11_15_STATE_V1`; the current app's `DIGITAL_SAT_APP_STATE_V1` remains outside this app's storage path.

The app stores practice attempts under `SAT_GAUNTLET_11_15_STATE_V1`; the protected root app and its `DIGITAL_SAT_APP_STATE_V1` storage remain outside this project.
