import { test, expect, startExam } from './e2e-fixtures';

test('timed Exam 12 expires each RW module once, locks RW at break, and opens Math after ten minutes', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') });
  await page.goto('/index.html');
  await startExam(page, 12, 'Timed mode');
  await expect(page.getByRole('heading', { name: 'Reading and Writing · Module 1' })).toBeVisible();

  await page.clock.runFor('32:01');
  await expect(page.getByRole('heading', { name: 'Reading and Writing · Module 2' })).toBeVisible();
  const savedAfterFirstExpiry = await page.evaluate(() => JSON.parse(localStorage.getItem('SAT_GAUNTLET_11_15_STATE_V1') ?? '{}'));
  expect(savedAfterFirstExpiry.activeSession.submittedStages).toEqual(['rw-m1']);

  await page.clock.runFor('32:01');
  await expect(page.getByRole('heading', { name: 'Scheduled break' })).toBeVisible();
  const atBreak = await page.evaluate(() => JSON.parse(localStorage.getItem('SAT_GAUNTLET_11_15_STATE_V1') ?? '{}'));
  expect(atBreak.activeSession.submittedStages).toEqual(['rw-m1', 'rw-m2']);
  await expect(page.getByRole('button', { name: 'Continue to Math' })).toBeDisabled();

  await page.clock.runFor('10:01');
  await expect(page.getByRole('heading', { name: 'Math · Module 1' })).toBeVisible();
  const mathSession = await page.evaluate(() => JSON.parse(localStorage.getItem('SAT_GAUNTLET_11_15_STATE_V1') ?? '{}'));
  expect(mathSession.activeSession.submittedStages).toEqual(['rw-m1', 'rw-m2']);
  await expect(page.getByRole('button', { name: 'Scientific calculator' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Math reference' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Highlight selection' })).toHaveCount(0);
});
