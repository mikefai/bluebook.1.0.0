import { test, expect } from './e2e-fixtures';

async function tabUntilFocused(page: import('@playwright/test').Page, target: import('@playwright/test').Locator): Promise<void> {
  for (let index = 0; index < 90; index += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error('Target did not receive focus through keyboard navigation');
}

test('keyboard flow starts an exam, answers, reviews, closes with focus return, and navigates', async ({ page }) => {
  await page.goto('/index.html');
  const start = page.getByRole('button', { name: 'Start exam 11' });
  await tabUntilFocused(page, start);
  await page.keyboard.press('Enter');

  const dialog = page.getByRole('dialog', { name: 'Choose exam mode for Exam 11' });
  await expect(dialog).toBeVisible();
  const practice = dialog.getByRole('button', { name: 'Practice mode' });
  await expect(practice).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(start).toBeFocused();

  await page.keyboard.press('Enter');
  const dialogAgain = page.getByRole('dialog', { name: 'Choose exam mode for Exam 11' });
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Reading and Writing · Module 1' })).toBeVisible();

  const optionA = page.getByRole('radio', { name: /^Option A:/ });
  await tabUntilFocused(page, optionA);
  await page.keyboard.press('Space');
  await expect(optionA).toHaveAttribute('aria-checked', 'true');

  const review = page.getByRole('button', { name: 'Review module' });
  await tabUntilFocused(page, review);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Review module' })).toBeVisible();
  const closeReview = page.getByRole('button', { name: 'Close review' });
  await tabUntilFocused(page, closeReview);
  await page.keyboard.press('Enter');
  await expect(review).toBeFocused();

  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', { name: 'Next question' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Question 2' })).toBeVisible();
  expect(await dialogAgain.count()).toBe(0);
});

for (const viewport of [
  { width: 360, height: 800 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
]) {
  test(`catalog and primary controls fit ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/index.html');
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    const primary = page.getByRole('button', { name: 'Start exam 11' });
    await expect(primary).toBeVisible();
    const bounds = await primary.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(viewport.width);

    await primary.click();
    await page.getByRole('dialog', { name: 'Choose exam mode for Exam 11' }).getByRole('button', { name: 'Practice mode' }).click();
    await expect(page.getByRole('heading', { name: 'Reading and Writing · Module 1' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    const submit = page.getByRole('button', { name: 'Submit module' });
    await expect(submit).toBeVisible();
    const submitBounds = await submit.boundingBox();
    expect(submitBounds).not.toBeNull();
    expect(submitBounds!.x).toBeGreaterThanOrEqual(0);
    expect(submitBounds!.x + submitBounds!.width).toBeLessThanOrEqual(viewport.width);
  });
}
