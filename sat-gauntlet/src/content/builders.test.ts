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

  it.each([
    [
      'the rationale for wrong option D',
      { ...validQuestion(), distractorRationales: { A: 'A rationale', C: 'C rationale' } },
    ],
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
