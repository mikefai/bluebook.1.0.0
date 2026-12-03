import type {
  ChoiceLetter,
  Exam,
  ExamId,
  MathDomainId,
  MathMultipleChoiceQuestion,
  MathSprQuestion,
  ModuleId,
  Question,
  ReadingWritingDomainId,
  ReadingWritingMultipleChoiceQuestion,
  ReadingWritingSubject,
} from '../domain/types';

const CHOICE_LETTERS: readonly ChoiceLetter[] = ['A', 'B', 'C', 'D'];

function rationalesFor(
  correctAnswer: ChoiceLetter,
  key: string,
): Partial<Record<ChoiceLetter, string>> {
  return Object.fromEntries(
    CHOICE_LETTERS.filter((letter) => letter !== correctAnswer).map((letter) => [
      letter,
      `Fixture rationale for ${key} option ${letter}.`,
    ]),
  ) as Partial<Record<ChoiceLetter, string>>;
}

function fixturePassage(key: string): string {
  return Array.from({ length: 30 }, (_, index) => `${key}passageword${index + 1}`).join(' ');
}

function fixtureStem(key: string): string {
  return `Evaluate the claim associated with ${key}signalalpha ${key}signalbeta ${key}signalgamma.`;
}

export function validQuestion(
  overrides: Partial<ReadingWritingMultipleChoiceQuestion> = {},
): ReadingWritingMultipleChoiceQuestion {
  const base = {
    id: 'fixture-rw-01',
    examId: 11,
    section: 'reading-writing',
    module: 1,
    domain: 'craft-and-structure',
    subject: 'science',
    skill: 'central-idea',
    passage: fixturePassage('fixture-rw-01'),
    stem: fixtureStem('fixture-rw-01'),
    difficulty: 'very-hard',
    difficultyEvidence: ['The item requires layered inference from multiple constraints.'],
    strategy: 'Track each stated constraint before choosing.',
    solution: 'The keyed choice follows from all stated constraints.',
    source: { kind: 'original', label: 'Synthetic test fixture' },
    format: 'mc',
    choices: {
      A: 'Fixture answer A',
      B: 'Fixture answer B',
      C: 'Fixture answer C',
      D: 'Fixture answer D',
    },
    correctAnswer: 'B',
    distractorRationales: rationalesFor('B', 'fixture-rw-01'),
  } satisfies ReadingWritingMultipleChoiceQuestion;

  return { ...base, ...overrides };
}

export function validMathQuestion(
  overrides: Partial<MathMultipleChoiceQuestion> = {},
): MathMultipleChoiceQuestion {
  const base = {
    id: 'fixture-math-01',
    examId: 11,
    section: 'math',
    module: 1,
    domain: 'algebra',
    skill: 'linear-equations',
    stem: fixtureStem('fixture-math-01'),
    difficulty: 'very-hard',
    difficultyEvidence: ['The solution requires multiple nontrivial transformations.'],
    strategy: 'Isolate the target while preserving equivalence.',
    solution: 'The independent substitution confirms the keyed choice.',
    source: { kind: 'original', label: 'Synthetic test fixture' },
    validatorId: 'fixture.algebra',
    validatorArgs: { coefficient: 3, result: 12 },
    isContextual: false,
    format: 'mc',
    choices: {
      A: 'Fixture answer A',
      B: 'Fixture answer B',
      C: 'Fixture answer C',
      D: 'Fixture answer D',
    },
    correctAnswer: 'C',
    distractorRationales: rationalesFor('C', 'fixture-math-01'),
  } satisfies MathMultipleChoiceQuestion;

  return { ...base, ...overrides };
}

export function validSprQuestion(
  overrides: Partial<MathSprQuestion> = {},
): MathSprQuestion {
  const base = {
    id: 'fixture-math-spr-01',
    examId: 11,
    section: 'math',
    module: 1,
    domain: 'algebra',
    skill: 'linear-equations',
    stem: fixtureStem('fixture-math-spr-01'),
    difficulty: 'very-hard',
    difficultyEvidence: ['The solution requires multiple nontrivial transformations.'],
    strategy: 'Isolate the target while preserving equivalence.',
    solution: 'The accepted value satisfies the original equation.',
    source: { kind: 'original', label: 'Synthetic test fixture' },
    validatorId: 'fixture.algebra-spr',
    validatorArgs: { coefficient: 2, result: 10 },
    isContextual: false,
    format: 'spr',
    acceptedAnswers: ['5'],
  } satisfies MathSprQuestion;

  return { ...base, ...overrides };
}

function repeat<const T extends string>(value: T, count: number): T[] {
  return Array.from({ length: count }, () => value);
}

const RW_DOMAINS_BY_MODULE: readonly ReadingWritingDomainId[] = [
  ...repeat('craft-and-structure', 8),
  ...repeat('information-and-ideas', 7),
  ...repeat('expression-of-ideas', 6),
  ...repeat('standard-english-conventions', 6),
  ...repeat('craft-and-structure', 7),
  ...repeat('information-and-ideas', 7),
  ...repeat('expression-of-ideas', 5),
  ...repeat('standard-english-conventions', 8),
];

const RW_SUBJECTS_BY_MODULE: readonly ReadingWritingSubject[] = [
  ...repeat('science', 7),
  ...repeat('history-social-studies', 7),
  ...repeat('humanities', 6),
  ...repeat('literature', 7),
  ...repeat('science', 7),
  ...repeat('history-social-studies', 7),
  ...repeat('humanities', 7),
  ...repeat('literature', 6),
];

const MATH_DOMAINS_BY_MODULE: readonly MathDomainId[] = [
  ...repeat('algebra', 8),
  ...repeat('advanced-math', 8),
  ...repeat('problem-solving-and-data-analysis', 3),
  ...repeat('geometry-and-trigonometry', 3),
  ...repeat('algebra', 7),
  ...repeat('advanced-math', 7),
  ...repeat('problem-solving-and-data-analysis', 4),
  ...repeat('geometry-and-trigonometry', 4),
];

const ANSWER_PATTERN: readonly ChoiceLetter[] = ['A', 'B', 'C', 'D', 'A', 'C', 'B', 'D'];

function answerAt(index: number): ChoiceLetter {
  return ANSWER_PATTERN[index % ANSWER_PATTERN.length]!;
}

function choicesFor(key: string): Record<ChoiceLetter, string> {
  return {
    A: `${key} option alpha`,
    B: `${key} option bravo`,
    C: `${key} option charlie`,
    D: `${key} option delta`,
  };
}

function makeReadingWritingQuestion(
  examId: ExamId,
  index: number,
): ReadingWritingMultipleChoiceQuestion {
  const module = index < 27 ? 1 : 2;
  const localIndex = index % 27;
  const id = `sat${examId}-rw-m${module}-${String(localIndex + 1).padStart(2, '0')}`;
  const correctAnswer = answerAt(index);

  return {
    id,
    examId,
    section: 'reading-writing',
    module,
    domain: RW_DOMAINS_BY_MODULE[index]!,
    subject: RW_SUBJECTS_BY_MODULE[index]!,
    skill: 'evidence-based-reasoning',
    passage: fixturePassage(id),
    stem: fixtureStem(id),
    difficulty: 'very-hard',
    difficultyEvidence: [`Fixture item ${id} requires layered inference.`],
    strategy: 'Separate the claim from its supporting evidence.',
    solution: 'The stated evidence entails the keyed answer.',
    source: { kind: 'original', label: 'Synthetic validation fixture' },
    format: 'mc',
    choices: choicesFor(id),
    correctAnswer,
    distractorRationales: rationalesFor(correctAnswer, id),
  };
}

function isMathMultipleChoice(index: number): boolean {
  return index < 17 || (index >= 22 && index < 38);
}

function makeMathQuestion(examId: ExamId, index: number, mcAnswerIndex: number): Question {
  const module: ModuleId = index < 22 ? 1 : 2;
  const localIndex = index % 22;
  const id = `sat${examId}-math-m${module}-${String(localIndex + 1).padStart(2, '0')}`;
  const domain = MATH_DOMAINS_BY_MODULE[index]!;
  const common = {
    id,
    examId,
    section: 'math' as const,
    module,
    domain,
    skill: `${domain}-fixture-skill`,
    stem: fixtureStem(id),
    difficulty: 'very-hard' as const,
    difficultyEvidence: [`Fixture item ${id} requires multiple transformations.`],
    strategy: 'Write the governing relationship before simplifying.',
    solution: 'Substitution into the original relationship verifies the result.',
    source: { kind: 'original' as const, label: 'Synthetic validation fixture' },
    validatorId: `fixture.${domain}`,
    validatorArgs: { fixtureIndex: index + 1 },
    isContextual: index < 14,
  };

  if (isMathMultipleChoice(index)) {
    const correctAnswer = answerAt(mcAnswerIndex);
    return {
      ...common,
      format: 'mc',
      choices: choicesFor(id),
      correctAnswer,
      distractorRationales: rationalesFor(correctAnswer, id),
    };
  }

  return {
    ...common,
    format: 'spr',
    acceptedAnswers: [String((index + 1) * 3)],
  };
}

export function validExam(examId: ExamId = 11): Exam {
  const readingWriting = Array.from({ length: 54 }, (_, index) =>
    makeReadingWritingQuestion(examId, index),
  );
  let mathMultipleChoiceIndex = 0;
  const math = Array.from({ length: 44 }, (_, index) => {
    const isMc = isMathMultipleChoice(index);
    const question = makeMathQuestion(
      examId,
      index,
      readingWriting.length + mathMultipleChoiceIndex,
    );
    if (isMc) mathMultipleChoiceIndex += 1;
    return question;
  });

  return {
    id: examId,
    title: `Exam ${examId}`,
    questions: [...readingWriting, ...math],
  };
}
