import { validateQuestion } from '../../domain/validation';
import type { ChoiceLetter, MathSprQuestion, Question } from '../../domain/types';
import { canonicalRational } from './rational';
import { ADVANCED_MATH_VALIDATORS } from './validators/advancedMath';
import { ALGEBRA_VALIDATORS } from './validators/algebra';
import { DATA_ANALYSIS_VALIDATORS } from './validators/dataAnalysis';
import { EXAM_11_MATH_VALIDATORS } from './validators/exam11';
import { EXAM_12_MATH_VALIDATORS } from './validators/exam12';
import { EXAM_13_MATH_VALIDATORS } from './validators/exam13';
import { EXAM_14_MATH_VALIDATORS } from './validators/exam14';
import { EXAM_15_MATH_VALIDATORS } from './validators/exam15';
import { GEOMETRY_VALIDATORS } from './validators/geometry';
import type { ValidationIssue } from '../../domain/validation';

export type MathValidatorResult =
  | { readonly format: 'mc'; readonly correctAnswer: ChoiceLetter }
  | { readonly format: 'spr'; readonly acceptedAnswers: readonly string[] };

export type MathValidator = (args: unknown) => MathValidatorResult;
export type ValidatorRegistry = ReadonlyMap<string, MathValidator>;
export type ValidatorEntries =
  | Iterable<readonly [string, MathValidator]>
  | Readonly<Record<string, MathValidator>>;

function entriesOf(input: ValidatorEntries): Iterable<readonly [string, MathValidator]> {
  if (typeof input === 'object' && input !== null && Symbol.iterator in input) {
    return input as Iterable<readonly [string, MathValidator]>;
  }
  return Object.entries(input as Readonly<Record<string, MathValidator>>);
}

/** Build an immutable lookup while retaining duplicate-entry detection from iterable inputs. */
export function registerMathValidators(input: ValidatorEntries): ValidatorRegistry {
  const validators = new Map<string, MathValidator>();
  for (const [id, validator] of entriesOf(input)) {
    if (typeof id !== 'string' || id.trim().length === 0) throw new TypeError('Math validator IDs must be non-empty strings.');
    if (validators.has(id)) throw new Error(`Duplicate Math validator ID: ${id}`);
    if (typeof validator !== 'function') throw new TypeError(`Math validator ${id} must be a function.`);
    validators.set(id, validator);
  }
  return validators;
}

export const MATH_VALIDATORS: ValidatorRegistry = registerMathValidators([
  ...Object.entries(ALGEBRA_VALIDATORS),
  ...Object.entries(ADVANCED_MATH_VALIDATORS),
  ...Object.entries(DATA_ANALYSIS_VALIDATORS),
  ...Object.entries(GEOMETRY_VALIDATORS),
  ...Object.entries(EXAM_11_MATH_VALIDATORS),
  ...Object.entries(EXAM_12_MATH_VALIDATORS),
  ...Object.entries(EXAM_13_MATH_VALIDATORS),
  ...Object.entries(EXAM_14_MATH_VALIDATORS),
  ...Object.entries(EXAM_15_MATH_VALIDATORS),
]);

function blockingIssue(code: string, message: string, questionId?: string): ValidationIssue {
  return { code, severity: 'blocking', ...(questionId ? { questionId } : {}), message };
}

function canonicalAnswers(question: MathSprQuestion): readonly string[] | null {
  try {
    return [...new Set(question.acceptedAnswers.map(canonicalRational))].sort();
  } catch {
    return null;
  }
}

/** Re-solve a Math question from validatorArgs and compare its stored answer independently. */
export function verifyMathQuestion(question: Question, registry: ValidatorRegistry = MATH_VALIDATORS): ValidationIssue[] {
  const issues = validateQuestion(question);
  if (question.section !== 'math') {
    return [...issues, blockingIssue('NOT_A_MATH_QUESTION', 'Independent Math verification requires a Math item.', question.id)];
  }

  const validatorId = question.validatorId;
  const validator = registry.get(validatorId);
  if (!validator) {
    return [...issues, blockingIssue('UNKNOWN_MATH_VALIDATOR', `No Math validator is registered for ${validatorId}.`, question.id)];
  }

  let computed: MathValidatorResult;
  try {
    computed = validator(question.validatorArgs);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Math validator threw a non-error value.';
    return [...issues, blockingIssue('MATH_VALIDATOR_ERROR', message, question.id)];
  }

  if (!computed || (computed.format !== 'mc' && computed.format !== 'spr')) {
    return [...issues, blockingIssue('INVALID_MATH_VALIDATOR_RESULT', 'Math validator returned an invalid result.', question.id)];
  }
  if (computed.format !== question.format) {
    return [...issues, blockingIssue('MATH_VALIDATOR_FORMAT_MISMATCH', 'Math validator result format does not match the question.', question.id)];
  }

  if (question.format === 'mc') {
    if (computed.format !== 'mc' || computed.correctAnswer !== question.correctAnswer) {
      issues.push(blockingIssue('MATH_KEY_MISMATCH', 'Stored multiple-choice key differs from the independently recomputed answer.', question.id));
    }
    return issues;
  }

  if (computed.format !== 'spr' || !Array.isArray(computed.acceptedAnswers) || computed.acceptedAnswers.length === 0) {
    issues.push(blockingIssue('INVALID_MATH_VALIDATOR_RESULT', 'SPR validator must return at least one accepted answer.', question.id));
    return issues;
  }
  let expected: readonly string[];
  try {
    expected = [...new Set(computed.acceptedAnswers.map((answer) => canonicalRational(answer)))].sort();
  } catch {
    issues.push(blockingIssue('INVALID_MATH_VALIDATOR_RESULT', 'SPR validator returned malformed accepted answers.', question.id));
    return issues;
  }
  const actual = canonicalAnswers(question);
  if (!actual || actual.length !== expected.length || actual.some((answer, index) => answer !== expected[index])) {
    issues.push(blockingIssue('MATH_KEY_MISMATCH', 'Stored SPR answers differ from the independently recomputed answer set.', question.id));
  }
  return issues;
}
