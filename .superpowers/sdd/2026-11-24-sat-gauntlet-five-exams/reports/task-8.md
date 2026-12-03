# Task 8: Add Annotations, Notes, Calculator, and Math Reference

Date: 2026-11-27

## Implemented

- Added passage annotation controls that map DOM selections back to immutable passage offsets. Overlapping ranges remain independent in session state; the passage is rendered from the source string and saved data contains only `{ start, end, text }` ranges.
- Added per-question notes and wired both notes and highlights to the existing reducer actions. The runner persists these changes through `onPersist`; reducer and storage validation remain unchanged.
- Added an offline calculator with a bounded tokenizer and recursive-descent parser. It supports arithmetic precedence, unary signs, grouped expressions, right-associative powers, square roots, and sine/cosine/tangent in degree or radian mode. Invalid syntax, unsupported tokens, division by zero, invalid domains, excessive input, and nonfinite results return an accessible error status.
- Added the Math reference and mounted calculator/reference controls only in Math. Notes are available for every question, while annotation controls appear only for passage questions.
- Reused the runner's accessible modal behavior for focus containment, Escape dismissal, and focus restoration. Added responsive tool and formula styles.

## Red-to-green evidence

- RED at `ce46069`: `npm run test:run -- src/components/tools` — exit 1; four suites failed to resolve the four planned missing tool modules, with no tests collected. The primary independently reproduced this expected failure.
- GREEN: `npm run test:run -- src/components/tools src/components/runner src/session src/storage` — 10 files, 105 tests passed.
- GREEN: `npm run typecheck` — passed.
- GREEN: `npm run build` — passed; Vite transformed 38 modules.
- GREEN: `npm run test:run` — 18 files, 203 tests passed.
- GREEN: Task 8 evaluator scan — no `eval(` or `new Function` patterns found under `sat-gauntlet/src`.
- GREEN: `npm run guard:current` — all 19 protected root files unchanged.
- GREEN: `git diff --cached --check` — passed.

## Concerns

No unresolved Task 8 concerns. Browser E2E and visual checks were not run; the plan assigns real-browser workflows to a later task.

## Fix round 1: storage budget, live selection, and trigonometric boundaries

- Added an ExamRunner regression for replacing a valid note with 5 MiB of ASCII. The runner now measures proposed note/highlight data against the same combined UTF-8 JSON budget used by storage before dispatching reducer actions. Rejected edits keep the prior controlled value, show an accessible alert, and do not prevent later navigation or answer saves.
- Exposed the shared notes/highlights budget predicate and added a storage boundary test for the exact 5 MiB limit plus a two-byte UTF-8 overage.
- Added AnnotationToolbar regressions for backward selection across existing marks, document `selectionchange` updates without mouseup, a keyboard-focusable passage with selection guidance, and clearing ranges when focus or selection moves to Notes/outside the passage. The toolbar now tracks document selection and focus, retains a range only while the Highlight button is deliberately focused/activated, and clears the browser selection after use.
- Added a functional keyboard regression for selecting passage text with Shift+Arrow and applying the highlight. The passage now implements a text-offset caret/anchor path so this flow works across the rendered mark segments.
- Added calculator regressions for `1 / cos(90)`, `tan(9000090)`, the nearby valid degree `89.99999999999`, equivalent radian poles, and a nearby valid radian. Trig now reduces angles before evaluation, returns exact values at exact quadrants, and no longer uses a broad cosine threshold that treated nearby angles as poles.

### Red-to-green evidence

- RED: `npm run test:run -- src/components/runner/ExamRunner.test.tsx src/components/tools/AnnotationToolbar.test.tsx src/components/tools/CalculatorPanel.test.tsx -t "rejects an oversized note|tracks backward and touch-style|clears a selected range|exact degree poles|exact radian poles"` — exit 1; 3 files, 5 tests failed as expected across all three regressions.
- RED: `npm run test:run -- src/components/tools/AnnotationToolbar.test.tsx -t "keyboard users select"` — exit 1 before keyboard selection handling; the Shift+Arrow flow did not enable/apply highlighting.
- GREEN: `npm run test:run -- src/components/tools/AnnotationToolbar.test.tsx -t "keyboard users select"` — 1 regression passed.
- GREEN: `npm run test:run -- src/components/tools src/components/runner/ExamRunner.test.tsx src/storage/attemptStore.test.ts` — 6 files, 90 tests passed.
- GREEN: `npm run typecheck` — passed.
- GREEN: `npm run build` — passed; Vite transformed 38 modules.
- GREEN: `npm run test:run` — 18 files, 210 tests passed.
- GREEN: `rg -n 'eval\(|new Function' src` safety scan — no matches under `sat-gauntlet/src`.
- GREEN: `npm run guard:current` — all 19 protected root files unchanged.
- GREEN: `git diff --check` and `git diff --cached --check` — passed.

## Fix round 5: numeric degree quadrant fallback

- Added regressions for `tan(81^0.5*10)` and `1/cos(81^0.5*10)` in degree mode, where exact metadata is unavailable, plus a nearby finite degree value. Added a radian control asserting the same numeric expression continues to match native `Math` results instead of gaining symbolic quadrant status.
- Degree mode now restores the numeric quadrant check only when symbolic metadata is unavailable. Exact rational degree checking still takes precedence, signed `% 360` behavior remains unchanged, and radian quadrant recognition remains limited to proven multiples of π.

### Red-to-green evidence

- RED: `npm run test:run -- src/components/tools/CalculatorPanel.test.tsx -t "numeric degree quadrants|numeric values"` — exit 1; the new degree regression failed because `tan(81^0.5*10)` returned a finite value, while the radian numeric control passed.
- GREEN: `npm run test:run -- src/components/tools/CalculatorPanel.test.tsx` — 1 file, 17 tests passed.
- GREEN: `npm run test:run -- src/components/tools` — 4 files, 28 tests passed.
- GREEN: `npm run test:run` — 18 files, 220 tests passed.
- GREEN: `npm run typecheck` — passed.
- GREEN: `npm run build` — passed; Vite transformed 38 modules.
- GREEN: `rg -n 'eval\(|new Function' src` — no matches under `sat-gauntlet/src`.
- GREEN: `npm run guard:current` — all 19 protected root files unchanged.
- GREEN: `git diff --check` — passed.

## Fix round 4: bounded π-polynomial provenance

- Replaced separate rational/π-multiple metadata with a bounded polynomial in π whose coefficients are reduced exact rationals. Addition, subtraction, multiplication, exact polynomial division, and bounded integer powers retain terms through degree 8; unsupported or over-limit operations drop exact provenance.
- Radian quadrant handling now recognizes only a proven rational multiple of π. Degree quadrants are likewise checked from an exact rational expression. Numeric radians and unsupported mixed symbolic expressions continue through native `Math` trig without deriving exactness from their floating result.
- Added regressions for cancellation of rational terms around π/2, reducible π powers, negative and periodic quadrants, and an unsupported `sqrt(2)` mixture that must remain finite and match native trig.

### Red-to-green evidence

- RED: `npm run test:run -- src/components/tools/CalculatorPanel.test.tsx -t "rational-term cancellation|bounded pi powers|unsupported mixed"` — exit 1 at `ef68f5a`; 1 file, 2 tests failed (both exact-pole regressions), 1 unsupported-expression fallback test passed.
- GREEN: the same focused command — 1 file, 3 tests passed.
- GREEN: `npm run test:run -- src/components/tools/CalculatorPanel.test.tsx` — 1 file, 15 tests passed.
- GREEN: `npm run test:run -- src/components/tools` — 4 files, 26 tests passed.
- GREEN: `npm run test:run` — 18 files, 218 tests passed.
- GREEN: `npm run typecheck` — passed.
- GREEN: `npm run build` — passed; Vite transformed 38 modules.
- GREEN: `rg -n 'eval\(|new Function' src` safety scan — no matches under `sat-gauntlet/src`.
- GREEN: `npm run guard:current` — all 19 protected root files unchanged.
- GREEN: `git diff --check` — passed.

## Fix round 3: symbolic radian quadrant precision

- Added regressions for ordinary numeric `sin(1e16)` and `tan(10000000000000002)` matching native `Math` results, plus exact `tan(11 * pi / 2)`, signed `tan(-3 * pi / 2)`, and periodic symbolic expressions. Existing `pi / 2` boundary cases remain covered.
- The parser now carries bounded exact rational and π-multiple metadata alongside each numeric value. Signs, addition, subtraction, multiplication, division, bounded integer powers, and exact rational square roots preserve that metadata where the result remains provably rational or a rational multiple of π. Radian trig resolves an exact quadrant only from this symbolic metadata; ordinary numeric radians go directly to native `Math.sin`, `Math.cos`, or `Math.tan`.
- The symbolic coefficient is kept within safe-integer numerator/denominator bounds. Existing expression length, token count, nesting, parser grammar, and exact degree handling remain in place.

### Red-to-green evidence

- RED: `npm run test:run -- src/components/tools/CalculatorPanel.test.tsx -t "ordinary numeric input|symbolic multiples"` — exit 1; 1 file, 2 tests failed. `sin(1e16)` returned `0` instead of native `0.7796880066069788`; symbolic `tan(11 * pi / 2)` was treated as finite rather than an exact pole.
- GREEN: `npm run test:run -- src/components/tools/CalculatorPanel.test.tsx` — 1 file, 12 tests passed.
- GREEN: `npm run test:run -- src/components/tools` — 4 files, 23 tests passed.
- GREEN: `npm run test:run` — 18 files, 215 tests passed.
- GREEN: `npm run typecheck` — passed.
- GREEN: `npm run build` — passed; Vite transformed 38 modules.
- GREEN: `rg -n 'eval\(|new Function' src` safety scan — no matches under `sat-gauntlet/src`.
- GREEN: `npm run guard:current` — all 19 protected root files unchanged.
- GREEN: `git diff --check` — passed.

## Fix round 2: repeated keyboard highlighting and trigonometric precision

- Added a no-pointer keyboard workflow test that applies two separate highlights with Tab, Shift+Arrow, Shift+Tab, and Enter. The Highlight control now sits immediately before the passage in tab order. After applying a range, focus returns to the passage and the stored text offset remains the keyboard cursor, so a second selection can proceed from that point.
- Added calculator tests for signed tiny degree inputs (`1 / sin(1e-14)` and its negative), exact negative degree quadrants, exact radian quadrant values, and direct native trig results for `sin`, `cos`, and `tan` at `1e20` radians. Degree mode now uses signed `% 360` without adding 360, avoiding cancellation near zero. Radian mode recognizes exact quadrant inputs separately and sends every other input directly to the native trig functions.

### Red-to-green evidence

- RED: `npm run test:run -- src/components/tools/AnnotationToolbar.test.tsx src/components/tools/CalculatorPanel.test.tsx -t "two highlights|signed degree remainders|exact radian quadrant values"` — exit 1; 2 files, 3 tests failed. The keyboard case focused Clear highlights after the first range, tiny degree inputs became division-by-zero, and `sin(1e20)` differed from the native result.
- The keyboard regression remained RED after moving the controls alone; the follow-up failure exposed the caret offset reset after applying the first range. Restoring focus to the passage and retaining the stored selection offset made the complete two-highlight workflow pass.
- GREEN: `npm run test:run -- src/components/tools` — 4 files, 20 tests passed.
- GREEN: `npm run test:run` — 18 files, 212 tests passed.
- GREEN: `npm run typecheck` — passed.
- GREEN: `npm run build` — passed; Vite transformed 38 modules.
- GREEN: `rg -n 'eval\(|new Function' src` safety scan — no matches under `sat-gauntlet/src`.
- GREEN: `npm run guard:current` — all 19 protected root files unchanged.
- GREEN: `git diff --check` and `git diff --cached --check` — passed.
