export type ExamId = 11 | 12 | 13 | 14 | 15;

export type SectionId = 'reading-writing' | 'math';

export type ModuleId = 1 | 2;

export type ReadingWritingDomainId =
  | 'craft-and-structure'
  | 'information-and-ideas'
  | 'expression-of-ideas'
  | 'standard-english-conventions';

export type MathDomainId =
  | 'algebra'
  | 'advanced-math'
  | 'problem-solving-and-data-analysis'
  | 'geometry-and-trigonometry';

export type DomainId = ReadingWritingDomainId | MathDomainId;

export type Difficulty = 'hard' | 'very-hard';

export type ChoiceLetter = 'A' | 'B' | 'C' | 'D';

export type ReadingWritingSubject =
  | 'science'
  | 'history-social-studies'
  | 'humanities'
  | 'literature';

export interface OriginalSourceMetadata {
  readonly kind: 'original';
  readonly label: string;
  readonly url?: string;
}

export interface PublicDomainSourceMetadata {
  readonly kind: 'public-domain';
  readonly label: string;
  readonly title: string;
  readonly author: string;
  readonly publicationYear: number;
  readonly url: string;
}

export type QuestionSource = OriginalSourceMetadata | PublicDomainSourceMetadata;

type DomainForSection<Section extends SectionId> = Section extends 'reading-writing'
  ? ReadingWritingDomainId
  : MathDomainId;

export interface QuestionBase<Section extends SectionId> {
  readonly id: string;
  readonly examId: ExamId;
  readonly section: Section;
  readonly module: ModuleId;
  readonly domain: DomainForSection<Section>;
  readonly skill: string;
  readonly stem: string;
  readonly difficulty: Difficulty;
  readonly difficultyEvidence: readonly string[];
  readonly strategy: string;
  readonly solution: string;
  readonly source: QuestionSource;
}

export interface ReadingWritingQuestionBase extends QuestionBase<'reading-writing'> {
  readonly subject: ReadingWritingSubject;
  readonly passage: string;
}

export interface MathQuestionBase extends QuestionBase<'math'> {
  readonly validatorId: string;
  readonly validatorArgs: Readonly<Record<string, unknown>>;
  readonly isContextual: boolean;
}

export interface MultipleChoiceFields {
  readonly format: 'mc';
  readonly choices: Readonly<Record<ChoiceLetter, string>>;
  readonly correctAnswer: ChoiceLetter;
  /** Runtime validation requires a rationale for each choice other than correctAnswer. */
  readonly distractorRationales: Readonly<Partial<Record<ChoiceLetter, string>>>;
}

export type ReadingWritingMultipleChoiceQuestion = ReadingWritingQuestionBase & MultipleChoiceFields;

export type MathMultipleChoiceQuestion = MathQuestionBase & MultipleChoiceFields;

export type MultipleChoiceQuestion =
  | ReadingWritingMultipleChoiceQuestion
  | MathMultipleChoiceQuestion;

export type MathSprQuestion = MathQuestionBase & {
  readonly format: 'spr';
  readonly acceptedAnswers: readonly string[];
};

export type SprQuestion = MathSprQuestion;

export type Question = MultipleChoiceQuestion | SprQuestion;

export interface Exam {
  readonly id: ExamId;
  readonly title: string;
  readonly questions: readonly Question[];
}

export interface ExamSummary {
  readonly id: ExamId;
  readonly title: string;
  readonly label: string;
  readonly questionCount: number;
}

export type AttemptAnswers = Readonly<Record<string, string | undefined>>;

export interface AccuracySummary {
  readonly correct: number;
  readonly total: number;
  readonly percentage: number;
}

export interface AttemptResult {
  readonly answers: AttemptAnswers;
  readonly raw: {
    readonly readingWriting: number;
    readonly math: number;
    readonly total: number;
  };
  readonly omitted: number;
  readonly domainAccuracy: Readonly<Partial<Record<DomainId, AccuracySummary>>>;
  readonly skillAccuracy: Readonly<Record<string, AccuracySummary>>;
  readonly pacing: {
    readonly secondsByQuestion: Readonly<Record<string, number>>;
    readonly totalSeconds: number;
    readonly averageSeconds: number;
  };
}

export interface ExamRepository {
  list(): readonly ExamSummary[];
  get(id: ExamId): Exam | undefined;
}
