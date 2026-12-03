import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const readme = readFileSync(resolve(process.cwd(), 'README.md'), 'utf8');
const packageJson = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')) as {
  scripts: { check: string };
};

describe('documentation and release contract', () => {
  it('documents the clean-checkout commands and product limits', () => {
    const required = [
      '# SAT Gauntlet 11–15',
      'npm ci',
      'npm run dev',
      'npm run test:run',
      'npm run audit:content -- --all',
      'npm run test:e2e',
      'npm run build',
      'npm run preview',
      'SAT_GAUNTLET_11_15_STATE_V1',
      'raw',
      'no official score conversion',
      'unofficial',
      'fixed-route',
      'Protected current project',
      'harder than',
      'not affiliated with or endorsed by College Board',
    ];

    for (const phrase of required) {
      expect(readme.toLowerCase(), `README should include: ${phrase}`).toContain(phrase.toLowerCase());
    }
  });

  it('composes the required release gates in npm run check', () => {
    const checkScript = packageJson.scripts.check;
    const requiredCommands = [
      'npm run typecheck',
      'npm run test:run',
      'npm run audit:content -- --all',
      'npm run build',
      'npm run guard:current',
    ];

    for (const command of requiredCommands) {
      expect(checkScript, `npm run check should include: ${command}`).toContain(command);
    }
  });
});
