import { buildMcQuestion, buildSprQuestion } from '../../builders';
import type { ChoiceLetter, MathQuestionBase } from '../../../domain/types';
import { EXAM_14_VALIDATOR_IDS } from '../../math/validators/exam14';

const SOURCE = Object.freeze({ kind: 'original' as const, label: 'Original synthetic Math context; values and scenario are invented.' });
type Exam14MathDraftBase = Omit<MathQuestionBase, 'id' | 'examId' | 'section' | 'module' | 'source' | 'validatorId' | 'validatorArgs' | 'difficulty' | 'difficultyEvidence' | 'strategy'> & {
  readonly method: string;
  readonly args: Readonly<Record<string, number>>;
  readonly expected: number;
  readonly acceptedAnswer?: string;
  readonly veryHard: boolean;
  readonly strategy: string;
  readonly evidence: readonly [string, string, string];
};
export type Exam14MathDraft = Exam14MathDraftBase & (
  | { readonly format: 'mc'; readonly correctLetter: ChoiceLetter; readonly optionValues: readonly [number, number, number]; readonly optionRationales: readonly [string, string, string]; readonly correctDisplay?: string }
  | { readonly format: 'spr'; readonly correctLetter: ChoiceLetter; readonly optionValues?: never; readonly optionRationales?: never }
);

export function authorExam14Math(module: 1 | 2, index: number, globalIndex: number, draft: Exam14MathDraft) {
  const validatorId = EXAM_14_VALIDATOR_IDS[globalIndex - 1]!;
  const common = {
    ...draft,
    id: `sat14-math-m${module}-${String(index).padStart(2, '0')}`,
    examId: 14 as const,
    section: 'math' as const,
    module,
    source: SOURCE,
    validatorId,
    difficulty: draft.veryHard ? 'very-hard' as const : 'hard' as const,
    difficultyEvidence: draft.evidence,
    strategy: draft.strategy,
  };
  const { method, args, expected, veryHard, correctLetter, ...questionBase } = common;
  const question = { ...questionBase } as typeof questionBase & { correctDisplay?: string };
  delete question.correctDisplay;
  const baseArgs = { ...args, method };
  if (draft.format === 'spr') {
    return buildSprQuestion({ ...question, validatorArgs: { ...baseArgs, format: 'spr' }, acceptedAnswers: [draft.acceptedAnswer ?? String(expected)] });
  }
  const answer = Number(expected.toPrecision(12));
  const wrongValues = draft.optionValues;
  const rationales = draft.optionRationales;
  if (wrongValues.length !== 3 || rationales.length !== 3 || new Set([answer, ...wrongValues]).size !== 4) {
    throw new Error(`Exam 14 ${draft.skill} needs three distinct distractors and matching rationales.`);
  }
  const key = correctLetter;
  const correctDisplay = draft.format === 'mc' ? draft.correctDisplay : undefined;
  const letters: readonly ChoiceLetter[] = ['A', 'B', 'C', 'D'];
  const choices = {} as Record<ChoiceLetter, string>;
  const validatorOptionValues = {} as Record<ChoiceLetter, number>;
  const distractorRationales = {} as Record<ChoiceLetter, string>;
  let wrong = 0;
  for (const letter of letters) {
    if (letter === key) {
      choices[letter] = correctDisplay ?? String(answer);
      validatorOptionValues[letter] = answer;
    }
    else {
      const value = wrongValues[wrong++]!;
      choices[letter] = String(value);
      validatorOptionValues[letter] = value;
      distractorRationales[letter] = rationales[wrong - 1]!;
    }
  }
  return buildMcQuestion({ ...question, validatorArgs: { ...baseArgs, format: 'mc', optionValues: validatorOptionValues }, choices, correctAnswer: key, distractorRationales });
}
