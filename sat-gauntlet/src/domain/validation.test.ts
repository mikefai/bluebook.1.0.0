import { describe, expect, it } from 'vitest';
import { validateExam, validateExamSet, validateQuestion } from './validation';
import { tokenTrigramJaccard } from './similarity';
import type { Exam, Question } from './types';
import { validExam, validQuestion, validSprQuestion } from '../test/fixtures';

function replaceFirstQuestion(
  exam: Exam,
  predicate: (question: Question) => boolean,
  patch: Record<string, unknown>,
): Exam {
  let replaced = false;
  const questions = exam.questions.map((question) => {
    if (!replaced && predicate(question)) {
      replaced = true;
      return { ...question, ...patch } as Question;
    }
    return question;
  });

  expect(replaced, 'the fixture mutation must find a target question').toBe(true);
  return { ...exam, questions };
}

function expectBlockingCode(report: ReturnType<typeof validateExam>, code: string): void {
  expect(report.passed).toBe(false);
  expect(report.blocking.some((issue) => issue.code === code)).toBe(true);
}

describe('adversarial SAT exam validation', () => {
  it('accepts the valid five-section quota fixture', () => {
    expect(validateExam(validExam()).passed).toBe(true);
    expect(validateQuestion(validQuestion())).toEqual([]);
    expect(validateQuestion(validSprQuestion())).toEqual([]);
  });

  it('blocks a module with the wrong question count', () => {
    const exam = validExam();
    const shortened = { ...exam, questions: exam.questions.slice(1) };

    expectBlockingCode(validateExam(shortened), 'MODULE_COUNT');
  });

  it('blocks a question with an unknown section domain', () => {
    const exam = validExam();
    const invalidDomain = replaceFirstQuestion(
      exam,
      (question) => question.section === 'reading-writing',
      { domain: 'literature-analysis' },
    );

    expectBlockingCode(validateExam(invalidDomain), 'UNKNOWN_DOMAIN');
  });

  it('blocks a Reading and Writing passage with 151 words', () => {
    const exam = validExam();
    const longPassage = Array.from({ length: 151 }, (_, index) => `word${index + 1}`).join(' ');
    const invalid = replaceFirstQuestion(
      exam,
      (question) => question.section === 'reading-writing',
      { passage: longPassage },
    );

    expectBlockingCode(validateExam(invalid), 'PASSAGE_WORD_COUNT');
  });

  it('blocks a multiple-choice item missing a wrong-option rationale', () => {
    const exam = validExam();
    const invalid = replaceFirstQuestion(
      exam,
      (question) => question.section === 'reading-writing',
      { distractorRationales: {} },
    );

    expectBlockingCode(validateExam(invalid), 'MISSING_DISTRACTOR_RATIONALE');
  });

  it('blocks raw input that supplies two answer keys', () => {
    const multipleKeys = {
      ...validQuestion(),
      correctAnswer: ['A', 'C'],
    };
    const issues = validateQuestion(multipleKeys);

    expect(issues.some((issue) => issue.code === 'MULTIPLE_ANSWER_KEYS' && issue.severity === 'blocking'))
      .toBe(true);
  });

  it('blocks an SPR answer that is outside the accepted numeric syntax', () => {
    const exam = validExam();
    const invalid = replaceFirstQuestion(
      exam,
      (question) => question.format === 'spr',
      { acceptedAnswers: ['not-a-number'] },
    );

    expectBlockingCode(validateExam(invalid), 'INVALID_SPR_SYNTAX');
  });

  it('blocks a Reading and Writing subject quota mutation', () => {
    const exam = validExam();
    const invalid = replaceFirstQuestion(
      exam,
      (question) => question.section === 'reading-writing' && question.subject === 'science',
      { subject: 'literature' },
    );

    expectBlockingCode(validateExam(invalid), 'RW_SUBJECT_QUOTA');
  });

  it('blocks a Reading and Writing domain quota mutation', () => {
    const exam = validExam();
    const invalid = replaceFirstQuestion(
      exam,
      (question) => question.section === 'reading-writing' && question.domain === 'craft-and-structure',
      { domain: 'information-and-ideas' },
    );

    expectBlockingCode(validateExam(invalid), 'RW_DOMAIN_QUOTA');
  });

  it('blocks an exam with only 39 very-hard questions', () => {
    const exam = validExam();
    let changed = 0;
    const questions = exam.questions.map((question) => {
      if (changed < 59) {
        changed += 1;
        return { ...question, difficulty: 'hard' as const };
      }
      return question;
    });

    expect(changed).toBe(59);
    expectBlockingCode(validateExam({ ...exam, questions }), 'VERY_HARD_QUOTA');
  });

  it('blocks MC answer distributions whose largest and smallest counts differ by more than one', () => {
    const exam = validExam();
    const skewedKeys = 'BCAADCADACBCDCDBDDACAABDABBCBDBDCBDBBCDDACBCABADBDBCABCADBBCADCABAACACDCBDBAADCBACDADCA';
    let mcIndex = 0;
    const questions = exam.questions.map((question) => {
      if (question.format !== 'mc') return question;
      const correctAnswer = skewedKeys[mcIndex]! as 'A' | 'B' | 'C' | 'D';
      mcIndex += 1;
      return { ...question, correctAnswer } as Question;
    });

    expect(mcIndex).toBe(87);
    const report = validateExam({ ...exam, questions });
    expectBlockingCode(report, 'ANSWER_DISTRIBUTION');
    expect(report.blocking.some((entry) => entry.code === 'ANSWER_STREAK' || entry.code === 'ANSWER_CYCLE'))
      .toBe(false);
  });

  it('blocks a three-answer-letter streak', () => {
    const exam = validExam();
    let mcIndex = 0;
    const questions = exam.questions.map((question) => {
      if (question.format !== 'mc') return question;
      const correctAnswer = mcIndex < 3 ? 'A' : question.correctAnswer;
      mcIndex += 1;
      return { ...question, correctAnswer } as Question;
    });

    expect(validateExam({ ...exam, questions }).blocking.some((issue) => issue.code === 'ANSWER_STREAK'))
      .toBe(true);
  });

  it('blocks a repeated four-letter answer cycle', () => {
    const exam = validExam();
    const cycle = ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D'] as const;
    let mcIndex = 0;
    const questions = exam.questions.map((question) => {
      if (question.format !== 'mc') return question;
      const correctAnswer = mcIndex < cycle.length ? cycle[mcIndex]! : question.correctAnswer;
      mcIndex += 1;
      return { ...question, correctAnswer } as Question;
    });

    expectBlockingCode(validateExam({ ...exam, questions }), 'ANSWER_CYCLE');
  });

  it('blocks repeated question IDs', () => {
    const exam = validExam();
    const duplicateId = exam.questions[0]!.id;
    const invalid = replaceFirstQuestion(
      exam,
      (question) => question.id === exam.questions[1]!.id,
      { id: duplicateId },
    );

    expectBlockingCode(validateExam(invalid), 'DUPLICATE_QUESTION_ID');
  });

  it('blocks exact normalized passage-and-stem duplicates across an exam set', () => {
    const first = validExam(11);
    const second = validExam(12);
    const firstContent = replaceFirstQuestion(first, () => true, {
      passage: 'A careful study found a shift in the river current.',
      stem: 'Which conclusion is supported by the passage?',
    });
    const secondContent = replaceFirstQuestion(second, () => true, {
      passage: 'a CAREFUL study found a shift in the river current',
      stem: 'Which conclusion is supported by the passage.',
    });

    expectBlockingCode(validateExamSet([firstContent, secondContent]), 'DUPLICATE_CONTENT');
  });

  it('blocks a near duplicate inside a single exam', () => {
    const exam = validExam();
    const source = exam.questions.find((question) => question.section === 'reading-writing')!;
    const target = exam.questions.find(
      (question) => question.section === 'reading-writing' && question.id !== source.id,
    )!;
    const questions = exam.questions.map((question) =>
      question.id === target.id
        ? { ...question, passage: `${source.passage} appended`, stem: source.stem }
        : question,
    );

    expectBlockingCode(validateExam({ ...exam, questions }), 'SIMILARITY_THRESHOLD');
  });

  it('blocks a reused Reading and Writing passage even when the stems differ', () => {
    const exam = validExam();
    const rwQuestions = exam.questions.filter((question) => question.section === 'reading-writing');
    const first = rwQuestions[0]!;
    const second = rwQuestions[1]!;
    const sharedPassage = 'Across several seasons coastal marshes recovered slowly after restoration while researchers tracked sediment plants insects and bird populations to compare each year under changing tides.';
    const questions = exam.questions.map((question) => {
      if (question.id === first.id) {
        return { ...question, passage: sharedPassage, stem: 'What pattern emerged in the field measurements for location A during the final year?' };
      }
      if (question.id === second.id) {
        return { ...question, passage: sharedPassage, stem: 'Which factor best explains the monitoring team’s revised conclusion?' };
      }
      return question;
    });

    expectBlockingCode(validateExam({ ...exam, questions }), 'RW_PASSAGE_REUSE');
  });

  it('blocks a number-swapped Math template', () => {
    const exam = validExam();
    const mathQuestions = exam.questions.filter((question) => question.section === 'math');
    const first = mathQuestions[0]!;
    const second = mathQuestions[1]!;
    const questions = exam.questions.map((question) => {
      if (question.id === first.id) return { ...question, stem: 'Solve 2x + 3 = 11 for x.' };
      if (question.id === second.id) return { ...question, stem: 'Solve 4x + 5 = 21 for x.' };
      return question;
    });

    expectBlockingCode(validateExam({ ...exam, questions }), 'MATH_TEMPLATE_REUSE');
  });

  it('blocks a number-swapped Math template across exams despite sentence punctuation', () => {
    const first = replaceFirstQuestion(validExam(11), (question) => question.section === 'math', {
      stem: 'Solve 2t + 3 = 11 for t.',
    });
    const second = replaceFirstQuestion(validExam(12), (question) => question.section === 'math', {
      stem: 'Solve 4t + 5 = 21 for t',
    });

    expectBlockingCode(validateExamSet([first, second]), 'MATH_TEMPLATE_REUSE');
  });

  it('blocks a reused Math template with typographic apostrophe and terminal punctuation differences', () => {
    const first = replaceFirstQuestion(validExam(11), (question) => question.section === 'math', {
      stem: "Find the line's slope through (2, 3) and (5, 7).",
    });
    const second = replaceFirstQuestion(validExam(12), (question) => question.section === 'math', {
      stem: 'Find the line’s slope through (4, 6) and (8, 9).',
    });

    expectBlockingCode(validateExamSet([first, second]), 'MATH_TEMPLATE_REUSE');
  });

  it('canonicalizes typographic double quotes in Math templates', () => {
    const first = replaceFirstQuestion(validExam(11), (question) => question.section === 'math', {
      stem: 'Evaluate “2t + 3” when t = 11.',
    });
    const second = replaceFirstQuestion(validExam(12), (question) => question.section === 'math', {
      stem: 'Evaluate "4t + 5" when t = 21',
    });

    expectBlockingCode(validateExamSet([first, second]), 'MATH_TEMPLATE_REUSE');
  });

  it('preserves repeating-decimal ellipses in Math templates', () => {
    const first = replaceFirstQuestion(validExam(11), (question) => question.section === 'math', {
      stem: 'Write as a fraction: 0.333…',
    });
    const second = replaceFirstQuestion(validExam(12), (question) => question.section === 'math', {
      stem: 'Write as a fraction: 0.777.',
    });

    expect(validateExamSet([first, second]).blocking.some((entry) => entry.code === 'MATH_TEMPLATE_REUSE'))
      .toBe(false);
  });

  it('blocks spaced Unicode repeating-decimal ellipses in reused Math templates', () => {
    const first = replaceFirstQuestion(validExam(11), (question) => question.section === 'math', {
      stem: 'Express 0.333… as a fraction.',
    });
    const second = replaceFirstQuestion(validExam(12), (question) => question.section === 'math', {
      stem: 'Express 0.777 … as a fraction.',
    });

    expectBlockingCode(validateExamSet([first, second]), 'MATH_TEMPLATE_REUSE');
  });

  it('preserves three-dot repeating-decimal notation in Math templates', () => {
    const first = replaceFirstQuestion(validExam(11), (question) => question.section === 'math', {
      stem: 'Write as a fraction: 0.333...',
    });
    const second = replaceFirstQuestion(validExam(12), (question) => question.section === 'math', {
      stem: 'Write as a fraction: 0.777.',
    });

    expect(validateExamSet([first, second]).blocking.some((entry) => entry.code === 'MATH_TEMPLATE_REUSE'))
      .toBe(false);
  });

  it('blocks spaced three-dot repeating-decimal notation in reused Math templates', () => {
    const first = replaceFirstQuestion(validExam(11), (question) => question.section === 'math', {
      stem: 'Express 0.333... as a fraction.',
    });
    const second = replaceFirstQuestion(validExam(12), (question) => question.section === 'math', {
      stem: 'Express 0.777 ... as a fraction.',
    });

    expectBlockingCode(validateExamSet([first, second]), 'MATH_TEMPLATE_REUSE');
  });

  it('canonicalizes optional whitespace before terminal question marks in Math templates', () => {
    const first = replaceFirstQuestion(validExam(11), (question) => question.section === 'math', {
      stem: 'If 2t + 3 = 11, what is t?',
    });
    const second = replaceFirstQuestion(validExam(12), (question) => question.section === 'math', {
      stem: 'If 4t + 5 = 21, what is t ?',
    });

    expectBlockingCode(validateExamSet([first, second]), 'MATH_TEMPLATE_REUSE');
  });

  it('canonicalizes optional whitespace before terminal periods in Math templates', () => {
    const first = replaceFirstQuestion(validExam(11), (question) => question.section === 'math', {
      stem: 'Solve 2t + 3 = 11 for t.',
    });
    const second = replaceFirstQuestion(validExam(12), (question) => question.section === 'math', {
      stem: 'Solve 4t + 5 = 21 for t .',
    });

    expectBlockingCode(validateExamSet([first, second]), 'MATH_TEMPLATE_REUSE');
  });

  it('preserves prime marks in Math templates', () => {
    const first = replaceFirstQuestion(validExam(11), (question) => question.section === 'math', {
      stem: 'Find f′(2t) when t = 11.',
    });
    const second = replaceFirstQuestion(validExam(12), (question) => question.section === 'math', {
      stem: 'Find f(4t) when t = 21.',
    });

    expect(validateExamSet([first, second]).blocking.some((entry) => entry.code === 'MATH_TEMPLATE_REUSE'))
      .toBe(false);
  });

  it('requires every Reading and Writing module to cover all four domains', () => {
    const exam = validExam();
    let movedFromModule1 = 0;
    let movedFromModule2 = 0;
    const questions = exam.questions.map((question) => {
      if (question.section !== 'reading-writing') return question;
      if (
        question.module === 1 &&
        question.domain === 'standard-english-conventions' &&
        movedFromModule1 < 6
      ) {
        movedFromModule1 += 1;
        return { ...question, domain: 'craft-and-structure' as const };
      }
      if (
        question.module === 2 &&
        question.domain === 'craft-and-structure' &&
        movedFromModule2 < 6
      ) {
        movedFromModule2 += 1;
        return { ...question, domain: 'standard-english-conventions' as const };
      }
      return question;
    });

    expect(movedFromModule1).toBe(6);
    expect(movedFromModule2).toBe(6);
    expectBlockingCode(validateExam({ ...exam, questions }), 'RW_MODULE_DOMAIN_COVERAGE');
  });

  it('blocks questions whose examId differs from their owning exam', () => {
    const exam = validExam(11);
    const invalid = replaceFirstQuestion(exam, () => true, { examId: 12 });

    expectBlockingCode(validateExam(invalid), 'QUESTION_EXAM_ID_MISMATCH');
  });

  it('blocks duplicate exam IDs in an exam set even when the question IDs differ', () => {
    const first = validExam(11);
    const second = validExam(12);
    const secondWithReusedExamId = {
      ...second,
      id: 11 as const,
      questions: second.questions.map((question) => ({ ...question, examId: 11 as const })),
    };

    expectBlockingCode(validateExamSet([first, secondWithReusedExamId]), 'DUPLICATE_EXAM_ID');
  });

  it('rejects a sparse accepted-answer array', () => {
    const question = { ...validSprQuestion(), acceptedAnswers: Array(1) };

    expect(validateQuestion(question).some((entry) => entry.code === 'INVALID_SPR_SYNTAX'))
      .toBe(true);
  });

  it('rejects a sparse difficulty-evidence array', () => {
    const question = { ...validQuestion(), difficultyEvidence: Array(1) };

    expect(validateQuestion(question).some((entry) => entry.code === 'INVALID_DIFFICULTY_EVIDENCE'))
      .toBe(true);
  });

  it('rejects normalized duplicate displayed choice text', () => {
    const base = validQuestion();
    const question = {
      ...base,
      choices: { ...base.choices, A: '  17  ', B: '17' },
    };

    expect(validateQuestion(question).some((entry) => entry.code === 'DUPLICATE_CHOICE_TEXT'))
      .toBe(true);
  });

  it('blocks near-duplicate passages inside one exam even when stems differ', () => {
    const exam = validExam();
    const rwQuestions = exam.questions.filter((question) => question.section === 'reading-writing');
    const first = rwQuestions[0]!;
    const second = rwQuestions[1]!;
    const firstPassage = 'Across several seasons coastal marshes recovered slowly after restoration while researchers tracked sediment plants insects and bird populations to compare each year under changing tides.';
    const editedPassage = 'Across several seasons coastal marshes recovered slowly after restoration while researchers tracked sediment plants insects and bird populations to compare each year under changing waves.';
    const questions = exam.questions.map((question) => {
      if (question.id === first.id) {
        return { ...question, passage: firstPassage, stem: 'What pattern emerged in the field measurements for location A during the final year?' };
      }
      if (question.id === second.id) {
        return { ...question, passage: editedPassage, stem: 'Which factor best explains the monitoring team’s revised conclusion?' };
      }
      return question;
    });

    expect(first.stem).not.toBe(second.stem);
    expect(tokenTrigramJaccard(firstPassage, editedPassage)).toBeGreaterThanOrEqual(0.78);
    expectBlockingCode(validateExam({ ...exam, questions }), 'RW_PASSAGE_SIMILARITY');
  });

  it('blocks near-duplicate passages across an exam set', () => {
    const first = validExam(11);
    const second = validExam(12);
    const firstContent = replaceFirstQuestion(first, (question) => question.section === 'reading-writing', {
      passage: 'Across several seasons coastal marshes recovered slowly after restoration while researchers tracked sediment plants insects and bird populations to compare each year under changing tides.',
      stem: 'What pattern emerged in the field measurements for location A during the final year?',
    });
    const secondContent = replaceFirstQuestion(second, (question) => question.section === 'reading-writing', {
      passage: 'Across several seasons coastal marshes recovered slowly after restoration while researchers tracked sediment plants insects and bird populations to compare each year under changing waves.',
      stem: 'Which factor best explains the monitoring team’s revised conclusion?',
    });

    expectBlockingCode(validateExamSet([firstContent, secondContent]), 'RW_PASSAGE_SIMILARITY');
  });

  it('blocks a number-swapped Math template with variable t', () => {
    const exam = validExam();
    const mathQuestions = exam.questions.filter((question) => question.section === 'math');
    const first = mathQuestions[0]!;
    const second = mathQuestions[1]!;
    const questions = exam.questions.map((question) => {
      if (question.id === first.id) return { ...question, stem: 'Solve 2t + 3 = 11 for t.' };
      if (question.id === second.id) return { ...question, stem: 'Solve 4t + 5 = 21 for t.' };
      return question;
    });

    expectBlockingCode(validateExam({ ...exam, questions }), 'MATH_TEMPLATE_REUSE');
  });

  it('blocks duplicate punctuation-only displayed choices', () => {
    const base = validQuestion();
    const question = { ...base, choices: { ...base.choices, A: ',', B: ',' } };

    expect(validateQuestion(question).some((entry) => entry.code === 'DUPLICATE_CHOICE_TEXT'))
      .toBe(true);
  });

  it('keeps a leading negative sign when comparing displayed choices', () => {
    const base = validQuestion();
    const question = { ...base, choices: { ...base.choices, A: '-3', B: '3' } };

    expect(validateQuestion(question).some((entry) => entry.code === 'DUPLICATE_CHOICE_TEXT'))
      .toBe(false);
  });

  it('keeps punctuation distinctions between displayed choices', () => {
    const base = validQuestion();
    const question = { ...base, choices: { ...base.choices, A: 'however,', B: 'however;' } };

    expect(validateQuestion(question).some((entry) => entry.code === 'DUPLICATE_CHOICE_TEXT'))
      .toBe(false);
  });

  it('does not equate math templates with different operators or relations', () => {
    const exam = validExam();
    const mathQuestions = exam.questions.filter((question) => question.section === 'math');
    const first = mathQuestions[0]!;
    const second = mathQuestions[1]!;
    const questions = exam.questions.map((question) => {
      if (question.id === first.id) return { ...question, stem: 'Solve 2x + 3 = 11 for x.' };
      if (question.id === second.id) return { ...question, stem: 'Solve 4x / 5 < 21 for x.' };
      return question;
    });

    expect(validateExam({ ...exam, questions }).blocking.some((entry) => entry.code === 'MATH_TEMPLATE_REUSE'))
      .toBe(false);
  });

  it('preserves power structure in Math templates', () => {
    const exam = validExam();
    const mathQuestions = exam.questions.filter((question) => question.section === 'math');
    const first = mathQuestions[0]!;
    const second = mathQuestions[1]!;
    const questions = exam.questions.map((question) => {
      if (question.id === first.id) return { ...question, stem: 'Solve 2x ^ 2 = 11 for x.' };
      if (question.id === second.id) return { ...question, stem: 'Solve 4x 5 = 21 for x.' };
      return question;
    });

    expect(validateExam({ ...exam, questions }).blocking.some((entry) => entry.code === 'MATH_TEMPLATE_REUSE'))
      .toBe(false);
  });

  it('preserves unary signs in Math templates', () => {
    const exam = validExam();
    const mathQuestions = exam.questions.filter((question) => question.section === 'math');
    const first = mathQuestions[0]!;
    const second = mathQuestions[1]!;
    const questions = exam.questions.map((question) => {
      if (question.id === first.id) return { ...question, stem: 'Solve -2t + 3 = 11 for t.' };
      if (question.id === second.id) return { ...question, stem: 'Solve 4t + 5 = 21 for t.' };
      return question;
    });

    expect(validateExam({ ...exam, questions }).blocking.some((entry) => entry.code === 'MATH_TEMPLATE_REUSE'))
      .toBe(false);
  });

  it('preserves grouping parentheses in Math templates', () => {
    const exam = validExam();
    const mathQuestions = exam.questions.filter((question) => question.section === 'math');
    const first = mathQuestions[0]!;
    const second = mathQuestions[1]!;
    const questions = exam.questions.map((question) => {
      if (question.id === first.id) return { ...question, stem: 'Solve (2t + 3) * 5 = 11 for t.' };
      if (question.id === second.id) return { ...question, stem: 'Solve 4t + 5 * 7 = 21 for t.' };
      return question;
    });

    expect(validateExam({ ...exam, questions }).blocking.some((entry) => entry.code === 'MATH_TEMPLATE_REUSE'))
      .toBe(false);
  });

  it('preserves factorial punctuation in Math templates', () => {
    const exam = validExam();
    const mathQuestions = exam.questions.filter((question) => question.section === 'math');
    const first = mathQuestions[0]!;
    const second = mathQuestions[1]!;
    const questions = exam.questions.map((question) => {
      if (question.id === first.id) return { ...question, stem: 'Evaluate 2t + 3! when t = 11.' };
      if (question.id === second.id) return { ...question, stem: 'Evaluate 4t + 5 when t = 21.' };
      return question;
    });

    expect(validateExam({ ...exam, questions }).blocking.some((entry) => entry.code === 'MATH_TEMPLATE_REUSE'))
      .toBe(false);
  });

  it('retains bracket, brace, absolute-value, and function-argument notation', () => {
    const distinctTemplates: readonly (readonly [string, string])[] = [
      ['Solve [2t + 3] * 5 = 11 for t.', 'Solve 4t + [5 * 7] = 21 for t.'],
      ['Solve {2t + 3} * 5 = 11 for t.', 'Solve 4t + {5 * 7} = 21 for t.'],
      ['Evaluate |2t + 3| + 5 = 11 for t.', 'Evaluate 4t + 5 + 7 = 21 for t.'],
      ['Evaluate f(2t, 3) when t = 11.', 'Evaluate f(4t 5) when t = 21.'],
    ];

    for (const [firstStem, secondStem] of distinctTemplates) {
      const exam = validExam();
      const mathQuestions = exam.questions.filter((question) => question.section === 'math');
      const first = mathQuestions[0]!;
      const second = mathQuestions[1]!;
      const questions = exam.questions.map((question) => {
        if (question.id === first.id) return { ...question, stem: firstStem };
        if (question.id === second.id) return { ...question, stem: secondStem };
        return question;
      });

      expect(validateExam({ ...exam, questions }).blocking.some((entry) => entry.code === 'MATH_TEMPLATE_REUSE'))
        .toBe(false);
    }
  });
});
