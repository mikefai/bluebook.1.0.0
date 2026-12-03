# SAT Gauntlet 11–15 Design Specification

**Date:** 2026-11-24
**Status:** Draft for user review
**Target:** `sat-gauntlet/` (a new, independently runnable project inside this repository)

## Product Goal

Build a separate SAT-preparation web app containing five new advanced full-length exams, numbered 11–15. The existing root app and its ten exams must remain unchanged. The new app is an unofficial, above-test-day-difficulty training product, not an official College Board product and not a score-calibrated replacement for Bluebook.

## Source-of-Truth Constraints

The project follows the current official Digital SAT shape:

- Reading and Writing: 54 questions, two 27-question modules, 32 minutes per module.
- Math: 44 questions, two 22-question modules, 35 minutes per module.
- Break: 10 minutes between Reading and Writing and Math.
- Reading and Writing passages: 25–150 words, one question per passage or passage pair.
- Math: approximately 75% multiple choice and 25% student-produced response; this project uses exactly 33 MC and 11 SPR questions per exam.
- Students may navigate within the current module, but cannot return after submitting a module.

Authoritative references:

- [How the SAT Is Structured](https://satsuite.collegeboard.org/sat/whats-on-the-test/structure)
- [Reading and Writing Specifications](https://satsuite.collegeboard.org/k12-educators/about/alignment/reading)
- [Math Specifications](https://satsuite.collegeboard.org/k12-educators/about/alignment/math)
- [Student-Produced Responses](https://satsuite.collegeboard.org/sat/whats-on-the-test/math/student-produced)
- [Assessment Framework for the Digital SAT Suite](https://satsuite.collegeboard.org/media/pdf/assessment-framework-for-digital-sat-suite.pdf)

## Preservation Boundary

- Do not modify root `index.html`, `serve_app.js`, `verify_app.js`, `solve_all_tests.js`, `tests_challenger_2.js`, `test_challenger_fix_2.js`, `test_ui_a11y_challenger2.js`, or any file under `challenge_tests/`.
- All new application code, tests, content, and runtime configuration live under `sat-gauntlet/`.
- Documentation for planning and review lives under `docs/superpowers/`.
- The new app uses storage key `SAT_GAUNTLET_11_15_STATE_V1`; it must never read, overwrite, migrate, or delete the current app's `DIGITAL_SAT_APP_STATE_V1` data.
- Existing baseline commands must continue to pass with no changed assertions:
  - `node verify_app.js` → 374/374.
  - `node test_challenger_fix_2.js` → 602/602.
  - `node test_ui_a11y_challenger2.js` → 78/78.
  - `node solve_all_tests.js` → 1,007/1,007 solved with zero discrepancies.

## Exam Inventory and Blueprint

The app ships exactly five exams with IDs `11`, `12`, `13`, `14`, and `15`.

Each exam contains exactly 98 delivered questions:

| Section | Module 1 | Module 2 | Total |
|---|---:|---:|---:|
| Reading and Writing | 27 | 27 | 54 |
| Math | 22 | 22 | 44 |
| Total | 49 | 49 | 98 |

Across all five exams, the product contains exactly 490 delivered questions: 270 Reading and Writing and 220 Math.

### Reading and Writing Allocation per Exam

| Domain | Count |
|---|---:|
| Craft and Structure | 15 |
| Information and Ideas | 14 |
| Expression of Ideas | 11 |
| Standard English Conventions | 14 |
| Total | 54 |

Every Reading and Writing module contains all four domains. Each exam's contexts use exactly 14 science, 14 history/social studies, 13 humanities, and 13 literature labels. All 54 questions are four-option multiple choice.

### Math Allocation per Exam

| Domain | Count |
|---|---:|
| Algebra | 15 |
| Advanced Math | 15 |
| Problem-Solving and Data Analysis | 7 |
| Geometry and Trigonometry | 7 |
| Total | 44 |

Each exam contains exactly 33 multiple-choice questions and 11 SPR questions. Module 1 contains 17 MC and 5 SPR; Module 2 contains 16 MC and 6 SPR. Exactly 14 math questions per exam are tagged as contextual word problems.

## Difficulty Contract

“Harder” is a content rubric, not a cosmetic label:

- Every question is tagged `hard` or `very-hard`; `easy` and `medium` are forbidden.
- Each exam contains at least 40 `very-hard` items: at least 22 Reading and Writing and at least 18 Math.
- A hard Reading and Writing item requires at least two defensible reasoning constraints; a very-hard item adds cross-text synthesis, layered inference, unusually close distractors, or multi-clause convention analysis.
- A hard Math item requires at least two nontrivial transformations; a very-hard item requires at least three transformations or synthesis of two tested skills.
- Difficulty cannot come only from obscure vocabulary, oversized numbers, tedious arithmetic, or unnecessarily long prose.
- Every wrong MC option represents a named, plausible trap and has its own distractor rationale.
- Every item has a complete solution, a concise strategy note, and explicit evidence for the keyed answer.

These are advanced fixed-form “hard-route” practice exams. They intentionally do not claim to reproduce College Board's proprietary adaptive routing or item-response calibration.

## Originality and Content Integrity

- Do not copy or lightly paraphrase official College Board questions, commercial prep questions, or the current app's questions.
- Reading passages must be original writing or verified public-domain excerpts. Public-domain excerpts include title, author, publication year, and source URL metadata.
- Factual original passages include a source label and URL used only for authoring verification; the displayed passage remains original prose.
- No two questions may share the same normalized passage and stem.
- Cross-item similarity at or above `0.78` token-trigram Jaccard similarity is a blocking manual-review flag.
- Each exam's 87 MC keys must be balanced `22/22/22/21` in some order, with no answer-letter streak longer than two and no repeated four-letter cycle.
- Every math item references an independent `validatorId` and `validatorArgs`; the validator must recompute the correct option or accepted SPR value without reading the stored key.
- Every SPR answer follows the implemented SAT-style numeric-entry grammar and has an explicit accepted-answer set.
- Each Reading and Writing section and Math section receives a separate item-by-item review report before assembly.

## User Experience

The first screen presents five exam cards and clearly labels the app as unofficial advanced practice. A student can start either:

- **Practice mode:** untimed, solutions remain hidden until an answer is checked, and the student may continue within the current module.
- **Timed mode:** 32/32/35/35-minute module countdowns, a 10-minute break, automatic submission at zero, and no solution reveal before completion.

Required exam tools:

- Previous/next navigation within the active module.
- Question review drawer with answered, unanswered, and flagged state.
- Mark for review and MC option elimination.
- Passage highlighting and per-question notes.
- A bundled scientific calculator and formula reference available only during Math.
- Autosave, safe reload/resume, explicit abandon confirmation, and completed-attempt history.
- Results with raw section scores, percentages, domain/skill accuracy, pacing, omitted items, and full answer review.

The results screen must not present 200–800 section scores, a 400–1600 composite, percentiles, or “official” calibration. Raw and diagnostic results are the only defensible outputs for these original hard-route forms.

## Accessibility and Responsive Behavior

- Target WCAG 2.2 AA.
- Full keyboard operation for answer selection, elimination, navigation, dialogs, calculator, and review drawer.
- Visible focus, semantic headings and landmarks, labeled controls, radio-group semantics, focus trapping, Escape dismissal, and focus restoration.
- No information conveyed only by color.
- Respect `prefers-reduced-motion`.
- Support 360 px mobile width through 1440 px desktop width without clipped question text, options, tables, formulas, or controls.

## Technical Architecture

Use a focused modular app instead of extending the 9,000+ line root HTML file.

- Node.js `>=22.12.0`; npm `>=11`.
- React `19.3.1`; React DOM `19.3.1`.
- TypeScript `7.0.2` with strict mode.
- Vite `8.3.8`; `@vitejs/plugin-react` `6.3.0`.
- Zod `4.6.7` for runtime schemas.
- KaTeX `0.19.1` for bundled math rendering.
- Vitest `5.1.1`, jsdom `31.0.1`, Testing Library React `16.3.3`, user-event `14.6.13`, and jest-dom `8.0.0`.
- Playwright `1.65.1` for real-browser workflows.
- No runtime CDN dependency is required for the core test runner.
- Production output is a static Vite build under `sat-gauntlet/dist/`.

State transitions and scoring are pure functions. Content is separate from UI. Each exam has separate Reading and Writing and Math files. Runtime content validation runs in development and test; the production build consumes only validated content.

## Verification and Review Gates

No task advances merely because its implementer reports success. For every task:

1. A fresh GPT-6 Luna implementation worker writes the failing test and demonstrates the expected failure.
2. The worker implements only that task and runs its targeted checks.
3. The primary agent reviews the diff, re-runs the exact failing and passing commands independently, and checks the task's interface contract.
4. Content tasks additionally require item-count output, validation output, independent math proof output where applicable, and an item-review report.
5. Only after the primary review passes is the task committed and the next task dispatched.

## Out of Scope

- Modifying or adding exams to the current root app.
- Official College Board questions, logos, branding, score curves, percentiles, or claims of endorsement.
- Accounts, cloud sync, payments, teacher dashboards, or a backend.
- A lower-difficulty adaptive route.
- Lessons and standalone drill libraries unrelated to the five new exams.

## Definition of Done

- The separate app builds and runs from `sat-gauntlet/`.
- Exams 11–15 each satisfy every count, domain, format, difficulty, originality, explanation, and validator requirement.
- All 490 items pass the complete content audit with zero blocking findings.
- Unit, component, accessibility, persistence, and Playwright workflow checks pass.
- The production build has no console errors in the tested desktop and mobile flows.
- Every current root regression command remains green and protected root files are byte-for-byte unchanged.
- The README explains installation, development, testing, production build, content-audit commands, scoring limitations, and the unofficial-product disclaimer.
