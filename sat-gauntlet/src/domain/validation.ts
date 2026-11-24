import { EXAM_BLUEPRINT, EXAM_IDS } from './blueprint';
import { findNearDuplicates, normalizedQuestionContent } from './similarity';
import type {
  ChoiceLetter,
  DomainId,
  Exam,
  ExamId,
  MathDomainId,
  ModuleId,
  Question,
  ReadingWritingDomainId,
  ReadingWritingSubject,
  SectionId,
} from './types';

export type ValidationSeverity = 'blocking' | 'warning';

export interface ValidationIssue {
  readonly code: string;
  readonly severity: ValidationSeverity;
  readonly questionId?: string;
  readonly message: string;
}

export interface ValidationReport {
  readonly issues: readonly ValidationIssue[];
  readonly blocking: readonly ValidationIssue[];
  readonly passed: boolean;
}

const CHOICE_LETTERS: readonly ChoiceLetter[] = ['A', 'B', 'C', 'D'];
const RW_DOMAINS: readonly ReadingWritingDomainId[] = [
  'craft-and-structure',
  'information-and-ideas',
  'expression-of-ideas',
  'standard-english-conventions',
];
const MATH_DOMAINS: readonly MathDomainId[] = [
  'algebra',
  'advanced-math',
  'problem-solving-and-data-analysis',
  'geometry-and-trigonometry',
];
const RW_SUBJECTS: readonly ReadingWritingSubject[] = [
  'science',
  'history-social-studies',
  'humanities',
  'literature',
];
const NUMERIC_RESPONSE = /^-?(?:\d+(?:\.\d+)?|\.\d+|\d+\/\d+)$/u;

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isExamId(value: unknown): value is ExamId {
  return typeof value === 'number' && EXAM_IDS.some((id) => id === value);
}

function isModuleId(value: unknown): value is ModuleId {
  return value === 1 || value === 2;
}

function isSectionId(value: unknown): value is SectionId {
  return value === 'reading-writing' || value === 'math';
}

function isChoiceLetter(value: unknown): value is ChoiceLetter {
  return typeof value === 'string' && CHOICE_LETTERS.some((letter) => letter === value);
}

function issue(code: string, message: string, questionId?: string): ValidationIssue {
  return questionId
    ? { code, severity: 'blocking', questionId, message }
    : { code, severity: 'blocking', message };
}

function makeReport(issues: readonly ValidationIssue[]): ValidationReport {
  const blocking = issues.filter((entry) => entry.severity === 'blocking');
  return { issues, blocking, passed: blocking.length === 0 };
}

function wordCount(value: string): number {
  return value.trim() ? value.trim().split(/\s+/u).length : 0;
}

function isValidNumericResponse(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const normalized = value.trim();
  if (!normalized || !NUMERIC_RESPONSE.test(normalized)) return false;

  const slash = normalized.indexOf('/');
  if (slash >= 0) {
    const denominator = Number(normalized.slice(slash + 1));
    if (!Number.isFinite(denominator) || denominator <= 0) return false;
  }
  const numerator = slash >= 0 ? normalized.slice(0, slash) : normalized;
  return Number.isFinite(Number(numerator));
}

function validateSource(source: unknown, questionId: string | undefined, issues: ValidationIssue[]): void {
  if (!isRecord(source)) {
    issues.push(issue('INVALID_SOURCE', 'Question source metadata is missing or malformed.', questionId));
    return;
  }

  if (source.kind === 'original') {
    if (!isText(source.label)) {
      issues.push(issue('INVALID_SOURCE', 'Original source metadata requires a label.', questionId));
    }
    return;
  }

  if (source.kind === 'public-domain') {
    if (
      !isText(source.label) ||
      !isText(source.title) ||
      !isText(source.author) ||
      typeof source.publicationYear !== 'number' ||
      !Number.isInteger(source.publicationYear) ||
      !isText(source.url)
    ) {
      issues.push(issue('INVALID_SOURCE', 'Public-domain source metadata is incomplete.', questionId));
    }
    return;
  }

  issues.push(issue('INVALID_SOURCE', 'Question source kind must be original or public-domain.', questionId));
}

/** Runtime-safe schema and item-level checks for untrusted question data. */
export function validateQuestion(input: unknown): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!isRecord(input)) {
    return [issue('INVALID_QUESTION', 'Question must be an object.')];
  }

  const question = input;
  const questionId = typeof question.id === 'string' && question.id.trim() ? question.id : undefined;
  if (!questionId) issues.push(issue('INVALID_QUESTION_ID', 'Question ID must be a non-empty string.'));
  if (!isExamId(question.examId)) {
    issues.push(issue('INVALID_EXAM_ID', 'Question exam ID must be one of Exams 11 through 15.', questionId));
  }
  if (!isSectionId(question.section)) {
    issues.push(issue('INVALID_SECTION', 'Question section must be reading-writing or math.', questionId));
  }
  if (!isModuleId(question.module)) {
    issues.push(issue('INVALID_MODULE', 'Question module must be 1 or 2.', questionId));
  }
  if (!isText(question.skill)) issues.push(issue('INVALID_SKILL', 'Question skill must be non-empty.', questionId));
  if (!isText(question.stem)) issues.push(issue('INVALID_STEM', 'Question stem must be non-empty.', questionId));
  if (question.difficulty !== 'hard' && question.difficulty !== 'very-hard') {
    issues.push(issue('INVALID_DIFFICULTY', 'Question difficulty must be hard or very-hard.', questionId));
  }
  if (
    !Array.isArray(question.difficultyEvidence) ||
    question.difficultyEvidence.length === 0 ||
    !question.difficultyEvidence.every(isText)
  ) {
    issues.push(issue('INVALID_DIFFICULTY_EVIDENCE', 'Difficulty evidence must contain non-empty text.', questionId));
  }
  if (!isText(question.strategy)) issues.push(issue('INVALID_STRATEGY', 'Question strategy must be non-empty.', questionId));
  if (!isText(question.solution)) issues.push(issue('INVALID_SOLUTION', 'Question solution must be non-empty.', questionId));
  validateSource(question.source, questionId, issues);

  if (question.section === 'reading-writing') {
    if (typeof question.domain !== 'string' || !RW_DOMAINS.includes(question.domain as ReadingWritingDomainId)) {
      issues.push(issue('UNKNOWN_DOMAIN', 'Reading and Writing question has an unknown domain.', questionId));
    }
    if (typeof question.subject !== 'string' || !RW_SUBJECTS.includes(question.subject as ReadingWritingSubject)) {
      issues.push(issue('UNKNOWN_SUBJECT', 'Reading and Writing question has an unknown subject.', questionId));
    }
    if (typeof question.passage !== 'string') {
      issues.push(issue('INVALID_PASSAGE', 'Reading and Writing question passage must be text.', questionId));
    } else {
      const count = wordCount(question.passage);
      if (count < 25 || count > 150) {
        issues.push(
          issue('PASSAGE_WORD_COUNT', `Reading and Writing passages must contain 25–150 words; found ${count}.`, questionId),
        );
      }
    }
  } else if (question.section === 'math') {
    if (typeof question.domain !== 'string' || !MATH_DOMAINS.includes(question.domain as MathDomainId)) {
      issues.push(issue('UNKNOWN_DOMAIN', 'Math question has an unknown domain.', questionId));
    }
    if (!isText(question.validatorId)) {
      issues.push(issue('INVALID_VALIDATOR_ID', 'Math question requires a validator ID.', questionId));
    }
    if (!isRecord(question.validatorArgs)) {
      issues.push(issue('INVALID_VALIDATOR_ARGS', 'Math validator arguments must be an object.', questionId));
    }
    if (typeof question.isContextual !== 'boolean') {
      issues.push(issue('INVALID_CONTEXT_FLAG', 'Math contextual flag must be boolean.', questionId));
    }
  }

  if (question.format === 'mc') {
    const choices = question.choices;
    if (!isRecord(choices)) {
      issues.push(issue('INVALID_CHOICES', 'Multiple-choice item must define four answer choices.', questionId));
    } else {
      const choiceKeys = Object.keys(choices).sort();
      const expectedKeys = [...CHOICE_LETTERS].sort();
      if (
        choiceKeys.length !== expectedKeys.length ||
        choiceKeys.some((letter, index) => letter !== expectedKeys[index]) ||
        !CHOICE_LETTERS.every((letter) => isText(choices[letter]))
      ) {
        issues.push(issue('INVALID_CHOICES', 'Multiple-choice item must define non-empty A, B, C, and D choices only.', questionId));
      }
    }

    let answerKey: ChoiceLetter | undefined;
    if (Array.isArray(question.correctAnswer) && question.correctAnswer.length > 1) {
      issues.push(issue('MULTIPLE_ANSWER_KEYS', 'Multiple-choice item cannot have more than one keyed answer.', questionId));
    } else if (isChoiceLetter(question.correctAnswer)) {
      answerKey = question.correctAnswer;
    } else {
      issues.push(issue('INVALID_ANSWER_KEY', 'Multiple-choice item must have exactly one A–D keyed answer.', questionId));
    }

    if (!isRecord(question.distractorRationales)) {
      issues.push(issue('MISSING_DISTRACTOR_RATIONALE', 'Each wrong option requires a distractor rationale.', questionId));
    } else {
      for (const letter of CHOICE_LETTERS) {
        if (letter !== answerKey && !isText(question.distractorRationales[letter])) {
          issues.push(
            issue('MISSING_DISTRACTOR_RATIONALE', `Wrong option ${letter} requires a non-empty distractor rationale.`, questionId),
          );
        }
      }
    }
  } else if (question.format === 'spr') {
    if (question.section !== 'math') {
      issues.push(issue('INVALID_QUESTION_FORMAT', 'Student-produced response is only valid in Math.', questionId));
    }
    if (!Array.isArray(question.acceptedAnswers) || question.acceptedAnswers.length === 0) {
      issues.push(issue('INVALID_SPR_ANSWERS', 'SPR item must list at least one accepted numeric answer.', questionId));
    } else if (!question.acceptedAnswers.every(isValidNumericResponse)) {
      issues.push(issue('INVALID_SPR_SYNTAX', 'Every accepted SPR answer must use valid integer, decimal, or non-zero-denominator fraction syntax.', questionId));
    }
  } else {
    issues.push(issue('INVALID_QUESTION_FORMAT', 'Question format must be mc or spr.', questionId));
  }

  return issues;
}

function asQuestion(value: unknown): Question | undefined {
  return isRecord(value) ? (value as unknown as Question) : undefined;
}

function countBy<T extends string>(values: readonly T[]): Map<T, number> {
  const counts = new Map<T, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts;
}

function addQuotaIssue(
  issues: ValidationIssue[],
  code: string,
  label: string,
  actual: number,
  expected: number,
): void {
  if (actual !== expected) {
    issues.push(issue(code, `${label} must be ${expected}; found ${actual}.`));
  }
}

function validateExamObject(examInput: unknown): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!isRecord(examInput)) {
    return [issue('INVALID_EXAM', 'Exam must be an object.')];
  }

  const exam = examInput;
  const examId = exam.id;
  if (!isExamId(examId)) issues.push(issue('INVALID_EXAM_ID', 'Exam ID must be one of Exams 11 through 15.'));
  if (!isText(exam.title)) issues.push(issue('INVALID_EXAM_TITLE', 'Exam title must be non-empty.'));
  if (!Array.isArray(exam.questions)) {
    issues.push(issue('INVALID_QUESTION_LIST', 'Exam questions must be an array.'));
    return issues;
  }

  const questions = exam.questions.map(asQuestion);
  const validQuestions = questions.filter((question): question is Question => question !== undefined);
  if (exam.questions.length !== EXAM_BLUEPRINT.readingWriting.total + EXAM_BLUEPRINT.math.total) {
    issues.push(
      issue(
        'QUESTION_COUNT',
        `Each exam must contain ${EXAM_BLUEPRINT.readingWriting.total + EXAM_BLUEPRINT.math.total} questions; found ${exam.questions.length}.`,
      ),
    );
  }

  for (const rawQuestion of exam.questions) {
    issues.push(...validateQuestion(rawQuestion));
  }

  const ids = new Set<string>();
  for (const question of validQuestions) {
    const id = typeof question.id === 'string' ? question.id : '';
    if (!id) continue;
    if (ids.has(id)) issues.push(issue('DUPLICATE_QUESTION_ID', `Question ID ${id} is repeated.`, id));
    else ids.add(id);
  }

  const bySection = countBy(
    validQuestions
      .map((question) => question.section)
      .filter((section): section is SectionId => section === 'reading-writing' || section === 'math'),
  );
  addQuotaIssue(issues, 'SECTION_COUNT', 'Reading and Writing question count', bySection.get('reading-writing') ?? 0, EXAM_BLUEPRINT.readingWriting.total);
  addQuotaIssue(issues, 'SECTION_COUNT', 'Math question count', bySection.get('math') ?? 0, EXAM_BLUEPRINT.math.total);

  const moduleSpecs: readonly {
    section: SectionId;
    module: ModuleId;
    expected: number;
    label: string;
  }[] = [
    { section: 'reading-writing', module: 1, expected: EXAM_BLUEPRINT.readingWriting.modules[1], label: 'Reading and Writing module 1' },
    { section: 'reading-writing', module: 2, expected: EXAM_BLUEPRINT.readingWriting.modules[2], label: 'Reading and Writing module 2' },
    { section: 'math', module: 1, expected: EXAM_BLUEPRINT.math.modules[1], label: 'Math module 1' },
    { section: 'math', module: 2, expected: EXAM_BLUEPRINT.math.modules[2], label: 'Math module 2' },
  ];
  for (const spec of moduleSpecs) {
    const actual = validQuestions.filter((question) => question.section === spec.section && question.module === spec.module).length;
    addQuotaIssue(issues, 'MODULE_COUNT', spec.label, actual, spec.expected);
  }

  const rwQuestions = validQuestions.filter((question) => question.section === 'reading-writing');
  const mathQuestions = validQuestions.filter((question) => question.section === 'math');
  for (const [domain, expected] of Object.entries(EXAM_BLUEPRINT.readingWriting.domains) as [ReadingWritingDomainId, number][]) {
    const actual = rwQuestions.filter((question) => question.domain === domain).length;
    addQuotaIssue(issues, 'RW_DOMAIN_QUOTA', `Reading and Writing ${domain} domain quota`, actual, expected);
  }
  for (const [domain, expected] of Object.entries(EXAM_BLUEPRINT.math.domains) as [MathDomainId, number][]) {
    const actual = mathQuestions.filter((question) => question.domain === domain).length;
    addQuotaIssue(issues, 'MATH_DOMAIN_QUOTA', `Math ${domain} domain quota`, actual, expected);
  }
  const expectedSubjects: Readonly<Record<ReadingWritingSubject, number>> = {
    science: 14,
    'history-social-studies': 14,
    humanities: 13,
    literature: 13,
  };
  for (const [subject, expected] of Object.entries(expectedSubjects) as [ReadingWritingSubject, number][]) {
    const actual = rwQuestions.filter((question) => 'subject' in question && question.subject === subject).length;
    addQuotaIssue(issues, 'RW_SUBJECT_QUOTA', `Reading and Writing ${subject} subject quota`, actual, expected);
  }

  const mathFormats = countBy(
    mathQuestions
      .map((question) => question.format)
      .filter((format): format is 'mc' | 'spr' => format === 'mc' || format === 'spr'),
  );
  addQuotaIssue(issues, 'FORMAT_QUOTA', 'Math multiple-choice count', mathFormats.get('mc') ?? 0, EXAM_BLUEPRINT.math.formats.multipleChoice);
  addQuotaIssue(issues, 'FORMAT_QUOTA', 'Math SPR count', mathFormats.get('spr') ?? 0, EXAM_BLUEPRINT.math.formats.spr);
  for (const module of [1, 2] as const) {
    const moduleMath = mathQuestions.filter((question) => question.module === module);
    const expected = EXAM_BLUEPRINT.math.moduleFormats[module];
    addQuotaIssue(issues, 'FORMAT_QUOTA', `Math module ${module} multiple-choice count`, moduleMath.filter((question) => question.format === 'mc').length, expected.multipleChoice);
    addQuotaIssue(issues, 'FORMAT_QUOTA', `Math module ${module} SPR count`, moduleMath.filter((question) => question.format === 'spr').length, expected.spr);
  }
  addQuotaIssue(
    issues,
    'CONTEXTUAL_QUOTA',
    'Contextual Math question count',
    mathQuestions.filter((question) => 'isContextual' in question && question.isContextual === true).length,
    EXAM_BLUEPRINT.math.contextual,
  );

  const veryHardReadingWriting = rwQuestions.filter((question) => question.difficulty === 'very-hard').length;
  const veryHardMath = mathQuestions.filter((question) => question.difficulty === 'very-hard').length;
  const veryHardTotal = veryHardReadingWriting + veryHardMath;
  if (veryHardReadingWriting < 22 || veryHardMath < 18 || veryHardTotal < 40) {
    issues.push(
      issue(
        'VERY_HARD_QUOTA',
        `Each exam requires at least 22 very-hard Reading and Writing, 18 very-hard Math, and 40 total; found ${veryHardReadingWriting}, ${veryHardMath}, and ${veryHardTotal}.`,
      ),
    );
  }

  const mcQuestions = validQuestions.filter((question) => question.format === 'mc');
  const answerCounts: Record<ChoiceLetter, number> = { A: 0, B: 0, C: 0, D: 0 };
  const keySequence: { key: ChoiceLetter; id: string }[] = [];
  for (const question of mcQuestions) {
    if (!isChoiceLetter(question.correctAnswer)) continue;
    answerCounts[question.correctAnswer] += 1;
    keySequence.push({ key: question.correctAnswer, id: question.id });
  }
  const orderedCounts = Object.values(answerCounts).sort((left, right) => left - right);
  if (orderedCounts.length === 4 && orderedCounts[3]! - orderedCounts[0]! > 1) {
    issues.push(
      issue('ANSWER_DISTRIBUTION', `MC answer counts must differ by no more than one; found A=${answerCounts.A}, B=${answerCounts.B}, C=${answerCounts.C}, D=${answerCounts.D}.`),
    );
  }

  for (let index = 0; index < keySequence.length; index += 1) {
    let streakEnd = index + 1;
    while (streakEnd < keySequence.length && keySequence[streakEnd]!.key === keySequence[index]!.key) streakEnd += 1;
    if (streakEnd - index > 2) {
      issues.push(issue('ANSWER_STREAK', `Answer key ${keySequence[index]!.key} appears ${streakEnd - index} times consecutively.`, keySequence[index]!.id));
      index = streakEnd - 1;
    }
  }
  for (let index = 0; index + 7 < keySequence.length; index += 1) {
    const isRepeatedFourLetterCycle = [0, 1, 2, 3].every(
      (offset) => keySequence[index + offset]!.key === keySequence[index + 4 + offset]!.key,
    );
    if (isRepeatedFourLetterCycle) {
      issues.push(issue('ANSWER_CYCLE', 'An answer-letter sequence repeats as a four-letter cycle.', keySequence[index]!.id));
      break;
    }
  }

  const exactContents = new Map<string, string>();
  for (const question of validQuestions) {
    const content = normalizedQuestionContent(question);
    if (!content) continue;
    const previousId = exactContents.get(content);
    if (previousId) {
      issues.push(issue('DUPLICATE_CONTENT', `Question ${question.id} duplicates normalized content from ${previousId}.`, question.id));
    } else if (question.id) {
      exactContents.set(content, question.id);
    }
  }

  return issues;
}

/** Validate an exam object and its per-exam quotas without mutating it. */
export function validateExam(exam: Exam): ValidationReport {
  return makeReport(validateExamObject(exam));
}

/** Validate exam-local rules and cross-exam IDs, exact content, and similarity. */
export function validateExamSet(exams: readonly Exam[]): ValidationReport {
  const issues: ValidationIssue[] = [];
  if (!Array.isArray(exams)) return makeReport([issue('INVALID_EXAM_SET', 'Exam set must be an array.')]);

  const allQuestions: Question[] = [];
  const globalIds = new Map<string, number>();
  const globalContent = new Map<string, { id: string; examIndex: number }>();

  exams.forEach((exam, examIndex) => {
    issues.push(...validateExamObject(exam));
    if (!isRecord(exam) || !Array.isArray(exam.questions)) return;

    for (const rawQuestion of exam.questions) {
      const question = asQuestion(rawQuestion);
      if (!question) continue;
      allQuestions.push(question);

      if (typeof question.id === 'string' && question.id) {
        const firstExamIndex = globalIds.get(question.id);
        if (firstExamIndex !== undefined && firstExamIndex !== examIndex) {
          issues.push(issue('DUPLICATE_QUESTION_ID', `Question ID ${question.id} appears in multiple exams.`, question.id));
        } else if (firstExamIndex === undefined) {
          globalIds.set(question.id, examIndex);
        }
      }

      const content = normalizedQuestionContent(question);
      if (!content) continue;
      const previous = globalContent.get(content);
      if (previous && previous.examIndex !== examIndex) {
        issues.push(issue('DUPLICATE_CONTENT', `Question ${question.id} duplicates normalized content from ${previous.id}.`, question.id));
      } else if (!previous) {
        globalContent.set(content, {
          id: typeof question.id === 'string' ? question.id : `question-${allQuestions.length}`,
          examIndex,
        });
      }
    }
  });

  for (const finding of findNearDuplicates(allQuestions)) {
    issues.push(issue('SIMILARITY_THRESHOLD', finding.message, finding.questionIdA));
  }

  return makeReport(issues);
}
