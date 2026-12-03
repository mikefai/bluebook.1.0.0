# SAT Gauntlet 11–15

SAT Gauntlet is a separate, unofficial practice app with five original fixed-route exams, numbered 11–15. The 490 questions include 270 Reading and Writing items and 220 Math items. Of these, 435 are multiple choice and 55 are student-produced response.

The forms deliberately run harder than the current project's hardest tier. They provide a fixed route for practice, not the current adaptive SAT experience. Results show raw answers, percentages, domain and skill diagnostics, pacing, and omissions. There is no official score conversion, percentile, or claim of calibration.

## Requirements

- Node.js 22.12.0 or newer
- npm 11 or newer

## Install from a clean checkout (PowerShell)

```powershell
Set-Location .\sat-gauntlet
npm ci
```

## Develop and preview

```powershell
npm run dev
```

To serve the production build locally:

```powershell
npm run build
npm run preview
```

Vite prints the local URL for each server command.

## Tests and content audit

```powershell
npm run test:run
npm run audit:content -- --all
npm run test:e2e
```

The content audit checks all five exam banks, their quotas, answer patterns, independent Math validators, metadata, and cross-exam similarity. `npm run test:e2e` runs Playwright browser workflows and requires its pinned Chromium browser to be installed. If needed, install it with:

```powershell
node_modules\.bin\playwright.cmd install chromium
```

Run the local release gate with:

```powershell
npm run check
```

This runs typechecking, the complete Vitest suite (including component and content tests), the aggregate content audit, a production build, and the protected-current-project guard. Run E2E separately with the command above.

## Persistence and score limits

The app stores its attempt data under `SAT_GAUNTLET_11_15_STATE_V1`. It does not read, migrate, or write the current project's `DIGITAL_SAT_APP_STATE_V1` key. Scores are practice diagnostics only: the app reports raw and percentage results and does not convert them to an official SAT scale.

This is an unofficial practice product and is not affiliated with or endorsed by College Board. Exam 11–15 content is authored for this app, with source metadata included in the content audit.

## Protected current project

The new app lives under `sat-gauntlet/`; the existing root SAT app remains a separate protected project. The baseline guard checks 19 protected root files. Keep changes to that project out of this app's work. Before release, run `npm run guard:current` from this directory and, from the repository root, review the protected-file diff:

```powershell
git diff --exit-code -- index.html serve_app.js verify_app.js solve_all_tests.js tests_challenger_2.js test_challenger_fix_2.js test_ui_a11y_challenger2.js challenge_tests
```

See `reports/final-verification.md` for the recorded verification matrix and current release evidence.
