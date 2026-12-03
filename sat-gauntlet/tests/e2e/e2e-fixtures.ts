import { expect, test as base } from '@playwright/test';

export const test = base.extend<{ noBrowserErrors: void }>({
  noBrowserErrors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await use();
    expect(errors, 'uncaught page and console errors').toEqual([]);
  }, { auto: true }],
});

export { expect };

export async function startExam(
  page: import('@playwright/test').Page,
  examId: number,
  mode: 'Practice mode' | 'Timed mode',
): Promise<void> {
  await page.getByRole('button', { name: `Start exam ${examId}` }).click();
  await page.getByRole('dialog', { name: `Choose exam mode for Exam ${examId}` })
    .getByRole('button', { name: mode })
    .click();
}

export async function submitModule(page: import('@playwright/test').Page): Promise<void> {
  await page.getByRole('button', { name: 'Submit module' }).click();
  const confirm = page.getByRole('alertdialog', { name: 'Unanswered questions' });
  if (await confirm.isVisible().catch(() => false)) {
    await confirm.getByRole('button', { name: 'Submit anyway' }).click();
  }
}
