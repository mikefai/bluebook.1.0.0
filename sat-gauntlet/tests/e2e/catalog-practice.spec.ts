import { test, expect, startExam, submitModule } from './e2e-fixtures';

test('actual catalog serves Exams 11–15 and preserves a practice attempt across reload', async ({ page }) => {
  await page.goto('/index.html');
  await expect(page).toHaveTitle('SAT Gauntlet 11–15');
  await expect(page.getByRole('heading', { name: 'SAT Gauntlet 11–15' })).toBeVisible();
  await expect(page.getByText(/unofficial advanced practice/i)).toBeVisible();
  await expect(page.locator('.exam-card')).toHaveCount(5);
  for (const id of [11, 12, 13, 14, 15]) {
    await expect(page.getByRole('heading', { name: `Exam ${id}`, exact: true })).toBeVisible();
  }

  await startExam(page, 11, 'Practice mode');
  await expect(page.getByRole('heading', { name: 'Reading and Writing · Module 1' })).toBeVisible();
  await page.getByRole('radio', { name: /^Option A:/ }).click();
  await page.getByRole('button', { name: 'Eliminate option B' }).click();
  await expect(page.getByRole('button', { name: 'Eliminate option B' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Mark for review' }).click();
  await page.getByRole('textbox', { name: /^Notes for / }).fill('Remember this evidence for review.');

  const passage = page.getByRole('region', { name: 'Passage' }).getByLabel('Passage text');
  await passage.focus();
  for (let index = 0; index < 6; index += 1) await page.keyboard.press('Shift+ArrowRight');
  await expect(page.getByRole('button', { name: 'Highlight selection' })).toBeEnabled();
  await page.getByRole('button', { name: 'Highlight selection' }).click();
  await expect(page.locator('.passage-highlight')).toHaveCount(1);

  await page.reload();
  await expect(page.getByRole('button', { name: 'Resume exam 11' })).toBeVisible();
  await page.getByRole('button', { name: 'Resume exam 11' }).click();
  await expect(page.getByRole('radio', { name: /^Option A:/ })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('button', { name: 'Eliminate option B' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Mark for review' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('textbox', { name: /^Notes for / })).toHaveValue('Remember this evidence for review.');
  await expect(page.locator('.passage-highlight')).toHaveCount(1);

  await submitModule(page);
  await expect(page.getByRole('heading', { name: 'Reading and Writing · Module 2' })).toBeVisible();
  await submitModule(page);
  await expect(page.getByRole('heading', { name: 'Scheduled break' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue to Math' }).click();
  await expect(page.getByRole('heading', { name: 'Math · Module 1' })).toBeVisible();

  for (let index = 0; index < 27 && !(await page.getByLabel('Student response').isVisible().catch(() => false)); index += 1) {
    await page.getByRole('button', { name: 'Next question' }).click();
  }
  await expect(page.getByLabel('Student response')).toBeVisible();
  await page.getByLabel('Student response').fill('1');
  await expect(page.getByLabel('Student response')).toHaveValue('1');
  await page.reload();
  await page.getByRole('button', { name: 'Resume exam 11' }).click();
  await expect(page.getByLabel('Student response')).toHaveValue('1');
});
