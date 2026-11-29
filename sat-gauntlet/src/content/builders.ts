import { validateQuestion } from '../domain/validation';
import type {
  MathSprQuestion,
  MultipleChoiceQuestion,
  Question,
} from '../domain/types';

export type McQuestionInput = Omit<MultipleChoiceQuestion, 'format'>;
export type SprQuestionInput = Omit<MathSprQuestion, 'format'>;

function assertValid(question: Question): void {
  const issues = validateQuestion(question);
  if (issues.length > 0) {
    throw new Error(`Cannot build invalid content: ${issues.map(({ code }) => code).join(', ')}`);
  }
}

/** Construct an MC question only after its key, wrong-option rationales, and evidence validate. */
export function buildMcQuestion(input: McQuestionInput): MultipleChoiceQuestion {
  const question = { ...input, format: 'mc' } as MultipleChoiceQuestion;
  assertValid(question);
  return question;
}
/** Construct an SPR question only after its accepted answers and evidence validate. */
export function buildSprQuestion(input: SprQuestionInput): MathSprQuestion {
  const question = { ...input, format: 'spr' } as MathSprQuestion;
  assertValid(question);
  return question;
}
