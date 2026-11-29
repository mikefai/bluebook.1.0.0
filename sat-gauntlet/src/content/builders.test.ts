import { describe, expect, it } from 'vitest';
import { buildMcQuestion, buildSprQuestion } from './builders';
import { validQuestion, validSprQuestion } from '../test/fixtures';

describe('content question builders', () => {
  it('builds a valid multiple-choice question', () => {
    const question = validQuestion();
    expect(buildMcQuestion(question)).toMatchObject({
      id: question.id,
      format: 'mc',
      correctAnswer: question.correctAnswer,
    });
  });

  it('accepts direct Reading and Writing and Math question literals', () => {
    const readingWriting = buildMcQuestion({
      id: 'inline-rw-question',
      examId: 11,
      section: 'reading-writing',
      module: 1,
      domain: 'craft-and-structure',
      subject: 'science',
      skill: 'evidence-based-reasoning',
      passage: 'A short but sufficiently developed synthetic passage contains more than twenty five words for this inline Reading and Writing fixture used in the builder contract test.',
      stem: 'Which choice best expresses the central claim?',
      difficulty: 'hard',
      difficultyEvidence: ['The reader must distinguish a qualified claim from a supporting detail.'],
      strategy: 'Compare each choice with the passage claim.',
      solution: 'Choice B matches the qualified claim.',
      source: { kind: 'original', label: 'Inline builder fixture' },
      choices: { A: 'A detail', B: 'The qualified claim', C: 'An unsupported claim', D: 'A contradiction' },
      correctAnswer: 'B',
      distractorRationales: { A: 'It is only a detail.', C: 'It is unsupported.', D: 'It contradicts the passage.' },
    });
    const math = buildMcQuestion({
      id: 'inline-math-question',
      examId: 11,
      section: 'math',
      module: 1,
      domain: 'algebra',
      skill: 'linear-equations',
      stem: 'What is the solution to 2x - 6 = 0?',
      difficulty: 'hard',
      difficultyEvidence: ['The equation must be rearranged before substitution.'],
      strategy: 'Isolate x and verify by substitution.',
      solution: 'Adding six and dividing by two gives x = 3.',
      source: { kind: 'original', label: 'Inline builder fixture' },
      validatorId: 'algebra.linear-equation',
      validatorArgs: { a: 2, b: -6 },
      isContextual: false,
      choices: { A: '1', B: '2', C: '3', D: '6' },
      correctAnswer: 'C',
      distractorRationales: { A: 'This halves the constant incorrectly.', B: 'This is not the isolated value.', D: 'This omits division by two.' },
    });

    expect(readingWriting.section).toBe('reading-writing');
    expect(math.section).toBe('math');
  });

  it('rejects an MC question missing the rationale for wrong option D', () => {
    const question = { ...validQuestion(), distractorRationales: { A: 'A rationale', C: 'C rationale' } };
    expect(() => buildMcQuestion(question as never)).toThrow(/MISSING_DISTRACTOR_RATIONALE/);
  });

  it.each([
    ['missing source metadata', { ...validQuestion(), source: undefined }],
    ['missing difficulty evidence', { ...validQuestion(), difficultyEvidence: [] }],
  ])('rejects %s', (_description, input) => {
    expect(() => buildMcQuestion(input as never)).toThrow(/rationale|source|difficulty/i);
  });

  it('builds a valid student-produced-response question', () => {
    const question = validSprQuestion();
    expect(buildSprQuestion(question)).toMatchObject({
      id: question.id,
      format: 'spr',
      acceptedAnswers: question.acceptedAnswers,
    });
  });

  it.each([
    ['missing source metadata', { ...validSprQuestion(), source: undefined }],
    ['missing difficulty evidence', { ...validSprQuestion(), difficultyEvidence: [] }],
  ])('rejects an SPR question with %s', (_description, input) => {
    expect(() => buildSprQuestion(input as never)).toThrow();
  });
});
