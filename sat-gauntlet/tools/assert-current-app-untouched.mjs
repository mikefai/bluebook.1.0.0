import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, '../..');
const manifestPath = path.join(scriptDirectory, 'current-app-baseline.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const protectedRootFiles = [
  'index.html',
  'serve_app.js',
  'verify_app.js',
  'solve_all_tests.js',
  'tests_challenger_2.js',
  'test_challenger_fix_2.js',
  'test_ui_a11y_challenger2.js',
];

function collectChallengeFiles(directory, relativeDirectory = 'challenge_tests') {
  if (!statSync(directory, { throwIfNoEntry: false })) return [];

  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolutePath = path.join(directory, entry.name);
    const relativePath = `${relativeDirectory}/${entry.name}`;
    if (entry.isDirectory()) return collectChallengeFiles(absolutePath, relativePath);
    return [relativePath];
  });
}

const currentScope = [
  ...protectedRootFiles,
  ...collectChallengeFiles(path.join(repositoryRoot, 'challenge_tests')),
].sort();
const manifestScope = Object.keys(manifest.files).sort();
const unlisted = currentScope.filter((file) => !Object.hasOwn(manifest.files, file));
const absent = manifestScope.filter((file) => !currentScope.includes(file));
let failed = false;

if (JSON.stringify(protectedRootFiles) !== JSON.stringify(manifest.protectedRootFiles)) {
  console.error('FAIL: protected root file list differs from the preservation manifest.');
  failed = true;
}

if (unlisted.length > 0 || absent.length > 0) {
  console.error('FAIL: protected-file scope differs from the preservation manifest.');
  for (const file of unlisted) console.error(`  Added to protected scope but not manifested: ${file}`);
  for (const file of absent) console.error(`  Manifested protected file is missing: ${file}`);
  failed = true;
}

for (const relativePath of currentScope) {
  const absolutePath = path.join(repositoryRoot, relativePath);
  const bytes = readFileSync(absolutePath);
  const actualHash = createHash('sha256').update(bytes).digest('hex');
  const expectedHash = manifest.files[relativePath];

  if (actualHash !== expectedHash) {
    console.error(`FAIL: byte change detected: ${relativePath}`);
    failed = true;
  } else {
    console.log(`UNCHANGED: ${relativePath}`);
  }
}

if (failed) process.exitCode = 1;
else console.log(`PASS: ${currentScope.length} protected files unchanged.`);
