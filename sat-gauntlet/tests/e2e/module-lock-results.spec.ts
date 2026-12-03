import { test, expect, startExam, submitModule } from './e2e-fixtures';
import { EXAMS } from '../../src/content/exams';

test('a complete Exam 13 attempt exposes raw, domain, pacing, and answer-review results', async ({ page }) => {
  const exam = EXAMS.find((candidate) => candidate.id === 13);
  if (!exam) throw new Error('Exam 13 content is unavailable');
  const firstRwQuestion = exam.questions.find((question) =>
    question.section === 'reading-writing' && question.module === 1,
  );
  if (!firstRwQuestion || firstRwQuestion.format !== 'mc') {
    throw new Error('Exam 13 Reading and Writing Module 1 Question 1 must be multiple choice');
  }
  const firstQuestionCorrect = firstRwQuestion.correctAnswer === 'A';
  const firstQuestionDomainTotal = exam.questions.filter((question) => question.domain === firstRwQuestion.domain).length;
  const domainLabels = {
    'craft-and-structure': 'Craft and Structure',
    'information-and-ideas': 'Information and Ideas',
    'expression-of-ideas': 'Expression of Ideas',
    'standard-english-conventions': 'Standard English Conventions',
    algebra: 'Algebra',
    'advanced-math': 'Advanced Math',
    'problem-solving-and-data-analysis': 'Problem Solving and Data Analysis',
    'geometry-and-trigonometry': 'Geometry and Trigonometry',
  } as const;

  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') });
  await page.goto('/index.html');
  await startExam(page, 13, 'Practice mode');
  await page.getByRole('radio', { name: /^Option A:/ }).click();

  const stageStartedAtMs = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('SAT_GAUNTLET_11_15_STATE_V1') ?? '{}');
    return state.activeSession.stageStartedAtMs as number;
  });
  await page.clock.pauseAt(new Date(stageStartedAtMs + 30_000));
  await submitModule(page);
  await submitModule(page);
  await expect(page.getByRole('heading', { name: 'Scheduled break' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue to Math' }).click();
  await submitModule(page);
  await submitModule(page);

  await expect(page.getByRole('heading', { name: 'Exam 13 results' })).toBeVisible();
  const rawResults = page.getByRole('region', { name: 'Raw section results' });
  await expect(rawResults.getByText(`Reading and Writing: ${firstQuestionCorrect ? 1 : 0} / 54`)).toBeVisible();
  await expect(rawResults.getByText('Math: 0 / 44')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Domain and skill breakdown' })).toBeVisible();
  const domainRow = page.getByRole('table', { name: 'Domain accuracy' }).getByRole('row')
    .filter({ has: page.getByRole('rowheader', { name: domainLabels[firstRwQuestion.domain] }) });
  await expect(domainRow).toContainText(`${firstQuestionCorrect ? 1 : 0} / ${firstQuestionDomainTotal}`);
  await expect(page.getByRole('heading', { name: 'Pacing' })).toBeVisible();
  await expect(page.locator('.pacing-summary .pacing-totals dd').first()).toHaveText('30 sec');
  await expect(page.getByRole('heading', { name: 'Answer review' })).toBeVisible();
  const firstQuestionReview = page.getByRole('article', { name: 'Question 1', exact: true });
  await expect(firstQuestionReview.getByText('Your answer: A')).toBeVisible();
  await expect(firstQuestionReview.getByText(`Correct answer: ${firstRwQuestion.correctAnswer}`)).toBeVisible();
  await expect(firstQuestionReview.locator('.answer-review-status')).toHaveText(firstQuestionCorrect ? 'Correct' : 'Incorrect');

  for (const viewport of [
    { width: 360, height: 800 },
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    const returnButton = page.getByRole('button', { name: 'Return to exam catalog' });
    await expect(returnButton).toBeVisible();
    const bounds = await returnButton.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(viewport.width);
  }
});
