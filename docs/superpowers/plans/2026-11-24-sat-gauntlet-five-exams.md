# SAT Gauntlet 11–15 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Every implementation task must use a fresh GPT-6 Luna worker; the primary agent independently reviews the diff and re-runs the task's checks before the commit and before dispatching the next task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a separate, independently runnable SAT Gauntlet app with five original exams (11–15), each harder than the current project's hardest tier, while leaving the current ten-exam app byte-for-byte unchanged.

**Architecture:** Create a modular React/TypeScript/Vite app under `sat-gauntlet/`. Keep content, pure exam/session logic, storage, and UI separate; author each exam in four module files and validate all content before it can enter the runtime repository. The product is an unofficial fixed hard-route trainer with raw/domain diagnostics, not an official adaptive or scaled-score simulator.

**Tech Stack:** Node.js >=22.12.0, npm >=11, React 19.3.1, TypeScript 7.0.2, Vite 8.3.8, Zod 4.6.7, KaTeX 0.19.1, Vitest 5.1.1, Testing Library, jsdom 31.0.1, and Playwright 1.65.1.

**Spec:** `docs/superpowers/specs/2026-11-24-sat-gauntlet-five-exams-design.md`

## Global Constraints

- Do not modify root `index.html`, `serve_app.js`, `verify_app.js`, `solve_all_tests.js`, `tests_challenger_2.js`, `test_challenger_fix_2.js`, `test_ui_a11y_challenger2.js`, or `challenge_tests/**`.
- Put all new runtime code and tests under `sat-gauntlet/` and all planning/review documentation under `docs/superpowers/`.
- Ship exactly five exams with IDs 11–15 and exactly 98 delivered questions per exam: 54 Reading and Writing plus 44 Math.
- Use exact module sizes 27/27 for Reading and Writing and 22/22 for Math, with timers 32/32/35/35 minutes and a 10-minute break.
- Per exam, use Reading and Writing domain counts 15 Craft and Structure, 14 Information and Ideas, 11 Expression of Ideas, and 14 Standard English Conventions.
- Per exam, use Math domain counts 15 Algebra, 15 Advanced Math, 7 Problem-Solving and Data Analysis, and 7 Geometry and Trigonometry.
- Per exam, use exactly 33 Math MC and 11 Math SPR items; Module 1 has 17 MC/5 SPR and Module 2 has 16 MC/6 SPR.
- Every question is `hard` or `very-hard`; every exam has at least 22 very-hard Reading and Writing items and at least 18 very-hard Math items.
- Use only original prose or verified public-domain excerpts; do not copy or lightly paraphrase official or commercial questions.
- Every MC item has four options, one keyed answer, a named trap for each wrong option, and a distractor rationale for each wrong option.
- Every Math item must pass an independent validator that does not read its stored answer key.
- MC answer counts per exam sort to `[21, 22, 22, 22]`, with no key streak longer than two and no repeated four-letter cycle.
- A token-trigram Jaccard similarity >=0.78 is a blocking cross-item review finding.
- Use `SAT_GAUNTLET_11_15_STATE_V1` only; never read, mutate, migrate, or delete `DIGITAL_SAT_APP_STATE_V1`.
- Show raw, percentage, domain, skill, pacing, and omission diagnostics only; do not show 200–800, 400–1600, percentile, “official,” or “calibrated” results.
- Meet WCAG 2.2 AA and support 360 px through 1440 px without clipped controls, text, tables, or formulas.
- Keep the core runner free of runtime CDN dependencies and produce a static build under `sat-gauntlet/dist/`.
- At every checkbox, the GPT-6 Luna worker records the command and observed result; the primary agent independently verifies it before the next checkbox is accepted.

## Review Focus

1. **Same-origin storage collision:** Serving both apps from one origin must not let the new app read or overwrite the current app's state. Task 5 adds an explicit sentinel test.
2. **Module-boundary data loss:** Answers, flags, notes, highlights, and elapsed time must survive reloads, while submitted modules remain locked. Tasks 5, 7, and 22 exercise this.
3. **Ambiguous or falsely keyed content:** MC must have exactly one defensible answer and SPR must accept all intended equivalent numeric forms without accepting invalid syntax. Tasks 3, 4, 10, 12, 14, 16, 18, 20, and 21 pin this.
4. **Template or passage recycling:** Superficial number swaps, normalized duplicates, and near-duplicate passages must block the audit. Tasks 3, 10, and 21 test exact and 0.78-threshold similarity findings.
5. **Timer and accessibility edge cases:** Expiry at zero, background/reload resume, keyboard-only interaction, focus restoration, reduced motion, and narrow screens must remain usable. Tasks 5, 7, 8, and 22 cover these paths.

---

## File Structure

### Project and configuration

- Create `sat-gauntlet/package.json` — locked dependencies and `dev`, `build`, `typecheck`, `test`, `audit:content`, `test:e2e`, and `check` scripts.
- Create `sat-gauntlet/package-lock.json` — reproducible npm resolution.
- Create `sat-gauntlet/index.html` — Vite entry point and unofficial-product metadata.
- Create `sat-gauntlet/tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, and `playwright.config.ts` — strict build and test configuration.
- Create `sat-gauntlet/src/main.tsx`, `src/App.tsx`, and `src/styles.css` — app mount, top-level composition, and responsive design tokens.

### Pure domain and storage

- Create `sat-gauntlet/src/domain/types.ts` — canonical question, exam, answer, attempt, diagnostic, and repository interfaces.
- Create `sat-gauntlet/src/domain/blueprint.ts` — exact five-exam metadata and section/module/domain/format quotas.
- Create `sat-gauntlet/src/domain/validation.ts` and `similarity.ts` — schema, quota, answer-pattern, originality, and near-duplicate validation.
- Create `sat-gauntlet/src/domain/evaluateSpr.ts` and `scoreAttempt.ts` — numeric-response evaluation and raw diagnostics.
- Create `sat-gauntlet/src/session/sessionReducer.ts` and `timer.ts` — pure module state machine and deadline-based timer math.
- Create `sat-gauntlet/src/storage/attemptStore.ts` — versioned persistence under the new storage key only.

### Content and authoring support

- Create `sat-gauntlet/src/content/builders.ts` — typed MC/SPR constructors.
- Create `sat-gauntlet/src/content/math/validatorRegistry.ts` and `validators/*.ts` — answer-key-independent math solvers.
- Create `sat-gauntlet/src/content/repository.ts` — validates exams before exposing `ExamRepository.list()` and `ExamRepository.get(id)`.
- Create `sat-gauntlet/src/content/exams/{11,12,13,14,15}/{readingWritingModule1,readingWritingModule2,mathModule1,mathModule2,index}.ts` — five focused exam data sets.
- Create `sat-gauntlet/scripts/audit-content.ts` — CLI audit with nonzero exit on any blocking issue.
- Create `sat-gauntlet/reports/content/*.md` and `full-audit.json` — item-review and final audit evidence.

### UI

- Create `sat-gauntlet/src/components/catalog/*` — exam cards and mode selection.
- Create `sat-gauntlet/src/components/runner/*` — header, timer, passage/question panes, MC/SPR controls, navigation, and review drawer.
- Create `sat-gauntlet/src/components/tools/*` — highlighting, notes, scientific calculator, and Math reference.
- Create `sat-gauntlet/src/components/results/*` — raw diagnostics and completed-answer review.

### Tests

- Create colocated `*.test.ts`/`*.test.tsx` files for pure logic and components.
- Create `sat-gauntlet/src/test/setup.ts` and `fixtures.ts` — DOM matchers and valid/invalid fixture builders.
- Create `sat-gauntlet/tests/content/exam-{11,12,13,14,15}.test.ts` and `all-exams.test.ts` — blueprint and item-bank gates.
- Create `sat-gauntlet/tests/e2e/*.spec.ts` — real-browser practice, timed, resume, module-lock, results, accessibility, and responsive flows.
- Create `sat-gauntlet/tools/assert-current-app-untouched.mjs` and `current-app-baseline.json` — byte-level preservation guard for pre-existing tracked files.

## Execution Protocol

For every task below:

1. Dispatch a fresh implementation worker with model `gpt-6-luna` and only that task plus the spec and declared interfaces.
2. Require the worker to stop after the failing-test command and report the expected failure.
3. After the primary agent confirms that failure is legitimate, allow the worker to implement the smallest passing change.
4. The primary agent reviews `git diff --check`, the scoped diff, and independently re-runs the targeted tests.
5. For content tasks, the primary agent also inspects the generated per-item report and samples every validator family added in that task.
6. Commit only after the primary gate passes; never batch two task commits.

---

### Task 1: Scaffold the Separate App and Preservation Guard

**Files:**
- Create: `sat-gauntlet/package.json`
- Create: `sat-gauntlet/package-lock.json`
- Create: `sat-gauntlet/index.html`
- Create: `sat-gauntlet/tsconfig.json`
- Create: `sat-gauntlet/vite.config.ts`
- Create: `sat-gauntlet/vitest.config.ts`
- Create: `sat-gauntlet/src/test/setup.ts`
- Create: `sat-gauntlet/src/App.test.tsx`
- Create: `sat-gauntlet/src/App.tsx`
- Create: `sat-gauntlet/src/main.tsx`
- Create: `sat-gauntlet/src/styles.css`
- Create: `sat-gauntlet/tools/current-app-baseline.json`
- Create: `sat-gauntlet/tools/assert-current-app-untouched.mjs`

**Interfaces:**
- Consumes: the protected-root file list in the spec.
- Produces: npm scripts `dev`, `build`, `typecheck`, `test`, `test:run`, and `guard:current`; root component `App(): JSX.Element`.

- [ ] **Step 1: Add the locked toolchain and test configuration**

Create `package.json`, lockfile, TypeScript/Vite/Vitest configuration, `index.html`, and `src/test/setup.ts` using the versions in the spec plus `@types/react@19.3.0` and `@types/react-dom@19.3.0`.

- [ ] **Step 2: Add the protected-file manifest and guard**

Record SHA-256 for every protected file in `current-app-baseline.json` and implement `npm run guard:current` to fail on a missing, added-to-scope, or byte-changed protected file.

- [ ] **Step 3: Write the failing shell test**

The test must assert:

~~~tsx
render(<App />);
expect(screen.getByRole('heading', { name: 'SAT Gauntlet 11–15' })).toBeVisible();
expect(screen.getByText(/unofficial advanced practice/i)).toBeVisible();
expect(screen.queryByText(/official score/i)).not.toBeInTheDocument();
~~~

- [ ] **Step 4: Install and prove the test fails for the missing shell**

Run: `cd sat-gauntlet; npm install; npm run test:run -- src/App.test.tsx`
Expected: FAIL because `App` or the required heading/disclaimer is missing.
Run: `npm run guard:current`
Expected: PASS and report every protected file unchanged.

- [ ] **Step 5: Implement the minimal app shell**

Implement `App(): JSX.Element` in `src/App.tsx`, mount it from `src/main.tsx`, and add only the responsive global tokens needed for a readable placeholder shell.

- [ ] **Step 6: Verify scaffold and preservation**

Run: `npm run typecheck`, `npm run test:run -- src/App.test.tsx`, `npm run build`, and `npm run guard:current`.
Expected: all PASS; `dist/index.html` exists; protected hashes match.

- [ ] **Step 7: Primary review and commit**

~~~bash
git add sat-gauntlet
git commit -m "chore: scaffold isolated SAT gauntlet app"
~~~

---

### Task 2: Define Canonical Types and the Five-Exam Blueprint

**Files:**
- Create: `sat-gauntlet/src/domain/types.ts`
- Create: `sat-gauntlet/src/domain/blueprint.ts`
- Create: `sat-gauntlet/src/domain/blueprint.test.ts`
- Create: `sat-gauntlet/src/test/fixtures.ts`

**Interfaces:**
- Consumes: none beyond TypeScript strict mode.
- Produces: `ExamId`, `SectionId`, `ModuleId`, `DomainId`, `Difficulty`, `ChoiceLetter`, `Question`, `MultipleChoiceQuestion`, `SprQuestion`, `Exam`, `ExamSummary`, `AttemptAnswers`, `AttemptResult`, and `ExamRepository`; constants `EXAM_IDS`, `EXAM_CATALOG`, and `EXAM_BLUEPRINT`.

- [ ] **Step 1: Write the failing blueprint tests**

~~~ts
expect(EXAM_IDS).toEqual([11, 12, 13, 14, 15]);
expect(EXAM_BLUEPRINT.readingWriting).toMatchObject({
  total: 54,
  modules: { 1: 27, 2: 27 },
  domains: {
    'craft-and-structure': 15,
    'information-and-ideas': 14,
    'expression-of-ideas': 11,
    'standard-english-conventions': 14,
  },
});
expect(EXAM_BLUEPRINT.math).toMatchObject({
  total: 44,
  modules: { 1: 22, 2: 22 },
  formats: { multipleChoice: 33, spr: 11 },
  contextual: 14,
});
~~~

Also assert that `EXAM_CATALOG` exposes five unique summaries and labels every form “Advanced fixed-form practice.”

- [ ] **Step 2: Run the tests and verify missing exports fail**

Run: `npm run test:run -- src/domain/blueprint.test.ts`
Expected: FAIL with unresolved `EXAM_IDS`/`EXAM_BLUEPRINT` exports.

- [ ] **Step 3: Implement exact strict types and immutable blueprint constants**

Discriminated unions use `format: 'mc' | 'spr'`. Every Math question includes `validatorId`, `validatorArgs`, and `isContextual`; every MC question includes `choices`, `correctAnswer`, and `distractorRationales`; every question includes `difficultyEvidence`, `strategy`, and `source` metadata.

- [ ] **Step 4: Verify types and blueprint**

Run: `npm run typecheck` and `npm run test:run -- src/domain/blueprint.test.ts`.
Expected: PASS with no mutable-array or implicit-any errors.

- [ ] **Step 5: Primary review and commit**

~~~bash
git add sat-gauntlet/src/domain sat-gauntlet/src/test/fixtures.ts
git commit -m "feat: define SAT gauntlet domain model"
~~~

---

### Task 3: Build Blocking Content Validation and Similarity Detection

**Files:**
- Create: `sat-gauntlet/src/domain/validation.ts`
- Create: `sat-gauntlet/src/domain/similarity.ts`
- Create: `sat-gauntlet/src/domain/validation.test.ts`
- Create: `sat-gauntlet/src/domain/similarity.test.ts`

**Interfaces:**
- Consumes: `Question`, `Exam`, and `EXAM_BLUEPRINT` from Task 2.
- Produces: `ValidationIssue { code, severity, questionId?, message }`, `ValidationReport { issues, blocking, passed }`, `validateQuestion(input: unknown): ValidationIssue[]`, `validateExam(exam: Exam): ValidationReport`, `validateExamSet(exams: readonly Exam[]): ValidationReport`, `tokenTrigramJaccard(a: string, b: string): number`, and `findNearDuplicates(questions, threshold = 0.78): SimilarityFinding[]`.

- [ ] **Step 1: Write failing adversarial validator tests**

Tests must prove that a valid fixture passes and each mutation is blocked: wrong module count, unknown domain, 151-word RW passage, missing wrong-option rationale, two keyed options, invalid SPR syntax, wrong subject/domain quota, 39 very-hard items, MC distribution spread >1, a three-letter key streak, a repeated four-letter key cycle, exact duplicate IDs, exact duplicate normalized content, and similarity `0.78` or higher.

~~~ts
expect(validateExam(validExam()).passed).toBe(true);
expect(codes(validateExam(withThreeAnswerStreak()))).toContain('ANSWER_STREAK');
expect(findNearDuplicates([nearA, nearB], 0.78)).toHaveLength(1);
~~~

- [ ] **Step 2: Run the tests and verify the unimplemented validator fails**

Run: `npm run test:run -- src/domain/validation.test.ts src/domain/similarity.test.ts`
Expected: FAIL with missing validation functions.

- [ ] **Step 3: Implement pure validation and normalized trigram comparison**

Normalize case, punctuation, whitespace, and common SAT stem boilerplate before token trigrams. Treat every finding >=0.78 as severity `blocking`. Keep validation deterministic and side-effect free.

- [ ] **Step 4: Run validator, boundary, and type checks**

Run: `npm run test:run -- src/domain/validation.test.ts src/domain/similarity.test.ts` and `npm run typecheck`.
Expected: PASS, including exact 0.7799 non-block and 0.78 block boundaries.

- [ ] **Step 5: Primary review and commit**

~~~bash
git add sat-gauntlet/src/domain/validation* sat-gauntlet/src/domain/similarity*
git commit -m "feat: add blocking SAT content validation"
~~~

---

### Task 4: Implement SPR Evaluation and Raw Diagnostic Scoring

**Files:**
- Create: `sat-gauntlet/src/domain/evaluateSpr.ts`
- Create: `sat-gauntlet/src/domain/evaluateSpr.test.ts`
- Create: `sat-gauntlet/src/domain/scoreAttempt.ts`
- Create: `sat-gauntlet/src/domain/scoreAttempt.test.ts`

**Interfaces:**
- Consumes: `Exam`, `Question`, `AttemptAnswers`, and `AttemptResult` from Task 2.
- Produces: `evaluateSpr(input: string, acceptedAnswers: readonly string[]): SprEvaluation` and `scoreAttempt(exam: Exam, answers: AttemptAnswers, secondsByQuestion: Readonly<Record<string, number>>): AttemptResult`.

- [ ] **Step 1: Write failing evaluator and diagnostic tests**

Cover integers, signs, leading-dot decimals, equivalent fractions, reduced/unreduced forms, permitted three/four-digit repeating-decimal rounding, multiple accepted values, blank responses, zero denominators, mixed numbers, decimal-over-decimal fractions, symbols, Infinity, and NaN.

~~~ts
expect(evaluateSpr('6/8', ['3/4']).correct).toBe(true);
expect(evaluateSpr('3 1/2', ['7/2']).correct).toBe(false);
expect(scoreAttempt(exam, answers, times)).toMatchObject({
  raw: { readingWriting: 41, math: 32, total: 73 },
  omitted: 2,
});
~~~

Assert that the result contains domain/skill accuracy and pacing but no `scaledScore`, `composite`, or percentile property.

- [ ] **Step 2: Run and confirm the missing pure functions fail**

Run: `npm run test:run -- src/domain/evaluateSpr.test.ts src/domain/scoreAttempt.test.ts`
Expected: FAIL with missing exports.

- [ ] **Step 3: Implement strict numeric normalization and raw aggregation**

Use exact rational comparison where possible and bounded decimal comparison only for explicitly repeating accepted values. Compute results from the exam and answers; never trust a precomputed client score.

- [ ] **Step 4: Verify evaluator and scoring boundaries**

Run: `npm run test:run -- src/domain/evaluateSpr.test.ts src/domain/scoreAttempt.test.ts` and `npm run typecheck`.
Expected: PASS for zero, partial, perfect, omitted, and malformed inputs.

- [ ] **Step 5: Primary review and commit**

~~~bash
git add sat-gauntlet/src/domain/evaluateSpr* sat-gauntlet/src/domain/scoreAttempt*
git commit -m "feat: add raw SAT diagnostic scoring"
~~~

---

### Task 5: Implement the Session State Machine, Deadlines, and Isolated Persistence

**Files:**
- Create: `sat-gauntlet/src/session/sessionReducer.ts`
- Create: `sat-gauntlet/src/session/sessionReducer.test.ts`
- Create: `sat-gauntlet/src/session/timer.ts`
- Create: `sat-gauntlet/src/session/timer.test.ts`
- Create: `sat-gauntlet/src/storage/attemptStore.ts`
- Create: `sat-gauntlet/src/storage/attemptStore.test.ts`

**Interfaces:**
- Consumes: `ExamId`, `AttemptAnswers`, and attempt/result types from Tasks 2 and 4.
- Produces: `SessionStage = 'rw-m1' | 'rw-m2' | 'break' | 'math-m1' | 'math-m2' | 'complete'`, `SessionState`, `SessionAction`, `createSession(examId, mode, nowMs): SessionState`, `sessionReducer(state, action): SessionState`, `remainingSeconds(deadlineMs, nowMs): number`, `loadPersistedState(storage): PersistedState`, and `savePersistedState(storage, state): void`.

- [ ] **Step 1: Write failing state, timer, and storage-collision tests**

~~~ts
expect(createSession(11, 'timed', 1_000).stage).toBe('rw-m1');
expect(remainingSeconds(61_000, 61_001)).toBe(0);
expect(() => sessionReducer(submittedRw1, { type: 'NAVIGATE', index: 0, stage: 'rw-m1' }))
  .toThrow(/submitted module/i);

storage.setItem('DIGITAL_SAT_APP_STATE_V1', 'CURRENT_APP_SENTINEL');
savePersistedState(storage, gauntletState);
expect(storage.getItem('DIGITAL_SAT_APP_STATE_V1')).toBe('CURRENT_APP_SENTINEL');
~~~

Also test practice mode has no deadline; timed reload derives time from the saved deadline; expiry submits exactly once; notes/highlights/flags/answers survive serialization; corrupt, oversized, wrong-version, and unknown-exam payloads fall back safely.

- [ ] **Step 2: Run and confirm missing reducer/storage behavior fails**

Run: `npm run test:run -- src/session src/storage`
Expected: FAIL with missing modules.

- [ ] **Step 3: Implement pure transitions and versioned storage**

Use absolute deadlines, not decrement-only persisted counters. Lock prior modules after submission. Limit saved notes/highlights payload to 5 MB and preserve completed attempt history separately from the active session.

- [ ] **Step 4: Verify reducer, reload, expiry, and sentinel isolation**

Run: `npm run test:run -- src/session src/storage` and `npm run typecheck`.
Expected: PASS, including the current-app sentinel assertion.

- [ ] **Step 5: Primary review and commit**

~~~bash
git add sat-gauntlet/src/session sat-gauntlet/src/storage
git commit -m "feat: add resumable isolated exam sessions"
~~~

---

### Task 6: Build the Five-Exam Catalog and Mode Selection

**Files:**
- Create: `sat-gauntlet/src/components/catalog/ExamCatalog.tsx`
- Create: `sat-gauntlet/src/components/catalog/ExamCatalog.test.tsx`
- Create: `sat-gauntlet/src/components/catalog/StartExamDialog.tsx`
- Create: `sat-gauntlet/src/components/catalog/StartExamDialog.test.tsx`
- Create: `sat-gauntlet/src/app/AppShell.tsx`
- Modify: `sat-gauntlet/src/App.tsx`
- Modify: `sat-gauntlet/src/styles.css`

**Interfaces:**
- Consumes: `EXAM_CATALOG`, `ExamId`, `createSession`, and `ExamRepository`.
- Produces: `ExamCatalog({ summaries, history, activeSession, onChoose }): JSX.Element` and `StartExamDialog({ examId, onStart, onCancel }): JSX.Element`.

- [ ] **Step 1: Write failing catalog and dialog tests**

~~~tsx
expect(screen.getAllByRole('article')).toHaveLength(5);
for (const id of [11, 12, 13, 14, 15]) {
  expect(screen.getByRole('heading', { name: new RegExp('Exam ' + id) })).toBeVisible();
}
await user.click(screen.getByRole('button', { name: /start exam 11/i }));
expect(screen.getByRole('dialog', { name: /choose exam mode/i })).toBeVisible();
~~~

Assert both Practice and Timed modes, a persistent unofficial disclaimer, best raw result labels, and a Resume action only for the active exam.

- [ ] **Step 2: Run and verify missing components fail**

Run: `npm run test:run -- src/components/catalog`
Expected: FAIL because the catalog/dialog do not exist.

- [ ] **Step 3: Implement the accessible catalog and mode dialog**

Do not load question content into the catalog bundle until a start/resume action. Restore focus to the invoking card when the dialog closes.

- [ ] **Step 4: Verify catalog behavior, keyboard flow, and responsive CSS**

Run: `npm run test:run -- src/components/catalog src/App.test.tsx`, `npm run typecheck`, and `npm run build`.
Expected: PASS; five cards render; mode choice creates the correct session.

- [ ] **Step 5: Primary review and commit**

~~~bash
git add sat-gauntlet/src/App.tsx sat-gauntlet/src/app sat-gauntlet/src/components/catalog sat-gauntlet/src/styles.css
git commit -m "feat: add advanced exam catalog"
~~~

---

### Task 7: Build the Core Exam Runner and Review Drawer

**Files:**
- Create: `sat-gauntlet/src/components/runner/ExamRunner.tsx`
- Create: `sat-gauntlet/src/components/runner/ExamRunner.test.tsx`
- Create: `sat-gauntlet/src/components/runner/RunnerHeader.tsx`
- Create: `sat-gauntlet/src/components/runner/QuestionPane.tsx`
- Create: `sat-gauntlet/src/components/runner/ChoiceList.tsx`
- Create: `sat-gauntlet/src/components/runner/SprInput.tsx`
- Create: `sat-gauntlet/src/components/runner/ModuleNavigation.tsx`
- Create: `sat-gauntlet/src/components/runner/ReviewDrawer.tsx`
- Modify: `sat-gauntlet/src/app/AppShell.tsx`
- Modify: `sat-gauntlet/src/styles.css`

**Interfaces:**
- Consumes: `Exam`, `SessionState`, `SessionAction`, `sessionReducer`, and `evaluateSpr`.
- Produces: `ExamRunner({ exam, initialSession, onPersist, onComplete, now }): JSX.Element`.

- [ ] **Step 1: Write failing interaction and accessibility tests**

Test MC selection via click, Space, and Enter; SPR typing; previous/next; flagging; elimination that cannot silently select a choice; review statuses; unanswered-submit confirmation; module submission; prior-module lock; and focus movement after navigation.

~~~tsx
expect(screen.getByRole('radiogroup', { name: /answer choices/i })).toBeVisible();
await user.keyboard('{Enter}');
expect(screen.getByRole('radio', { name: /option a/i })).toHaveAttribute('aria-checked', 'true');
expect(screen.getByRole('dialog', { name: /review module/i })).toHaveAttribute('aria-modal', 'true');
~~~

- [ ] **Step 2: Run and prove the runner tests fail**

Run: `npm run test:run -- src/components/runner`
Expected: FAIL with missing runner components.

- [ ] **Step 3: Implement a reducer-driven runner**

Render split passage/question panes when a passage exists and a single centered pane otherwise. Solutions stay hidden in Timed mode and until “Check answer” in Practice mode. All navigation persists through `onPersist`.

- [ ] **Step 4: Verify interactions, semantics, and state persistence**

Run: `npm run test:run -- src/components/runner src/session` and `npm run typecheck`.
Expected: PASS; no reducer logic is duplicated in components.

- [ ] **Step 5: Primary review and commit**

~~~bash
git add sat-gauntlet/src/app sat-gauntlet/src/components/runner sat-gauntlet/src/styles.css
git commit -m "feat: add accessible SAT exam runner"
~~~

---

### Task 8: Add Annotations, Notes, Calculator, and Math Reference

**Files:**
- Create: `sat-gauntlet/src/components/tools/AnnotationToolbar.tsx`
- Create: `sat-gauntlet/src/components/tools/AnnotationToolbar.test.tsx`
- Create: `sat-gauntlet/src/components/tools/NotesPanel.tsx`
- Create: `sat-gauntlet/src/components/tools/NotesPanel.test.tsx`
- Create: `sat-gauntlet/src/components/tools/CalculatorPanel.tsx`
- Create: `sat-gauntlet/src/components/tools/CalculatorPanel.test.tsx`
- Create: `sat-gauntlet/src/components/tools/MathReference.tsx`
- Create: `sat-gauntlet/src/components/tools/MathReference.test.tsx`
- Modify: `sat-gauntlet/src/components/runner/ExamRunner.tsx`
- Modify: `sat-gauntlet/src/styles.css`

**Interfaces:**
- Consumes: per-question `notes` and `highlights` fields in `SessionState` and dispatches existing session actions.
- Produces: `evaluateCalculator(expression: string): CalculatorResult` plus four accessible tool components.

- [ ] **Step 1: Write failing tool and dialog tests**

Assert highlight add/remove/clear does not corrupt overlapping text; notes persist by question ID; calculator handles precedence, parentheses, roots, exponents, trig degree/radian modes, divide-by-zero, and invalid tokens; calculator/reference controls are absent in Reading and Writing and present in Math; dialogs trap focus, close on Escape, and restore focus.

- [ ] **Step 2: Run and confirm missing tools fail**

Run: `npm run test:run -- src/components/tools`
Expected: FAIL with missing components/functions.

- [ ] **Step 3: Implement bundled tools without eval**

Use a small tokenized expression parser; never call JavaScript `eval` or `Function`. Keep annotation offsets against immutable passage text and serialize only ranges/color, not HTML.

- [ ] **Step 4: Verify tools, security boundary, and runner integration**

Run: `npm run test:run -- src/components/tools src/components/runner` and `npm run typecheck`. Then run `$hits = rg -n "eval\\(|new Function" src; if ($LASTEXITCODE -eq 0) { $hits; throw "Unsafe evaluator found" } elseif ($LASTEXITCODE -ne 1) { throw "Search failed" }` from `sat-gauntlet/`.
Expected: tests PASS and the safety search prints no match.

- [ ] **Step 5: Primary review and commit**

~~~bash
git add sat-gauntlet/src/components/tools sat-gauntlet/src/components/runner/ExamRunner.tsx sat-gauntlet/src/styles.css
git commit -m "feat: add offline SAT study tools"
~~~

---

### Task 9: Build Raw Diagnostics and Completed-Answer Review

**Files:**
- Create: `sat-gauntlet/src/components/results/ResultsView.tsx`
- Create: `sat-gauntlet/src/components/results/ResultsView.test.tsx`
- Create: `sat-gauntlet/src/components/results/DomainBreakdown.tsx`
- Create: `sat-gauntlet/src/components/results/PacingSummary.tsx`
- Create: `sat-gauntlet/src/components/results/AnswerReview.tsx`
- Modify: `sat-gauntlet/src/app/AppShell.tsx`
- Modify: `sat-gauntlet/src/styles.css`

**Interfaces:**
- Consumes: `AttemptResult` from `scoreAttempt` and the completed `Exam`.
- Produces: `ResultsView({ exam, result, onReturn }): JSX.Element`.

- [ ] **Step 1: Write failing zero/partial/perfect and copy tests**

~~~tsx
render(<ResultsView exam={exam} result={result} onReturn={vi.fn()} />);
expect(screen.getByText('Reading and Writing: 41 / 54')).toBeVisible();
expect(screen.getByText('Math: 32 / 44')).toBeVisible();
expect(screen.queryByText(/1600|official score|percentile/i)).not.toBeInTheDocument();
~~~

Also assert eight-domain rows, skill rows, omitted count, rushed/stalled thresholds, correct/incorrect/omitted review states, explanations, distractor rationales, and no answer reveal before a completed result exists.

- [ ] **Step 2: Run and verify results components fail**

Run: `npm run test:run -- src/components/results`
Expected: FAIL with missing components.

- [ ] **Step 3: Implement defensible diagnostics only**

Use raw values directly from `AttemptResult`. Pacing labels are descriptive, not predictive. Answer review renders sanitized text and KaTeX through the shared renderer.

- [ ] **Step 4: Verify results, copy restrictions, and integration**

Run: `npm run test:run -- src/components/results src/domain/scoreAttempt.test.ts` and `npm run typecheck`.
Expected: PASS and no scaled-score wording.

- [ ] **Step 5: Primary review and commit**

~~~bash
git add sat-gauntlet/src/app sat-gauntlet/src/components/results sat-gauntlet/src/styles.css
git commit -m "feat: add raw exam diagnostics"
~~~

---

### Task 10: Build the Authoring Toolkit, Independent Math Registry, and Audit CLI

**Files:**
- Create: `sat-gauntlet/src/content/builders.ts`
- Create: `sat-gauntlet/src/content/builders.test.ts`
- Create: `sat-gauntlet/src/content/math/validatorRegistry.ts`
- Create: `sat-gauntlet/src/content/math/validatorRegistry.test.ts`
- Create: `sat-gauntlet/src/content/math/validators/algebra.ts`
- Create: `sat-gauntlet/src/content/math/validators/advancedMath.ts`
- Create: `sat-gauntlet/src/content/math/validators/dataAnalysis.ts`
- Create: `sat-gauntlet/src/content/math/validators/geometry.ts`
- Create: `sat-gauntlet/src/content/repository.ts`
- Create: `sat-gauntlet/src/content/repository.test.ts`
- Create: `sat-gauntlet/src/content/exams/index.ts`
- Create: `sat-gauntlet/src/content/reviewReport.ts`
- Create: `sat-gauntlet/scripts/audit-content.ts`
- Modify: `sat-gauntlet/package.json`

**Interfaces:**
- Consumes: Task 2 types and Task 3 validators.
- Produces: `buildMcQuestion(input): MultipleChoiceQuestion`, `buildSprQuestion(input): SprQuestion`, `MathValidatorResult`, `MathValidator = (args: unknown) => MathValidatorResult`, `registerMathValidators(map): ValidatorRegistry`, `verifyMathQuestion(question, registry): ValidationIssue[]`, `createExamRepository(exams): ExamRepository`, and CLI `npm run audit:content -- [--exam ID] [--section reading-writing|math] [--all] [--write-report]`. Section mode imports the two section module files directly and therefore works before the full exam `index.ts` exists.

- [ ] **Step 1: Write failing builder, solver-independence, repository, and CLI tests**

Assert builders reject missing trap rationale/source/difficulty evidence; registry rejects duplicate/unknown IDs; a deliberately wrong stored key is caught because the validator recomputes the answer; repository refuses any exam with blocking issues; report output is deterministic; CLI exits nonzero for an invalid fixture.

~~~ts
const wrongKey = { ...validMathQuestion(), correctAnswer: 'D' };
expect(verifyMathQuestion(wrongKey, registry).map(i => i.code)).toContain('MATH_KEY_MISMATCH');
expect(() => createExamRepository([invalidExam])).toThrow(/blocking content/i);
~~~

- [ ] **Step 2: Run and confirm missing authoring tools fail**

Run: `npm run test:run -- src/content`
Expected: FAIL with missing builders/registry/repository.

- [ ] **Step 3: Implement the framework and representative validators**

Implement exact-rational helpers and at least two tested validator families per Math domain. The content tasks may add families, but cannot bypass `verifyMathQuestion`.

- [ ] **Step 4: Verify framework, CLI failure semantics, and empty repository build**

Run: `npm run test:run -- src/content`, `npm run typecheck`, and `npm run audit:content`.
Expected: unit tests PASS; empty repository audit reports zero loaded exams without claiming completion.

- [ ] **Step 5: Primary review and commit**

~~~bash
git add sat-gauntlet/src/content sat-gauntlet/scripts sat-gauntlet/package.json sat-gauntlet/package-lock.json
git commit -m "feat: add audited SAT content pipeline"
~~~

---

### Task 11: Author and Review Exam 11 Reading and Writing

**Files:**
- Create: `sat-gauntlet/src/content/exams/11/readingWritingModule1.ts`
- Create: `sat-gauntlet/src/content/exams/11/readingWritingModule2.ts`
- Create: `sat-gauntlet/tests/content/assertions.ts`
- Create: `sat-gauntlet/tests/content/exam-11-reading-writing.test.ts`
- Create: `sat-gauntlet/reports/content/exam-11-reading-writing.md`

**Interfaces:**
- Consumes: `buildMcQuestion`, Task 2 question types, Task 3 similarity functions, and the spec's exact Reading and Writing quotas.
- Produces: `EXAM_11_RW_MODULE_1: readonly MultipleChoiceQuestion[]`, `EXAM_11_RW_MODULE_2`, and reusable test helpers `assertReadingWritingSection(examId, m1, m2): void`, `assertMathSection(examId, m1, m2, registry): void`, `countBy(items, key)`, `domainCounts(questions)`, `subjectCounts(questions)`, `isVeryHard(question)`, `validateSources(questions)`, `sortedAnswerCounts(exam)`, `verifyEveryMathQuestion(exam, registry)`, `verifyEveryMathQuestionIn(exams, registry)`, `allQuestions(exams)`, `allRw(exams)`, and `allMath(exams)`.

- [ ] **Step 1: Write the failing Exam 11 Reading and Writing gate**

~~~ts
assertReadingWritingSection(11, EXAM_11_RW_MODULE_1, EXAM_11_RW_MODULE_2);
expect(countBy(all, 'domain')).toEqual({
  'craft-and-structure': 15,
  'information-and-ideas': 14,
  'expression-of-ideas': 11,
  'standard-english-conventions': 14,
});
expect(countBy(all, 'subject')).toEqual({
  science: 14, 'history-social-studies': 14, humanities: 13, literature: 13,
});
expect(all.filter(q => q.difficulty === 'very-hard').length).toBeGreaterThanOrEqual(22);
~~~

The helper also asserts 54 unique IDs, 27/27 modules, 25–150-word passages, four choices, complete trap/rationale maps, valid sources, no `easy`/`medium` tags, and no within-section >=0.78 similarity findings.

- [ ] **Step 2: Run and confirm the missing module exports fail**

Run: `npm run test:run -- tests/content/exam-11-reading-writing.test.ts`
Expected: FAIL because both Exam 11 module files are absent.

- [ ] **Step 3: Author the 54 original high-rigor items**

Use IDs `sat11-rw-m1-01` through `sat11-rw-m1-27` and `sat11-rw-m2-01` through `sat11-rw-m2-27`. Exam 11 emphasizes dense scientific evidence, close inference, and subtle scope/causation traps without violating the exact domain and subject quotas.

- [ ] **Step 4: Run the section audit and generate the item report**

Run: `npm run test:run -- tests/content/exam-11-reading-writing.test.ts` and `npm run audit:content -- --exam 11 --section reading-writing --write-report`.
Expected: PASS; report lists all 54 IDs, key, domain, skill, difficulty evidence, source status, and zero blocking findings.

- [ ] **Step 5: Primary item review and commit**

Primary agent reviews every key/rationale row and all sources flagged factual/public-domain, then commits:

~~~bash
git add sat-gauntlet/src/content/exams/11/readingWritingModule*.ts sat-gauntlet/tests/content sat-gauntlet/reports/content/exam-11-reading-writing.md
git commit -m "content: add exam 11 reading and writing"
~~~

---

### Task 12: Author, Independently Solve, and Assemble Exam 11 Math

**Files:**
- Create: `sat-gauntlet/src/content/exams/11/mathModule1.ts`
- Create: `sat-gauntlet/src/content/exams/11/mathModule2.ts`
- Create: `sat-gauntlet/src/content/exams/11/index.ts`
- Create: `sat-gauntlet/src/content/math/validators/exam11.ts`
- Create: `sat-gauntlet/tests/content/exam-11.test.ts`
- Create: `sat-gauntlet/reports/content/exam-11-math.md`
- Modify: `sat-gauntlet/src/content/math/validatorRegistry.ts`
- Modify: `sat-gauntlet/src/content/exams/index.ts`

**Interfaces:**
- Consumes: Exam 11 Reading and Writing exports, `buildMcQuestion`/`buildSprQuestion`, `assertMathSection`, and `verifyMathQuestion`.
- Produces: `EXAM_11_MATH_MODULE_1`, `EXAM_11_MATH_MODULE_2`, registered `exam11.*` validator IDs, and complete `EXAM_11: Exam`.

- [ ] **Step 1: Write the failing Math and full-form tests**

~~~ts
assertMathSection(11, EXAM_11_MATH_MODULE_1, EXAM_11_MATH_MODULE_2, registry);
expect(countBy(math, 'domain')).toEqual({
  algebra: 15,
  'advanced-math': 15,
  'problem-solving-and-data-analysis': 7,
  'geometry-and-trigonometry': 7,
});
expect(math.filter(q => q.format === 'mc')).toHaveLength(33);
expect(math.filter(q => q.format === 'spr')).toHaveLength(11);
expect(math.filter(q => q.isContextual)).toHaveLength(14);
expect(math.filter(q => q.difficulty === 'very-hard').length).toBeGreaterThanOrEqual(18);
expect(validateExam(EXAM_11).blocking).toEqual([]);
expect(sortedAnswerCounts(EXAM_11)).toEqual([21, 22, 22, 22]);
~~~

- [ ] **Step 2: Run and confirm the missing Math modules fail**

Run: `npm run test:run -- tests/content/exam-11.test.ts`
Expected: FAIL because Math data, validators, and `EXAM_11` do not exist.

- [ ] **Step 3: Author 44 items and independent validators**

Use IDs `sat11-math-m1-01..22` and `sat11-math-m2-01..22`. Emphasize algebraic structure, parameter constraints, multi-representation functions, and exact-value geometry. Validators recompute from `validatorArgs` and never import the question arrays.

- [ ] **Step 4: Independently solve and audit the assembled 98-question form**

Run: `npm run test:run -- tests/content/exam-11.test.ts` and `npm run audit:content -- --exam 11 --write-report`.
Expected: 44/44 Math validator matches, 98/98 schema-valid items, exact quotas, balanced keys, and zero blocking similarity findings.

- [ ] **Step 5: Primary proof review and commit**

Primary agent re-computes at least one instance of every validator family, inspects all 11 accepted-answer sets, and commits:

~~~bash
git add sat-gauntlet/src/content/exams/11 sat-gauntlet/src/content/math/validators/exam11.ts sat-gauntlet/src/content/math/validatorRegistry.ts sat-gauntlet/src/content/exams/index.ts sat-gauntlet/tests/content/exam-11.test.ts sat-gauntlet/reports/content/exam-11-math.md
git commit -m "content: add and verify exam 11 math"
~~~

---

### Task 13: Author and Review Exam 12 Reading and Writing

**Files:**
- Create: `sat-gauntlet/src/content/exams/12/readingWritingModule1.ts`
- Create: `sat-gauntlet/src/content/exams/12/readingWritingModule2.ts`
- Create: `sat-gauntlet/tests/content/exam-12-reading-writing.test.ts`
- Create: `sat-gauntlet/reports/content/exam-12-reading-writing.md`

**Interfaces:**
- Consumes: Task 11's `assertReadingWritingSection` and the shared authoring pipeline.
- Produces: `EXAM_12_RW_MODULE_1` and `EXAM_12_RW_MODULE_2`.

- [ ] **Step 1: Write the failing Exam 12 section gate**

~~~ts
assertReadingWritingSection(12, EXAM_12_RW_MODULE_1, EXAM_12_RW_MODULE_2);
expect(domainCounts(all)).toEqual([15, 14, 11, 14]);
expect(subjectCounts(all)).toEqual([14, 14, 13, 13]);
expect(all.filter(isVeryHard).length).toBeGreaterThanOrEqual(22);
expect(findNearDuplicates([...exam11Rw, ...all], 0.78)).toEqual([]);
~~~

- [ ] **Step 2: Run and verify absent modules fail**

Run: `npm run test:run -- tests/content/exam-12-reading-writing.test.ts`
Expected: FAIL on missing Exam 12 exports.

- [ ] **Step 3: Author 54 original items**

Use `sat12-rw-*` IDs. Emphasize historical/humanities argument structure, rhetorical purpose, paired-text disagreement, and boundary/form traps; do not reuse Exam 11 scenarios or vocabulary targets.

- [ ] **Step 4: Validate against Exam 11 and generate the report**

Run: `npm run test:run -- tests/content/exam-12-reading-writing.test.ts` and `npm run audit:content -- --exam 12 --section reading-writing --write-report`.
Expected: PASS with zero within- or cross-exam duplicate findings.

- [ ] **Step 5: Primary item review and commit**

~~~bash
git add sat-gauntlet/src/content/exams/12/readingWritingModule*.ts sat-gauntlet/tests/content/exam-12-reading-writing.test.ts sat-gauntlet/reports/content/exam-12-reading-writing.md
git commit -m "content: add exam 12 reading and writing"
~~~

---

### Task 14: Author, Independently Solve, and Assemble Exam 12 Math

**Files:**
- Create: `sat-gauntlet/src/content/exams/12/mathModule1.ts`
- Create: `sat-gauntlet/src/content/exams/12/mathModule2.ts`
- Create: `sat-gauntlet/src/content/exams/12/index.ts`
- Create: `sat-gauntlet/src/content/math/validators/exam12.ts`
- Create: `sat-gauntlet/tests/content/exam-12.test.ts`
- Create: `sat-gauntlet/reports/content/exam-12-math.md`
- Modify: `sat-gauntlet/src/content/math/validatorRegistry.ts`
- Modify: `sat-gauntlet/src/content/exams/index.ts`

**Interfaces:**
- Consumes: the same Math assembly interfaces as Task 12.
- Produces: `EXAM_12_MATH_MODULE_1`, `EXAM_12_MATH_MODULE_2`, `exam12.*` validators, and `EXAM_12`.

- [ ] **Step 1: Write the failing form-specific assertions**

~~~ts
assertMathSection(12, m1, m2, registry);
expect(validateExam(EXAM_12).blocking).toEqual([]);
expect(sortedAnswerCounts(EXAM_12)).toEqual([21, 22, 22, 22]);
expect(verifyEveryMathQuestion(EXAM_12, registry)).toEqual([]);
expect(findNearDuplicates([...EXAM_11.questions, ...EXAM_12.questions], 0.78)).toEqual([]);
~~~

- [ ] **Step 2: Run and verify missing Math/validator exports fail**

Run: `npm run test:run -- tests/content/exam-12.test.ts`
Expected: FAIL.

- [ ] **Step 3: Author and register 44 advanced Math items**

Use `sat12-math-*` IDs. Emphasize nonlinear models, rational/radical restrictions, function transformations, conditional probability, and multi-stage context translation.

- [ ] **Step 4: Solve, assemble, and audit**

Run: `npm run test:run -- tests/content/exam-12.test.ts` and `npm run audit:content -- --exam 12 --write-report`.
Expected: PASS with 44 validator matches and a 98-question valid form.

- [ ] **Step 5: Primary proof review and commit**

~~~bash
git add sat-gauntlet/src/content/exams/12 sat-gauntlet/src/content/math/validators/exam12.ts sat-gauntlet/src/content/math/validatorRegistry.ts sat-gauntlet/src/content/exams/index.ts sat-gauntlet/tests/content/exam-12.test.ts sat-gauntlet/reports/content/exam-12-math.md
git commit -m "content: add and verify exam 12 math"
~~~

---

### Task 15: Author and Review Exam 13 Reading and Writing

**Files:**
- Create: `sat-gauntlet/src/content/exams/13/readingWritingModule1.ts`
- Create: `sat-gauntlet/src/content/exams/13/readingWritingModule2.ts`
- Create: `sat-gauntlet/tests/content/exam-13-reading-writing.test.ts`
- Create: `sat-gauntlet/reports/content/exam-13-reading-writing.md`

**Interfaces:**
- Consumes: the shared Reading and Writing assertion and audit interfaces.
- Produces: `EXAM_13_RW_MODULE_1` and `EXAM_13_RW_MODULE_2`.

- [ ] **Step 1: Write the failing quota, rigor, and cross-exam uniqueness tests**

~~~ts
assertReadingWritingSection(13, m1, m2);
expect(all.filter(isVeryHard).length).toBeGreaterThanOrEqual(22);
expect(validateSources(all).blocking).toEqual([]);
expect(findNearDuplicates([...exam11Rw, ...exam12Rw, ...all], 0.78)).toEqual([]);
~~~

- [ ] **Step 2: Run and verify the missing data fails**

Run: `npm run test:run -- tests/content/exam-13-reading-writing.test.ts`
Expected: FAIL.

- [ ] **Step 3: Author 54 original items**

Use `sat13-rw-*` IDs. Emphasize cross-text synthesis, experimental evidence, quantitative evidence, and distractors that differ by evidence scope rather than vocabulary alone.

- [ ] **Step 4: Audit the section against Exams 11–12**

Run: `npm run test:run -- tests/content/exam-13-reading-writing.test.ts` and `npm run audit:content -- --exam 13 --section reading-writing --write-report`.
Expected: PASS with exact quotas and zero blocking findings.

- [ ] **Step 5: Primary item review and commit**

~~~bash
git add sat-gauntlet/src/content/exams/13/readingWritingModule*.ts sat-gauntlet/tests/content/exam-13-reading-writing.test.ts sat-gauntlet/reports/content/exam-13-reading-writing.md
git commit -m "content: add exam 13 reading and writing"
~~~

---

### Task 16: Author, Independently Solve, and Assemble Exam 13 Math

**Files:**
- Create: `sat-gauntlet/src/content/exams/13/mathModule1.ts`
- Create: `sat-gauntlet/src/content/exams/13/mathModule2.ts`
- Create: `sat-gauntlet/src/content/exams/13/index.ts`
- Create: `sat-gauntlet/src/content/math/validators/exam13.ts`
- Create: `sat-gauntlet/tests/content/exam-13.test.ts`
- Create: `sat-gauntlet/reports/content/exam-13-math.md`
- Modify: `sat-gauntlet/src/content/math/validatorRegistry.ts`
- Modify: `sat-gauntlet/src/content/exams/index.ts`

**Interfaces:**
- Consumes: shared Math verification and assembly interfaces.
- Produces: `EXAM_13_MATH_MODULE_1`, `EXAM_13_MATH_MODULE_2`, `exam13.*` validators, and `EXAM_13`.

- [ ] **Step 1: Write the failing Math/form assertions**

~~~ts
assertMathSection(13, m1, m2, registry);
expect(verifyEveryMathQuestion(EXAM_13, registry)).toEqual([]);
expect(validateExam(EXAM_13).blocking).toEqual([]);
expect(sortedAnswerCounts(EXAM_13)).toEqual([21, 22, 22, 22]);
~~~

- [ ] **Step 2: Run and verify absent Math files fail**

Run: `npm run test:run -- tests/content/exam-13.test.ts`
Expected: FAIL.

- [ ] **Step 3: Author and register 44 advanced Math items**

Use `sat13-math-*` IDs. Emphasize study design, margin of error, nonlinear systems, coordinate geometry, circle theorems, and exact trigonometric relationships.

- [ ] **Step 4: Independently solve and audit**

Run: `npm run test:run -- tests/content/exam-13.test.ts` and `npm run audit:content -- --exam 13 --write-report`.
Expected: PASS with 44/44 independent validator matches.

- [ ] **Step 5: Primary proof review and commit**

~~~bash
git add sat-gauntlet/src/content/exams/13 sat-gauntlet/src/content/math/validators/exam13.ts sat-gauntlet/src/content/math/validatorRegistry.ts sat-gauntlet/src/content/exams/index.ts sat-gauntlet/tests/content/exam-13.test.ts sat-gauntlet/reports/content/exam-13-math.md
git commit -m "content: add and verify exam 13 math"
~~~

---

### Task 17: Author and Review Exam 14 Reading and Writing

**Files:**
- Create: `sat-gauntlet/src/content/exams/14/readingWritingModule1.ts`
- Create: `sat-gauntlet/src/content/exams/14/readingWritingModule2.ts`
- Create: `sat-gauntlet/tests/content/exam-14-reading-writing.test.ts`
- Create: `sat-gauntlet/reports/content/exam-14-reading-writing.md`

**Interfaces:**
- Consumes: shared Reading and Writing assertion and audit interfaces.
- Produces: `EXAM_14_RW_MODULE_1` and `EXAM_14_RW_MODULE_2`.

- [x] **Step 1: Write the failing section and uniqueness assertions**

~~~ts
assertReadingWritingSection(14, m1, m2);
expect(domainCounts(all)).toEqual([15, 14, 11, 14]);
expect(all.filter(isVeryHard).length).toBeGreaterThanOrEqual(22);
expect(findNearDuplicates([...priorRw, ...all], 0.78)).toEqual([]);
~~~

- [x] **Step 2: Run and verify missing Exam 14 modules fail**

Run: `npm run test:run -- tests/content/exam-14-reading-writing.test.ts`
Expected: FAIL.

- [x] **Step 3: Author 54 original items**

Use `sat14-rw-*` IDs. Emphasize multi-clause Standard English Conventions, rhetorical synthesis with competing relevant facts, transition logic, and purpose/structure distinctions.

- [x] **Step 4: Audit against Exams 11–13**

Run: `npm run test:run -- tests/content/exam-14-reading-writing.test.ts` and `npm run audit:content -- --exam 14 --section reading-writing --write-report`.
Expected: PASS with zero blocking findings.

- [x] **Step 5: Primary item review and commit**

~~~bash
git add sat-gauntlet/src/content/exams/14/readingWritingModule*.ts sat-gauntlet/tests/content/exam-14-reading-writing.test.ts sat-gauntlet/reports/content/exam-14-reading-writing.md
git commit -m "content: add exam 14 reading and writing"
~~~

---

### Task 18: Author, Independently Solve, and Assemble Exam 14 Math

**Files:**
- Create: `sat-gauntlet/src/content/exams/14/mathModule1.ts`
- Create: `sat-gauntlet/src/content/exams/14/mathModule2.ts`
- Create: `sat-gauntlet/src/content/exams/14/index.ts`
- Create: `sat-gauntlet/src/content/math/validators/exam14.ts`
- Create: `sat-gauntlet/tests/content/exam-14.test.ts`
- Create: `sat-gauntlet/reports/content/exam-14-math.md`
- Modify: `sat-gauntlet/src/content/math/validatorRegistry.ts`
- Modify: `sat-gauntlet/src/content/exams/index.ts`

**Interfaces:**
- Consumes: shared Math verification and assembly interfaces.
- Produces: `EXAM_14_MATH_MODULE_1`, `EXAM_14_MATH_MODULE_2`, `exam14.*` validators, and `EXAM_14`.

- [x] **Step 1: Write the failing Math/form assertions**

~~~ts
assertMathSection(14, m1, m2, registry);
expect(verifyEveryMathQuestion(EXAM_14, registry)).toEqual([]);
expect(validateExam(EXAM_14).blocking).toEqual([]);
expect(sortedAnswerCounts(EXAM_14)).toEqual([21, 22, 22, 22]);
~~~

- [x] **Step 2: Run and verify absent data/validators fail**

Run: `npm run test:run -- tests/content/exam-14.test.ts`
Expected: FAIL.

- [x] **Step 3: Author and register 44 advanced Math items**

Use `sat14-math-*` IDs. Emphasize mixed function modeling, parameterized systems, equivalent rational expressions with restrictions, compounded units, and geometry/trigonometry synthesis.

- [x] **Step 4: Solve and audit**

Run: `npm run test:run -- tests/content/exam-14.test.ts` and `npm run audit:content -- --exam 14 --write-report`.
Expected: PASS with exact quotas and 44/44 validator matches.

- [x] **Step 5: Primary proof review and commit**

~~~bash
git add sat-gauntlet/src/content/exams/14 sat-gauntlet/src/content/math/validators/exam14.ts sat-gauntlet/src/content/math/validatorRegistry.ts sat-gauntlet/src/content/exams/index.ts sat-gauntlet/tests/content/exam-14.test.ts sat-gauntlet/reports/content/exam-14-math.md
git commit -m "content: add and verify exam 14 math"
~~~

---

### Task 19: Author and Review Exam 15 Reading and Writing

**Files:**
- Create: `sat-gauntlet/src/content/exams/15/readingWritingModule1.ts`
- Create: `sat-gauntlet/src/content/exams/15/readingWritingModule2.ts`
- Create: `sat-gauntlet/tests/content/exam-15-reading-writing.test.ts`
- Create: `sat-gauntlet/reports/content/exam-15-reading-writing.md`

**Interfaces:**
- Consumes: shared Reading and Writing assertion and audit interfaces.
- Produces: `EXAM_15_RW_MODULE_1` and `EXAM_15_RW_MODULE_2`.

- [x] **Step 1: Write the failing capstone section gate**

~~~ts
assertReadingWritingSection(15, m1, m2);
expect(all.filter(isVeryHard).length).toBeGreaterThanOrEqual(22);
expect(validateSources(all).blocking).toEqual([]);
expect(findNearDuplicates([...priorRw, ...all], 0.78)).toEqual([]);
~~~

- [x] **Step 2: Run and verify missing capstone modules fail**

Run: `npm run test:run -- tests/content/exam-15-reading-writing.test.ts`
Expected: FAIL.

- [x] **Step 3: Author 54 original capstone items**

Use `sat15-rw-*` IDs. Balance all prior challenge patterns but use new topics, new target vocabulary, new evidence structures, and the closest defensible distractors of the five forms.

- [x] **Step 4: Audit against all prior Reading and Writing content**

Run: `npm run test:run -- tests/content/exam-15-reading-writing.test.ts` and `npm run audit:content -- --exam 15 --section reading-writing --write-report`.
Expected: PASS with exact quotas and zero blocking findings.

- [x] **Step 5: Primary item review and commit**

~~~bash
git add sat-gauntlet/src/content/exams/15/readingWritingModule*.ts sat-gauntlet/tests/content/exam-15-reading-writing.test.ts sat-gauntlet/reports/content/exam-15-reading-writing.md
git commit -m "content: add exam 15 reading and writing"
~~~

---

### Task 20: Author, Independently Solve, and Assemble Exam 15 Math

**Files:**
- Create: `sat-gauntlet/src/content/exams/15/mathModule1.ts`
- Create: `sat-gauntlet/src/content/exams/15/mathModule2.ts`
- Create: `sat-gauntlet/src/content/exams/15/index.ts`
- Create: `sat-gauntlet/src/content/math/validators/exam15.ts`
- Create: `sat-gauntlet/tests/content/exam-15.test.ts`
- Create: `sat-gauntlet/reports/content/exam-15-math.md`
- Modify: `sat-gauntlet/src/content/math/validatorRegistry.ts`
- Modify: `sat-gauntlet/src/content/exams/index.ts`

**Interfaces:**
- Consumes: shared Math verification and assembly interfaces.
- Produces: `EXAM_15_MATH_MODULE_1`, `EXAM_15_MATH_MODULE_2`, `exam15.*` validators, and `EXAM_15`; the real repository now contains all five exams.

- [x] **Step 1: Write the failing capstone Math/form assertions**

~~~ts
assertMathSection(15, m1, m2, registry);
expect(verifyEveryMathQuestion(EXAM_15, registry)).toEqual([]);
expect(validateExam(EXAM_15).blocking).toEqual([]);
expect(sortedAnswerCounts(EXAM_15)).toEqual([21, 22, 22, 22]);
expect(repository.list().map(x => x.id)).toEqual([11, 12, 13, 14, 15]);
~~~

- [x] **Step 2: Run and verify missing capstone files fail**

Run: `npm run test:run -- tests/content/exam-15.test.ts`
Expected: FAIL.

- [x] **Step 3: Author and register 44 capstone Math items**

Use `sat15-math-*` IDs. Use new parameter structures and contexts while combining the most demanding algebra, advanced math, data reasoning, and geometry/trigonometry skills from the prior forms.

- [x] **Step 4: Solve, assemble, and audit**

Run: `npm run test:run -- tests/content/exam-15.test.ts` and `npm run audit:content -- --exam 15 --write-report`.
Expected: PASS with 44 validator matches, 98 valid items, and all five repository IDs available.

- [x] **Step 5: Primary proof review and commit**

~~~bash
git add sat-gauntlet/src/content/exams/15 sat-gauntlet/src/content/math/validators/exam15.ts sat-gauntlet/src/content/math/validatorRegistry.ts sat-gauntlet/src/content/exams/index.ts sat-gauntlet/tests/content/exam-15.test.ts sat-gauntlet/reports/content/exam-15-math.md
git commit -m "content: add and verify exam 15 math"
~~~

---

### Task 21: Run the Cross-Exam 490-Item Integrity Audit

**Files:**
- Create: `sat-gauntlet/tests/content/all-exams.test.ts`
- Create: `sat-gauntlet/reports/content/full-audit.json`
- Create: `sat-gauntlet/reports/content/full-audit.md`
- Modify: any `sat-gauntlet/src/content/exams/**` item that fails the audit
- Modify: any `sat-gauntlet/src/content/math/validators/**` solver that fails independent verification

**Interfaces:**
- Consumes: repository with Exams 11–15, `validateExamSet`, `findNearDuplicates`, and the complete validator registry.
- Produces: deterministic machine-readable and human-readable all-content audit reports with zero blocking findings.

- [x] **Step 1: Write the failing aggregate acceptance test**

~~~ts
const exams = repository.list().map(({ id }) => repository.get(id));
expect(exams).toHaveLength(5);
expect(exams.flatMap(e => e.questions)).toHaveLength(490);
expect(allRw(exams)).toHaveLength(270);
expect(allMath(exams)).toHaveLength(220);
expect(new Set(allQuestions(exams).map(q => q.id)).size).toBe(490);
expect(validateExamSet(exams).blocking).toEqual([]);
expect(verifyEveryMathQuestionIn(exams, registry)).toEqual([]);
expect(findNearDuplicates(allQuestions(exams), 0.78)).toEqual([]);
~~~

Also assert exactly 435 MC and 55 SPR across the five forms, at least 200 very-hard items, 70 contextual Math items, five balanced answer distributions, no key pattern violations, complete source metadata, and no forbidden official/scaled-score claims in content.

- [x] **Step 2: Run the audit test and record every real finding**

Run: `npm run test:run -- tests/content/all-exams.test.ts` and `npm run audit:content -- --all --write-report`.
Expected initially: FAIL if any cross-exam duplicate, pattern, validator, source, quota, or wording issue remains; save the exact failure list before editing.

- [x] **Step 3: Remediate each finding at the owning item or validator**

Do not weaken thresholds, add allowlists for convenience, or change tests to bless a failure. Replace or correct the content, rationale, key, source, or solver that caused the finding.

- [x] **Step 4: Re-run the full content and unit gates**

Run: `npm run audit:content -- --all --write-report`, `npm run test:run -- tests/content src/content src/domain`, and `npm run typecheck`.
Expected: zero blocking findings; 490/490 schema-valid; 220/220 Math validator matches.

- [x] **Step 5: Primary report review and commit**

Primary agent compares the JSON and Markdown totals to the spec and checks a sample from every domain/exam before committing:

~~~bash
git add sat-gauntlet/src/content sat-gauntlet/tests/content/all-exams.test.ts sat-gauntlet/reports/content/full-audit.*
git commit -m "test: certify all 490 gauntlet questions"
~~~

---

### Task 22: Add Real-Browser Workflows, Responsive Checks, and Accessibility Gates

**Files:**
- Create: `sat-gauntlet/playwright.config.ts`
- Create: `sat-gauntlet/tests/e2e/catalog-practice.spec.ts`
- Create: `sat-gauntlet/tests/e2e/timed-resume.spec.ts`
- Create: `sat-gauntlet/tests/e2e/module-lock-results.spec.ts`
- Create: `sat-gauntlet/tests/e2e/accessibility-responsive.spec.ts`
- Modify: UI files only when a real-browser failure proves a defect
- Modify: `sat-gauntlet/package.json`

**Interfaces:**
- Consumes: production-like Vite server, complete repository, persisted session API, and all UI components.
- Produces: `npm run test:e2e` with deterministic desktop/mobile workflows and console-error collection.

- [x] **Step 1: Write failing Playwright workflows**

Cover:

- Catalog shows exactly Exams 11–15 and the disclaimer.
- Practice Exam 11: answer MC and SPR, eliminate, flag, highlight, note, reload, and resume with all state preserved.
- Timed Exam 12: advance the browser clock to zero, submit once, lock the prior module, complete the 10-minute break, and expose Math-only tools.
- Complete a seeded Exam 13 attempt and verify raw/domain/pacing results plus answer review.
- Keyboard-only start, answer, review, modal close/focus restoration, and navigation.
- 360×800, 768×1024, and 1440×900 viewports with no horizontal page overflow or clipped primary controls.
- Reduced-motion mode and zero uncaught page errors.

- [x] **Step 2: Run and verify the new browser suite exposes missing integration**

Run: `npm run test:e2e`
Expected initially: at least one FAIL until the complete repository is wired into `AppShell` and browser-specific focus/timer behavior is correct.

- [x] **Step 3: Fix only observed integration and accessibility defects**

Connect the real repository, session persistence, result completion, and route flow. Preserve the pure interfaces already reviewed; do not move business rules into Playwright-only hooks.

- [x] **Step 4: Run desktop/mobile E2E plus unit regression**

Run: `npm run test:e2e`, `npm run test:run`, `npm run typecheck`, and `npm run build`.
Expected: all PASS; Playwright reports no console/page errors and all viewport assertions pass.

- [x] **Step 5: Primary visual review and commit**

Primary agent launches `npm run dev` and visually checks one Reading and Writing item, one Math MC, one Math SPR, the review drawer, calculator, and results at desktop/mobile widths. The product currently has one light theme; the dark OS color preference was checked and leaves the layout legible. No separate dark theme was added. Then commit:

~~~bash
git add sat-gauntlet
git commit -m "test: cover gauntlet browser workflows"
~~~

---

### Task 23: Document, Regress, and Package the Completed Project

**Progress note (2026-12-03):** README, contract test, `preview`/`check` scripts, and final-verification report are complete. Task 22's rerun passed E2E 7/7, typecheck, build, audit, and guard. Task 23's documentation test asserts README requirements and package `check` composition (2/2); `npm run check` passes 530 tests, aggregate audit, build, and protected guard. Clean install passed with zero vulnerabilities. Root regression commands passed 374/374, 602/602, 78/78, and 1,007/1,007; protected diff and whitespace checks are clean. See `.superpowers/sdd/2026-11-24-sat-gauntlet-five-exams/task-23-report.md` for command output details.

**Files:**
- Create: `sat-gauntlet/README.md`
- Create: `sat-gauntlet/reports/final-verification.md`
- Create: `sat-gauntlet/src/app/documentation.test.ts`
- Modify: `sat-gauntlet/package.json` only if the final `check` composition is incomplete

**Interfaces:**
- Consumes: every prior task and the protected-root baseline.
- Produces: reproducible setup/verification instructions and one final verification report.

- [x] **Step 1: Write the failing documentation and release checks**

Add a small test that reads `README.md` and requires: install, dev, test, content audit, E2E, build, preview, storage key, raw-scoring limitation, unofficial disclaimer, and protected-current-project sections. Add `npm run check` assertions for typecheck, unit/component/content tests, full audit, build, and preservation guard.

- [x] **Step 2: Run and verify missing documentation/check composition fails**

Run: `npm run test:run -- src/app/documentation.test.ts` and `npm run check`.
Expected: FAIL until README and the complete check pipeline exist.

- [x] **Step 3: Write the README and final verification report**

Document exact PowerShell commands from a clean checkout. Record dependency versions, exam totals, audit totals, E2E viewports, known limitation that forms are deliberately harder/fixed-route, and no official score conversion.

- [x] **Step 4: Execute the complete new-and-current regression matrix**

From `sat-gauntlet/` run:

~~~powershell
npm ci
npm run typecheck
npm run test:run
npm run audit:content -- --all --write-report
npm run build
npm run test:e2e
npm run guard:current
~~~

From the repository root run:

~~~powershell
node verify_app.js
node test_challenger_fix_2.js
node test_ui_a11y_challenger2.js
node solve_all_tests.js
git diff --exit-code -- index.html serve_app.js verify_app.js solve_all_tests.js tests_challenger_2.js test_challenger_fix_2.js test_ui_a11y_challenger2.js challenge_tests
git diff --check
~~~

Expected: new app checks all PASS; current app remains 374/374, 602/602, 78/78, and 1,007/1,007; protected-root diff is empty.

- [x] **Step 5: Primary final audit and commit**

Review `dist/` output, `full-audit` totals, Playwright report, final verification report, and `git status`. Then commit:

~~~bash
git add sat-gauntlet/README.md sat-gauntlet/reports sat-gauntlet/package.json sat-gauntlet/package-lock.json
git commit -m "docs: finalize SAT gauntlet verification"
~~~

The branch is ready for user acceptance only after this task passes without waivers.
