# Task 9 RED — Raw diagnostics and completed-answer review

## Test scope

Added `sat-gauntlet/src/components/results/ResultsView.test.tsx` only. The suite covers zero, partial (41/54 Reading and Writing; 32/44 Math), and perfect raw results; all eight domains and fixture skills; omitted counts; descriptive pacing boundaries (positive times below 15 seconds are rushed, 15–299 seconds are steady, and 300 seconds or more are stalled; zero/absent timing is unrecorded); correct, incorrect, and omitted MC/SPR review; explanations and distractor rationales; KaTeX output with inert hostile prose/links; the return action; and AppShell hiding full answer review during an incomplete attempt.

Fixtures use `validExam`, typed question fixtures, and `scoreAttempt`. No production code or styles were changed, and no commit was created.

## RED check

Command, run from `sat-gauntlet/`:

```text
npm run test:run -- src/components/results
```

Exact output:

```text

> sat-gauntlet-11-15@1.0.0 test:run
> vitest run src/components/results


 RUN  v5.1.1 C:/Users/MIKE/.codex/worktrees/sat-gauntlet-five-exams/WORKSTATION/sat-gauntlet

 ❯ src/components/results/ResultsView.test.tsx (0 test)

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯ Failed Suites 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  src/components/results/ResultsView.test.tsx [ src/components/results/ResultsView.test.tsx ]
Error: Failed to resolve import "./ResultsView" from "src/components/results/ResultsView.test.tsx". Does the file exist?
  Plugin: vite:import-analysis
  File: C:/Users/MIKE/.codex/worktrees/sat-gauntlet-five-exams/WORKSTATION/sat-gauntlet/src/components/results/ResultsView.test.tsx:10:28
  7  |  import { savePersistedState } from "../../storage/attemptStore";
  8  |  import { validExam, validMathQuestion, validQuestion, validSprQuestion } from "../../test/fixtures";
  9  |  import { ResultsView } from "./ResultsView";
     |                               ^
  10 |  var _jsxFileName = "C:/Users/MIKE/.codex/worktrees/sat-gauntlet-five-exams/WORKSTATION/sat-gauntlet/src/components/re...
  11 |  import { jsxDEV as _jsxDEV } from "react/jsx-dev-runtime";
 ❯ TransformPluginContext._formatLog node_modules/vite/dist/node/chunks/node.js:8865:39
 ❯ TransformPluginContext.error node_modules/vite/dist/node/chunks/node.js:8862:14
 ❯ resolveId node_modules/vite/dist/node/chunks/node.js:26552:18
 ❯ node_modules/vite/dist/node/chunks/node.js:26651:23
 ❯ TransformPluginContext.transform node_modules/vite/dist/node/chunks/node.js:26624:4
 ❯ EnvironmentPluginContainer.transform node_modules/vite/dist/node/chunks/node.js:8636:14
 ❯ loadAndTransform node_modules/vite/dist/node/chunks/node.js:20112:26

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  no tests
   Start at  00:22:49
   Duration  1.30s (environment 83%, setup 16%, worker 1%, transform 1%)
```

## GREEN evidence

- Focused result and scorer check — `npm run test:run -- src/components/results src/domain/scoreAttempt.test.ts`: **PASS**, 2 files / 17 tests.
- AppShell, catalog, runner, and app integration — `npm run test:run -- src/components/catalog src/components/runner src/App.test.tsx`: **PASS**, 4 files / 64 tests.
- TypeScript — `npm run typecheck`: **PASS**.
- Production build — `npm run build`: **PASS**; KaTeX and its fonts are bundled locally. Vite reports the generated 565.62 kB JavaScript chunk exceeds its 500 kB advisory threshold (170.17 kB gzip).
- Full suite — `npm run test:run`: **PASS**, 19 files / 233 tests.
- Protected-file guard — `npm run guard:current`: **PASS**, all 19 files unchanged.
- Production copy scan — no 200–800 / 400–1600 score ranges, “official score”, percentile, or prediction claims found in the results, renderer, shell, catalog, or stylesheet files.
- `git diff --cached --check`: **PASS**. Staged scope is ten files: the four planned result components/test, AppShell and styles, plus SafeText and the existing catalog component/test. The catalog scope expansion adds a history action because the catalog previously had no way to open a completed answer review.

## Concerns

- Vite's chunk-size advisory is the only verification warning. The build succeeded and the math renderer remains offline/local; splitting the results/KaTeX bundle can be considered separately.
- Results are opened only after re-reading local storage and matching both exam and attempt IDs. Review actions are hidden while an attempt is active or the current completed state is unsaved; missing exam content fails closed.
- Commit: `9aae4f0` (`feat: add raw exam diagnostics`).

# Task 9 fix round 1 — RED regressions

## Scope

Added regression coverage for source-preserving safe math rendering (currency, malformed delimiters, invalid TeX, denied benign/unsafe links, and valid formulas); all completed history review actions and selected-attempt dispatch; normal-completion and terminal-recovery identity collisions across exams; closing an open result after a relevant storage event when durable storage cannot be read; narrow-card wrapping for a 120-digit SPR response; keyboard entry/return focus and tab continuity; and suppressing distractor rationales on the keyed answer. No production implementation was changed before this RED run.

## RED check

Command, run from `sat-gauntlet/`:

```text
npm run test:run -- src/components/content/SafeText.test.tsx src/components/results src/components/catalog src/components/runner
```

Exact summary:

```text
Test Files  4 failed | 1 passed (5)
     Tests  12 failed | 70 passed (82)
Exit code 1
```

The failures identify the intended existing gaps: SafeText currency/source fallback (4 assertions), catalog history button access, incorrect keyed-option rationale, missing response wrapping, route history/focus/storage behavior, and both normal and recovered cross-exam attempt-ID collisions. Remaining 70 checks passed; no unrelated failure was observed.

# Task 9 fix round 1 — GREEN evidence

## Findings addressed

- SafeText now reserves unambiguous `\\(...\\)`, `\\[...\\]`, and `$$...$$` delimiters for math, renders ordinary text (including `$10–$20`) literally, and falls back to the exact delimited source on KaTeX errors or trust-sensitive commands. KaTeX remains bundled locally with `trust: false`; generated markup is only used for accepted KaTeX output.
- Catalog history now renders a separate numbered Review action per completed attempt. AppShell opens the selected exam/attempt pair and restores focus to that exact action on return.
- Normal finalization and terminal recovery now deduplicate by `(examId, attemptId)`.
- An unreadable durable-state recheck on a relevant storage event immediately closes the open result view.
- Answer-review rationale is suppressed for the keyed choice. Submitted response text has wrapping and minimum-width safeguards.
- Results entry focuses the results heading; keyboard regression covers Enter activation, return focus, and next-tab continuity.

## Verification

- Regression scope — `npm run test:run -- src/components/content/SafeText.test.tsx src/components/results src/components/catalog src/components/runner`: **PASS**, 5 files / 82 tests.
- Required result/scorer suite — `npm run test:run -- src/components/results src/domain/scoreAttempt.test.ts`: **PASS**, 2 files / 19 tests.
- Catalog, runner, and App integration — `npm run test:run -- src/components/catalog src/components/runner src/App.test.tsx`: **PASS**, 4 files / 66 tests.
- Full suite — `npm run test:run`: **PASS**, 20 files / 242 tests.
- TypeScript — `npm run typecheck`: **PASS**.
- Production build — `npm run build`: **PASS**. Vite reports the 566.23 kB minified JavaScript chunk exceeds its 500 kB advisory threshold (170.40 kB gzip).
- Protected-file guard — `npm run guard:current`: **PASS**, all 19 protected files unchanged.
- Production copy scan across AppShell, catalog, SafeText, result components, and styles — **PASS**, no prohibited raw-to-scaled score ranges, official-score wording, percentile, or prediction claims.
- `git diff --check`: **PASS**.

## Scope and concerns

Changed production files are AppShell, ExamCatalog, SafeText, AnswerReview, ResultsView, and `src/styles.css`; coverage changed in ExamCatalog, ResultsView, and ExamRunner tests, with a new focused SafeText test. This is the authorized Task 9 scope plus the already ruled-in SafeText renderer and catalog history action. No Task 8 or protected root file changed. The only verification warning is Vite's chunk-size advisory. The response-wrap regression checks the actual stylesheet declarations; a native 360px visual confirmation remains for primary review.

Commit: `2a1d001` (`fix: harden raw result review`). The working tree is clean for tracked files. Native 360px visual confirmation remains for primary review.

# Task 9 fix round 2 — RED regressions

## Scope

Added focused tests for paired single-dollar variable/TeX rendering, ambiguous currency and numeric pairs, unmatched delimiters, invalid TeX and denied link fallback, and continued rendering of `$$...$$`, `\\(...\\)`, and `\\[...\\]`. Added direct catalog and persisted AppShell coverage for lone high/low surrogates, a replacement character, delimiter-like IDs, distinct button identities, correct history dispatch, and exact keyboard focus restoration. No production files were changed before this RED run.

## RED check

Command, run from `sat-gauntlet/`:

```text
npm run test:run -- src/components/content/SafeText.test.tsx src/components/catalog/ExamCatalog.test.tsx src/components/results/ResultsView.test.tsx -t 'currency ranges|single-dollar|explicit math delimiters|arbitrary UTF-16|surrogate and delimiter-like'
```

Exact summary:

```text
Test Files  3 failed (3)
     Tests  3 failed | 4 passed | 34 skipped (41)
Exit code 1
```

The expected failures are single-dollar formulas not producing MathML and both catalog/AppShell surrogate attempts throwing `URIError: URI malformed` at `encodeURIComponent` in `reviewResultButtonId`.

## Task 9 fix round 2 — GREEN evidence

### Findings addressed

- SafeText now considers paired single-dollar text math only when the inner expression is unambiguous (a variable/math expression or TeX command). Currency and numeric-looking pairs remain literal. Malformed delimiters, KaTeX parse failures, and trust-sensitive commands preserve the original source. `trust: false` remains enabled; generated KaTeX output is still the only HTML inserted, and ordinary content remains React text.
- Catalog review action IDs now encode each UTF-16 code unit as fixed-width hexadecimal and include the source length. This avoids URI encoding exceptions for lone surrogates and prevents delimiter-like IDs from colliding. The persisted AppShell route returns to the exact activated history action; the new test also verifies keyboard continuation to the next history action.

### Verification

- Narrow round-two regressions — `npm run test:run -- src/components/content/SafeText.test.tsx src/components/catalog/ExamCatalog.test.tsx src/components/results/ResultsView.test.tsx -t 'currency ranges|single-dollar|explicit math delimiters|arbitrary UTF-16|surrogate and delimiter-like'`: **PASS**, 3 files / 7 tests (34 skipped).
- Expanded Task 9 regression scope — `npm run test:run -- src/components/content/SafeText.test.tsx src/components/results src/components/catalog src/components/runner`: **PASS**, 5 files / 88 tests.
- Required result/scorer suite — `npm run test:run -- src/components/results src/domain/scoreAttempt.test.ts`: **PASS**, 2 files / 20 tests.
- Catalog, runner, and App integration — `npm run test:run -- src/components/catalog src/components/runner src/App.test.tsx`: **PASS**, 4 files / 67 tests.
- Full suite — `npm run test:run`: **PASS**, 20 files / 248 tests.
- TypeScript — `npm run typecheck`: **PASS**.
- Production build — `npm run build`: **PASS**; bundled KaTeX remains offline. Vite reports the generated 566.79 kB JavaScript chunk exceeds its 500 kB advisory threshold (170.66 kB gzip).
- Protected-file guard — `npm run guard:current`: **PASS**, all 19 files unchanged.
- Production copy scan — **PASS**, no 200–800 / 400–1600 raw-to-scaled score ranges, “official score”, percentile, or prediction language in production results, renderer, shell, catalog, or stylesheet files.
- `git diff --check`: **PASS**.

### Scope and concerns

Round-two implementation changed only `src/components/content/SafeText.tsx` and `src/components/catalog/ExamCatalog.tsx`; focused regressions changed `SafeText.test.tsx`, `ExamCatalog.test.tsx`, and `ResultsView.test.tsx`. The first production-only scan was rerun with explicit production filenames after a broad directory scan also matched a negative-copy test assertion; the production-only scan passed. The only remaining verification warning is Vite's existing KaTeX-related chunk-size advisory. The round-one native 360 px visual confirmation is still for primary review.

Commit: `c4f7de4` (`fix: support safe math and UTF-16 attempt IDs`).

# Task 9 fix round 3 — RED regressions

## Scope

Expanded the SafeText tests for prices preceding each supported formula delimiter, multiple prices before and between formulas, mixed-content order, function notation, implicit multiplication, multi-letter variables with operators, equations with `\text`, numeric-only/currency-like pairs, and escaped dollar signs. The committed parser at `c4f7de4` was checked after correcting a missing close delimiter in the mixed-sequence fixture.

## RED check

Command, run from `sat-gauntlet/`:

```text
npm run test:run -- src/components/content/SafeText.test.tsx
```

Exact summary against the committed parser:

```text
Test Files  1 failed (1)
     Tests  9 failed | 14 passed (23)
Exit code 1
```

The intended failures were all four price-before-formula cases, the mixed sequence, and `$f(x)$`, `$2x$`, `$xy+2$`, and `$x=\text{constant}$` rendering.

# Task 9 fix round 3 — GREEN evidence

## Findings addressed

- Single-dollar scanning now stops before an intervening explicit `$$`, `\(...\)`, or `\[...\]` delimiter. When a single-dollar candidate is ambiguous or unmatched, the scanner emits only that dollar as text and resumes from the next character, so a later formula remains discoverable and text order is retained.
- The conservative classifier now recognizes function notation, number-variable products, equations, and expressions containing ordinary math operators/grouping. Numeric-only pairs, currency-like pairs, escaped dollars, and prose fragments remain literal. Invalid TeX and trust-sensitive commands still preserve the original delimited source; KaTeX remains local with `trust: false`.

## Verification

- SafeText — `npm run test:run -- src/components/content/SafeText.test.tsx`: **PASS**, 1 file / 23 tests.
- Expanded Task 9 regression scope (prior 88-test scope plus round-three cases) — `npm run test:run -- src/components/content/SafeText.test.tsx src/components/results src/components/catalog src/components/runner`: **PASS**, 5 files / 102 tests.
- Required result/scorer suite — `npm run test:run -- src/components/results src/domain/scoreAttempt.test.ts`: **PASS**, 2 files / 20 tests.
- Catalog, runner, and App integration — `npm run test:run -- src/components/catalog src/components/runner src/App.test.tsx`: **PASS**, 4 files / 67 tests.
- Full suite — `npm run test:run`: **PASS**, 20 files / 262 tests.
- TypeScript — `npm run typecheck`: **PASS**.
- Production build — `npm run build`: **PASS**; bundled KaTeX remains offline. Vite reports the generated 567.18 kB JavaScript chunk exceeds its 500 kB advisory threshold (170.75 kB gzip).
- Protected-file guard — `npm run guard:current`: **PASS**, all 19 files unchanged.
- Production copy scan — **PASS**, no 200–800 / 400–1600 raw-to-scaled score ranges, “official score”, percentile, or prediction language in production results, renderer, shell, catalog, or stylesheet files.
- `git diff --check`: **PASS**.

## Scope and concerns

Only `src/components/content/SafeText.tsx` and its focused test changed in this round. The sole verification warning is Vite's existing KaTeX-related chunk-size advisory. Native 360 px visual confirmation remains for primary review.

Commit: `25be798` (`fix: preserve formulas after currency text`).

# Task 9 fix round 4 — RED regressions

## Scope

Added SafeText regressions for a price before an inline formula in parentheses, multiple prices before parenthesized and bracketed formulas, unclosed and mismatched grouping, an unclosed TeX brace, prose words mixed with an operator, balanced nested grouping and `\\frac` braces, and an escaped currency marker before a later formula. Assertions check the exact text/math segment order and confirm that malformed or prose candidates do not create KaTeX output.

## RED check

Command, run from `sat-gauntlet/` against `25be798`:

```text
npm run test:run -- src/components/content/SafeText.test.tsx -t 'currency phrase|multiple prices around|structurally unbalanced|prose words plus|balanced nested|escaped currency marker'
```

Exact summary:

```text
Test Files  1 failed (1)
     Tests  5 failed | 3 passed | 23 skipped (31)
Exit code 1
```

The failures showed the price opening dollar pairing with the formula's opening dollar, incorrect segmentation around multiple prices, unbalanced parentheses rendering as math, and prose words plus `+` rendering as math. The unclosed TeX brace and balanced TeX/nesting and escaped-currency cases also ran in this focused check.

# Task 9 fix round 4 — GREEN evidence

## Findings addressed

- Single-dollar candidates are now rejected unless `()`, `[]`, and `{}` are properly nested and balanced, ignoring escaped grouping characters. A rejected candidate emits only its opening dollar and scanning resumes, so the later `$x+2$` is found and rendered.
- The conservative classifier rejects multiword prose paired with an operator while preserving single identifiers, function notation, nested expressions, and TeX commands such as `\\frac`.
- Source outside accepted math remains literal React text; KaTeX still runs locally with `trust: false`. Invalid and trust-denied TeX continues to fall back to its exact source, with no arbitrary HTML insertion.

## Verification

- SafeText focused — `npm run test:run -- src/components/content/SafeText.test.tsx`: **PASS**, 1 file / 31 tests.
- Expanded Task 9 regression scope — `npm run test:run -- src/components/content/SafeText.test.tsx src/components/results src/components/catalog src/components/runner`: **PASS**, 5 files / 110 tests.
- Required result/scorer suite — `npm run test:run -- src/components/results src/domain/scoreAttempt.test.ts`: **PASS**, 2 files / 20 tests.
- Catalog, runner, and App integration — `npm run test:run -- src/components/catalog src/components/runner src/App.test.tsx`: **PASS**, 4 files / 67 tests.
- Full suite — `npm run test:run`: **PASS**, 20 files / 270 tests.
- TypeScript — `npm run typecheck`: **PASS**.
- Production build — `npm run build`: **PASS**; Vite retains the existing chunk-size advisory at 567.67 kB minified (170.95 kB gzip).
- Production copy scan across AppShell, catalog, SafeText, result components, and styles — **PASS**, no prohibited raw-to-scaled score ranges, official-score language, percentile, or prediction wording found.
- Protected-file guard — `npm run guard:current`: **PASS**, all 19 files unchanged.
- `git diff --check`: **PASS**.

## Scope

Only `src/components/content/SafeText.tsx`, its focused test, and this report changed in this round.

# Task 9 fix round 5 — RED regressions

## Scope

Added boundary tests for compact and spaced algebra using both short and longer named variables; a currency amount before a spaced single-dollar formula; prose word sequences adjacent without mathematical operators; all four standard interval endpoint combinations; signed, infinite, and TeX endpoints; an interval nested inside a larger expression; and malformed or unclosed grouping around interval-like syntax. The tests also retain the round-four currency, exact-source, trust-denial, and source-order coverage.

## RED check

Command, run from `sat-gauntlet/` against `99de628`:

```text
npm run test:run -- src/components/content/SafeText.test.tsx -t 'price literal before a later|algebraic tokens with operator spacing|prose with operators|standard interval notation|malformed interval grouping'
```

Exact summary:

```text
Test Files  1 failed (1)
     Tests  8 failed | 19 passed | 27 skipped (54)
Exit code 1
```

The failures reproduce the requested regressions: `$ab = cd$`, `$xy + z$`, `$price + tax$`, and `$length + width$` were treated as prose; half-open and nested intervals were rejected by strict delimiter matching. The currency-before-spaced-formula case, compact named-variable algebra, and prose-without-math-structure boundaries also ran in this selection.

# Task 9 fix round 5 — GREEN evidence

## Findings addressed

- Algebra classification accepts arbitrary-length identifiers when real mathematical operators or grouping connect the expression. It rejects adjacent word sequences separated only by whitespace, keeping prose such as `$The answer is x+2$` literal without an identifier-length rule or word allowlist. Compact and spaced named-variable equations and operations remain mathematical.
- Group validation tracks commas at each open delimiter. It accepts mismatched `(`/`[` endpoints only when that level contains an interval comma, supporting `[a,b)`, `(a,b]`, `[a,b]`, and `(a,b)` while still rejecting mismatches without an interval comma, unclosed intervals, and extra closers. Nested groups and TeX-braced, signed, and infinite endpoints remain supported.
- The renderer continues to preserve exact source on rejected or invalid TeX, leaves KaTeX trust disabled, and renders denied links inert.

## Verification

- Focused SafeText — `npm run test:run -- src/components/content/SafeText.test.tsx`: **PASS**, 1 file / 54 tests.
- Expanded Task 9 regression scope — `npm run test:run -- src/components/content/SafeText.test.tsx src/components/results src/components/catalog src/components/runner`: **PASS**, 5 files / 133 tests.
- Required result/scorer suite — `npm run test:run -- src/components/results src/domain/scoreAttempt.test.ts`: **PASS**, 2 files / 20 tests.
- Catalog, runner, and App integration — `npm run test:run -- src/components/catalog src/components/runner src/App.test.tsx`: **PASS**, 4 files / 67 tests.
- Full suite — `npm run test:run`: **PASS**, 20 files / 293 tests.
- TypeScript — `npm run typecheck`: **PASS**.
- Production build — `npm run build`: **PASS**; KaTeX remains bundled locally. Vite reports its chunk-size advisory at 568.24 kB minified (171.14 kB gzip).
- Production copy scan across AppShell, catalog, SafeText, result components, and styles — **PASS**, no prohibited raw-to-scaled score ranges, official-score wording, percentile, or prediction claims.
- Protected-file guard — `npm run guard:current`: **PASS**, all 19 protected files unchanged.
- `git diff --check`: **PASS**.

## Scope

Only `sat-gauntlet/src/components/content/SafeText.tsx`, its focused test, and this report changed in this round.

# Task 10 opening carryover — RED

## Scope

Added seven focused rendering cases to `SafeText.test.tsx` for the ledger's Task 9 carryover: five SAT formulas with spaced implicit multiplication, a function with a coefficient and parenthesized factor, and a linear equation with spaced numeric coefficients. The narrow selection also ran the existing named-variable operation, real-prose rejection, currency, and currency/formula order-safety cases. No production code changed.

## RED check

Command, run from `sat-gauntlet/` at `c06e1fe`:

```text
npm run test:run -- src/components/content/SafeText.test.tsx -t "spaced implicit products|algebraic tokens with operator spacing|prose words plus an operator|prose with operators|price literal before a later|currency phrase literal|multiple prices around|ordinary currency ranges|ambiguous single-dollar|unmatched single-dollar|preserves order across multiple prices|formula after an escaped currency marker|balanced nested grouping and TeX braces after a currency amount"
```

Exact test summary:

```text
Test Files  1 failed (1)
     Tests  4 failed | 33 passed | 24 skipped (61)
Exit code 1
```

The only failures were `$y = m x + b$`, `$A = l w$`, `$d = r t$`, and `$F = m a$`; each produced no MathML where one was expected. The perimeter equation, function/coefficient/parenthesized-product case, and spaced numeric-coefficient equation rendered. All 33 other selected assertions passed, including existing named-variable operations, prose sequences, and currency/formula pairing and ordering checks, including escaped currency and nested formulas.

# Task 10 opening carryover — GREEN

## Findings addressed

- SafeText now accepts whitespace-separated single-letter factors when the candidate also has mathematical structure (an operator or grouping) or a spaced numeric coefficient. Multi-letter prose sequences still fail the adjacency guard, and bare sequences such as `$a b c$` remain literal without math syntax.
- Regression coverage includes the five SAT formulas from the carryover, function/coefficient/group products, a no-equality sum, three factors in an equation, a spaced numeric coefficient, TeX Greek variables, prose initials/words, named-variable operations, currency pairing/order, malformed grouping, intervals, and denied links. Rendering still uses local KaTeX with trust disabled and preserves source on rejection.

## Verification

- Focused SafeText — `npm run test:run -- src/components/content/SafeText.test.tsx`: **PASS**, 1 file / 68 tests.
- Expanded Task 9 scope — `npm run test:run -- src/components/content/SafeText.test.tsx src/components/results src/components/catalog src/components/runner`: **PASS**, 5 files / 147 tests.
- Required result/scorer suite — `npm run test:run -- src/components/results src/domain/scoreAttempt.test.ts`: **PASS**, 2 files / 20 tests.
- Catalog, runner, and App integration — `npm run test:run -- src/components/catalog src/components/runner src/App.test.tsx`: **PASS**, 4 files / 67 tests.
- Full suite — `npm run test:run`: **PASS**, 20 files / 307 tests.
- TypeScript — `npm run typecheck`: **PASS**.
- Production build — `npm run build`: **PASS**; Vite reports the existing chunk-size advisory at 568.39 kB minified (171.19 kB gzip).
- Production copy scan across AppShell, catalog, result components, SafeText, and styles, excluding tests — **PASS**, no prohibited raw-to-scaled score ranges, official-score wording, percentile, or prediction claims.
- Protected-file guard — `npm run guard:current`: **PASS**, all 19 protected files unchanged.
- `git diff --check`: **PASS**.

## Scope

Only `SafeText.tsx`, its focused test, and this report changed for the carryover. The planned Task 10 authoring toolkit has not started.

# Task 10 opening carryover — fix round 1 RED

## Scope

Added regressions for the exact U.S. abbreviation/superscript and later-formula mispair cases, U.S./U.K./No./Jr. punctuation, and initials followed by editorial or suffix parentheses. No production code changed before this RED run.

## RED check

Command, run from `sat-gauntlet/` at `bf5eab1`:

```text
npm run test:run -- src/components/content/SafeText.test.tsx -t "currency abbreviation before a superscript formula|currency plus an abbreviation literal|initials and prose parentheses literal"
```

Exact summary:

```text
Test Files  1 failed (1)
     Tests  5 failed | 3 passed | 68 skipped (76)
Exit code 1
```

The failures were the superscript formula after `$5 U.S.`, the `$5 U.S.,$x$` and `$5 U.K.,$x$` formula-resumption cases, `$J R (editor)$`, and `$A B (Jr.)$`. No./Jr. currency punctuation and the longer parenthetical-phrase case passed this selection.

# Task 10 opening carryover — fix round 1 GREEN

## Findings addressed

- The numeric-product fallback now matches the entire candidate, so an abbreviation or punctuation after a price cannot qualify from a partial `$5 U` prefix. When an abbreviation candidate is rejected, delimiter scanning resumes at the next dollar, allowing the adjacent `$x$` or `$^{a}$` formula to render while preserving literal currency text and source order.
- Bare grouping punctuation no longer makes a candidate mathematical. Grouping contributes math syntax for recognized function calls or comma-delimited variable/numeric tuples; editorial parentheses and suffixes remain literal.
- Regression coverage includes the exact U.S. superscript and formula-resumption repros, U.S./U.K./No./Jr. abbreviations, initials plus editorial/suffix parentheses, and the prior implicit-product/prose/currency/interval/trust-safety boundaries.

## Verification

- Focused SafeText — `npm run test:run -- src/components/content/SafeText.test.tsx`: **PASS**, 1 file / 76 tests.
- Expanded Task 9 scope — `npm run test:run -- src/components/content/SafeText.test.tsx src/components/results src/components/catalog src/components/runner`: **PASS**, 5 files / 155 tests.
- Required result/scorer suite — `npm run test:run -- src/components/results src/domain/scoreAttempt.test.ts`: **PASS**, 2 files / 20 tests.
- Catalog, runner, and App integration — `npm run test:run -- src/components/catalog src/components/runner src/App.test.tsx`: **PASS**, 4 files / 67 tests.
- Full suite — `npm run test:run`: **PASS**, 20 files / 315 tests.
- TypeScript — `npm run typecheck`: **PASS**.
- Production build — `npm run build`: **PASS**; Vite reports the existing chunk-size advisory at 568.62 kB minified (171.26 kB gzip).
- Production copy scan across AppShell, catalog, result components, SafeText, and styles, excluding tests — **PASS**, no prohibited raw-to-scaled score ranges, official-score wording, percentile, or prediction claims.
- Protected-file guard — `npm run guard:current`: **PASS**, all 19 protected files unchanged.
- `git diff --check`: **PASS**.

## Scope

Only `SafeText.tsx`, its focused test, and this report changed for fix round 1. The planned Task 10 authoring toolkit has not started.

# Task 10 opening carryover — fix round 2 RED

## Scope

Added coverage for numeric coefficients before grouped variables, adjacent parenthesized factors, function calls with optional whitespace, grouped expressions/products, Greek/TeX functions, nested groups, and negative/decimal coefficients. Existing prose-parenthetical, currency abbreviation, implicit-product, operator, interval, and malformed-group cases were included in the focused selection. No production code changed before this RED run.

## RED check

Command, run from `sat-gauntlet/` at `96cb052`:

```text
npm run test:run -- src/components/content/SafeText.test.tsx -t "renders grouped mathematical factors|keeps initials and prose parentheses literal|currency plus an abbreviation literal|currency abbreviation before a superscript formula|renders spaced implicit products|renders algebraic tokens with operator spacing|standard interval notation|malformed interval grouping"
```

Exact summary:

```text
Test Files  1 failed (1)
     Tests  5 failed | 51 passed | 38 skipped (94)
Exit code 1
```

The failures were `$2(x)$`, `$3(xy)$`, `$(x)(y)$`, `$f (x)$`, and `$2.5(x)$`. Grouped arithmetic, TeX function/Greek forms, nested expressions, negative coefficients, prose and currency parentheses, and the retained carryover cases passed this selection.

# Task 10 opening carryover — fix round 2 GREEN

## Findings addressed

- Parentheses now anchor single-dollar math only for complete recognized forms: a one-letter function call with optional whitespace, a numeric coefficient followed by a one- or two-letter grouped variable product, adjacent one-letter grouped factors, or a comma-delimited variable/numeric tuple. Group contents containing editorial words or abbreviation punctuation do not qualify on grouping alone.
- The classifier now renders `$2(x)$`, `$3(xy)$`, `$(x)(y)$`, `$f (x)$`, and `$2.5(x)$` while retaining grouped arithmetic, nested products, TeX Greek/functions, and negative/decimal coefficients. Currency abbreviations and prose parentheticals remain literal, and rejected dollar candidates still allow later formulas to render.

## Verification

- Focused SafeText — `npm run test:run -- src/components/content/SafeText.test.tsx`: **PASS**, 1 file / 94 tests.
- Expanded Task 9 scope — `npm run test:run -- src/components/content/SafeText.test.tsx src/components/results src/components/catalog src/components/runner`: **PASS**, 5 files / 173 tests.
- Required result/scorer suite — `npm run test:run -- src/components/results src/domain/scoreAttempt.test.ts`: **PASS**, 2 files / 20 tests.
- Catalog, runner, and App integration — `npm run test:run -- src/components/catalog src/components/runner src/App.test.tsx`: **PASS**, 4 files / 67 tests.
- Full suite — `npm run test:run`: **PASS**, 20 files / 333 tests.
- TypeScript — `npm run typecheck`: **PASS**.
- Production build — `npm run build`: **PASS**; Vite reports the existing chunk-size advisory at 568.70 kB minified (171.27 kB gzip).
- Production copy scan across AppShell, catalog, result components, SafeText, and styles, excluding tests — **PASS**, no prohibited raw-to-scaled score ranges, official-score wording, percentile, or prediction claims.
- Protected-file guard — `npm run guard:current`: **PASS**, all 19 protected files unchanged.
- `git diff --check`: **PASS**.

## Scope

Only `SafeText.tsx`, its focused test, and this report changed for fix round 2. The planned Task 10 authoring toolkit has not started.

# Task 10 opening carryover — fix round 3 RED

## Scope

Added regressions for numeric, decimal, signed, nested, and expression function arguments; function calls with optional whitespace; numeric coefficients before functions; and U.S./U.K./EU parenthesized labels followed by superscript or variable formulas. Prior implicit-product, currency, prose-parenthetical, interval, malformed-group, and safety cases remain in the narrow selection. No production code changed before this RED run.

## RED check

Command, run from `sat-gauntlet/` at `1b515d1`:

```text
npm run test:run -- src/components/content/SafeText.test.tsx -t "renders mathematical function arguments|keeps parenthesized country label|keeps currency plus an abbreviation literal|keeps initials and prose parentheses literal|renders grouped mathematical factors|renders spaced implicit products|renders algebraic tokens with operator spacing|preserves multiple prices|standard interval notation|malformed interval grouping"
```

Exact summary:

```text
Test Files  1 failed (1)
     Tests  15 failed | 60 passed | 38 skipped (113)
Exit code 1
```

The failures were the six U.S./U.K./EU currency-label cases followed by `$^{a}$` or `$x$`, and nine function cases: `$f(2)$`, `$f(2.5)$`, `$f(g(x))$`, `$2f(x)$`, `$f (2)$`, `$f (2.5)$`, `$f (g(x))$`, `$2 f(x)$`, and `$2 f (x)$`. Signed and arithmetic-expression arguments passed the narrow selection.

# Task 10 opening carryover — fix round 3 GREEN

## Findings addressed

- Function-call recognition now parses the complete call and validates its argument recursively as a numeric/variable atom, nested function, tuple, or explicit math expression. This covers signed and decimal arguments, nested calls, optional whitespace, and numeric coefficients before calls without treating a plain editorial word as a valid argument.
- Numeric grouped products accept lowercase variable atoms, so uppercase country labels such as `(US)`, `(UK)`, and `(EU)` no longer make a currency candidate mathematical. Rejected dollar candidates continue scanning at the next delimiter, preserving a following superscript or variable formula in order.
- The original 94 SafeText cases remain, with added function and parenthesized-country-label regressions. Local KaTeX and `trust: false` remain unchanged.

## Verification

- Focused SafeText — `npm run test:run -- src/components/content/SafeText.test.tsx`: **PASS**, 1 file / 113 tests.
- Expanded Task 9 scope — `npm run test:run -- src/components/content/SafeText.test.tsx src/components/results src/components/catalog src/components/runner`: **PASS**, 5 files / 192 tests.
- Required result/scorer suite — `npm run test:run -- src/components/results src/domain/scoreAttempt.test.ts`: **PASS**, 2 files / 20 tests.
- Catalog, runner, and App integration — `npm run test:run -- src/components/catalog src/components/runner src/App.test.tsx`: **PASS**, 4 files / 67 tests.
- Full suite — `npm run test:run`: **PASS**, 20 files / 352 tests.
- TypeScript — `npm run typecheck`: **PASS**.
- Production build — `npm run build`: **PASS**; Vite reports the existing chunk-size advisory at 569.73 kB minified (171.56 kB gzip).
- Production copy scan across AppShell, catalog, result components, SafeText, and styles, excluding tests — **PASS**, no prohibited raw-to-scaled score ranges, official-score wording, percentile, or prediction claims.
- Protected-file guard — `npm run guard:current`: **PASS**, all 19 protected files unchanged.
- `git diff --check`: **PASS**.

## Scope

Only `SafeText.tsx`, its focused test, and this report changed for fix round 3. The controller ledger `progress.md` was left untouched, and the planned Task 10 authoring toolkit has not started.

# Task 10 opening carryover — fix round 4 RED

## Scope

Added standalone uppercase and mixed-case grouped-variable cases for `$2(A)$`, `$3(X)$`, `$2(AB)$, and `$2 (aB)$`, with additional uppercase factor/function cases. Added currency-year cases for the exact million/superscript repro, a later `$x$` formula, billion and thousand amounts, and a fiscal-year label. The focused selection also retained the round-3 function-argument and country-label cases plus currency, editorial, grouping, implicit-product, interval, trust-denial, and source-order boundaries. No production code changed before this RED run.

## RED check

Command, run from `sat-gauntlet/` at `bc755494aa98485e2114ca91219927328bb95d99`:

```text
npm run test:run -- src/components/content/SafeText.test.tsx -t "uppercase grouped-variable factors|keeps a currency amount followed by a year literal|renders mathematical function arguments|keeps parenthesized country label and resumes at formula|keeps currency plus an abbreviation literal|keeps initials and prose parentheses literal|renders grouped mathematical factors|renders spaced implicit products|renders algebraic tokens with operator spacing|standard interval notation|malformed interval grouping|preserves multiple prices around parenthesized and bracketed formulas|preserves order across multiple prices and formulas|keeps ordinary currency ranges as literal text|keeps a price literal before a later|keeps paired single-dollar invalid TeX and trust-denied links intact|preserves denied link source without creating an anchor|keeps ambiguous prose sequences literal|keeps prose with operators literal|keeps a currency phrase literal and resumes at the later single-dollar formula|renders paired single-dollar variable expressions and TeX as MathML|renders clearly mathematical single-dollar"
```

Exact summary:

```text
Test Files  1 failed (1)
     Tests  8 failed | 101 passed | 15 skipped (124)
Exit code 1
```

The failures were the four required uppercase/mixed-case coefficient groups (`$2(A)$`, `$3(X)$`, `$2(AB)$`, and `$2 (aB)$`) and four monetary candidates (`$5 million (2024)` before `$^{a}$`, `$5 million (2024)` before `$x$`, `$2 billion (2023)` before `$x$`, and `$8 thousand (2025)` before `$x$`). In each monetary case the amount was rendered as math and the following formula was left visible. The fiscal-year-label variant and the additional uppercase factor/function variants passed. The retained round-3 and core boundary cases in this selection passed; no unrelated failure was observed.

## Reviewer-requested spaced-uppercase boundary

Added standalone `$2 (AB)$` and `$3 (XY)$` controls while retaining the existing `(US)/(UK)/(EU)` currency-label cases followed by superscript and variable formulas.

Command, run from `sat-gauntlet/` against the interim classifier:

```text
npm run test:run -- src/components/content/SafeText.test.tsx -t "renders uppercase grouped-variable factors|keeps parenthesized country label and resumes at formula"
```

Exact summary before the context-sensitive adjustment:

```text
Test Files  1 failed (1)
     Tests  2 failed | 12 passed | 112 skipped (126)
Exit code 1
```

Only the two standalone spaced uppercase groups failed. All six country-label cases and the other uppercase grouped-variable cases passed.

# Task 10 opening carryover — fix round 4 GREEN

## Findings addressed

- Function-call recognition now accepts single-letter function variables and a small set of conventional math function names. Words such as `million`, `billion`, and `thousand` no longer make a numeric amount followed by a parenthesized year look like a function call, so the amount stays literal and scanning resumes at the adjacent formula.
- Coefficient groups accept uppercase and mixed-case one- or two-letter variables, including spaced standalone `$2 (AB)$` and `$3 (XY)$`. Parenthesized `(US)`, `(UK)`, and `(EU)` labels remain literal when surrounding prose or an immediately following formula establishes their currency-label context; a later formula still renders in source order.
- KaTeX remains bundled locally with `trust: false`; rejected or invalid formulas preserve the original source text.

## Verification

- Uppercase/country-label controls — `npm run test:run -- src/components/content/SafeText.test.tsx -t "renders uppercase grouped-variable factors|keeps parenthesized country label and resumes at formula"`: **PASS**, 1 file / 14 tests (112 skipped).
- Focused SafeText — `npm run test:run -- src/components/content/SafeText.test.tsx`: **PASS**, 1 file / 126 tests.
- Expanded Task 9 scope — `npm run test:run -- src/components/content/SafeText.test.tsx src/components/results src/components/catalog src/components/runner`: **PASS**, 5 files / 205 tests.
- Required result/scorer suite — `npm run test:run -- src/components/results src/domain/scoreAttempt.test.ts`: **PASS**, 2 files / 20 tests.
- Catalog, runner, and App integration — `npm run test:run -- src/components/catalog src/components/runner src/App.test.tsx`: **PASS**, 4 files / 67 tests.
- Full suite — `npm run test:run`: **PASS**, 20 files / 365 tests.
- TypeScript — `npm run typecheck`: **PASS**.
- Production build — `npm run build`: **PASS**; Vite reports its existing chunk-size advisory at 570.41 kB minified (171.85 kB gzip).
- Protected-file guard — `npm run guard:current`: **PASS**, all 19 protected files unchanged.
- Production copy scan across App, shell, catalog, results, SafeText, and styles — **PASS**, no prohibited score ranges, official-score language, percentile, or prediction wording.
- `git diff --check`: **PASS**.

## Scope

Only `SafeText.tsx`, its focused test, and this report changed for fix round 4. The controller ledger `progress.md` was left untouched, and the planned Task 10 authoring toolkit has not started.

# Task 10 opening carryover — fix round 5 RED

## Scope

Added exact line-start regressions for `$5 (US)$x$ per item.`, `$5 (UK)$^{a}$`, and `$5 (EU)$x$`, plus a matrix for `(CA)`, `(AU)`, `(DE)`, and `(USA)` with and without preceding price wording and with a following `$x$` or `$^{a}$`. Added standalone and sequence regressions for `arcsin`, `floor`, `median`, `profit`, and an arbitrary identifier; compact `2profit(3)`; known-function `2 sin(x)`; ambiguous spaced `2 profit(3)`; and the `5 million (2024)` year-prose boundary. The focused command ran the entire SafeText file, retaining the earlier implicit-product, grouped-variable, currency, prose, interval, malformed-group, trust-denial, and source-order cases. No production code changed.

## RED check

Command, run from `sat-gauntlet/` at `76f1e5264897059489512bfe7fc388cdd5a27904`:

```text
npm run test:run -- src/components/content/SafeText.test.tsx
```

Exact summary:

```text
Test Files  1 failed (1)
     Tests  22 failed | 133 passed (155)
Exit code 1
```

The failures were the three exact line-start US/UK/EU price/formula cases and the `(CA)`, `(AU)`, and `(DE)` label cases in both contexts and with both following formulas (12 cases); standalone `$arcsin(x)$`, `$floor(x)$`, `$median(S)$`, `$profit(3)$`, `$customTransform(g(x))$`, and `$2profit(3)$`; and the function-sequence case, where only `$f(2)$` rendered. All 126 prior SafeText tests passed. The four `(USA)` matrix cases, known spaced `$2 sin(x)$`, ambiguous spaced `$2 profit(3)$`, and `$5 million (2024)$` prose boundary also passed. `SafeText.tsx` and the ignored controller ledger `progress.md` were untouched. Stop here for independent RED reproduction before any production edit; the planned Task 10 authoring toolkit has not started.

# Task 10 opening carryover — fix round 5 GREEN

## Findings addressed

- Standalone function-call classification now accepts arbitrary letter identifiers when the complete call has a valid mathematical argument, restoring `arcsin`, `floor`, `median`, `profit`, and other named functions without adding a four-name allowlist. A numeric coefficient may precede a compact arbitrary function or a spaced single-letter/known math function; a spaced arbitrary multi-letter call remains literal, so `2 profit(3)` and `5 million (2024)` are not misread as formulas.
- Country-labelled price detection now recognizes uppercase two- or three-letter labels. Currency wording or a following adjacent single-dollar formula identifies the label as currency text, including at line start; standalone grouped variables such as `$2 (AB)$` and `$3 (XY)$` still render when there is no currency context or following formula.
- The source scanner still preserves order by resuming at an adjacent formula after rejecting the price candidate. Existing prose, currency, implicit-product, malformed-group, interval, trust-denial, and TeX/source-preservation coverage remains green.

## Verification

- Focused SafeText — `npm run test:run -- src/components/content/SafeText.test.tsx`: **PASS**, 1 file / 155 tests.
- Expanded Task 9 scope — `npm run test:run -- src/components/content/SafeText.test.tsx src/components/results src/components/catalog src/components/runner`: **PASS**, 5 files / 234 tests.
- Required result/scorer suite — `npm run test:run -- src/components/results src/domain/scoreAttempt.test.ts`: **PASS**, 2 files / 20 tests.
- Catalog, runner, and App integration — `npm run test:run -- src/components/catalog src/components/runner src/App.test.tsx`: **PASS**, 4 files / 67 tests.
- Full suite — `npm run test:run`: **PASS**, 20 files / 394 tests.
- TypeScript — `npm run typecheck`: **PASS**.
- Production build — `npm run build`: **PASS**; Vite retains its chunk-size advisory at 570.46 kB minified (171.86 kB gzip).
- Production copy scan — **PASS**, no prohibited positive score ranges, official/calibrated/percentile/prediction claims. Its only matching text is the existing negative disclaimer, “not official or calibrated scores.”
- Protected-file guard — `npm run guard:current`: **PASS**, all 19 protected files unchanged.
- `git diff --check`: **PASS**.

## Scope

Only `SafeText.tsx`, its focused test, and this report changed for fix round 5. The ignored controller ledger `progress.md` remains untouched, and the planned Task 10 authoring toolkit has not started.
