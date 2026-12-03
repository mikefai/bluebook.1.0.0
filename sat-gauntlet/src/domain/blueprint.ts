import type {
  ExamId,
  ExamSummary,
  MathDomainId,
  ModuleId,
  ReadingWritingDomainId,
} from './types';

export const EXAM_IDS = Object.freeze([11, 12, 13, 14, 15] as const satisfies readonly ExamId[]);

export const EXAM_CATALOG = Object.freeze([
  Object.freeze(
    { id: 11, title: 'Exam 11', label: 'Advanced fixed-form practice.', questionCount: 98 } as const,
  ),
  Object.freeze(
    { id: 12, title: 'Exam 12', label: 'Advanced fixed-form practice.', questionCount: 98 } as const,
  ),
  Object.freeze(
    { id: 13, title: 'Exam 13', label: 'Advanced fixed-form practice.', questionCount: 98 } as const,
  ),
  Object.freeze(
    { id: 14, title: 'Exam 14', label: 'Advanced fixed-form practice.', questionCount: 98 } as const,
  ),
  Object.freeze(
    { id: 15, title: 'Exam 15', label: 'Advanced fixed-form practice.', questionCount: 98 } as const,
  ),
] as const satisfies readonly ExamSummary[]);

export const EXAM_BLUEPRINT = Object.freeze({
  readingWriting: Object.freeze({
    total: 54,
    modules: Object.freeze({ 1: 27, 2: 27 } as const satisfies Readonly<Record<ModuleId, number>>),
    domains: Object.freeze({
      'craft-and-structure': 15,
      'information-and-ideas': 14,
      'expression-of-ideas': 11,
      'standard-english-conventions': 14,
    } as const satisfies Readonly<Record<ReadingWritingDomainId, number>>),
  }),
  math: Object.freeze({
    total: 44,
    modules: Object.freeze({ 1: 22, 2: 22 } as const satisfies Readonly<Record<ModuleId, number>>),
    domains: Object.freeze({
      algebra: 15,
      'advanced-math': 15,
      'problem-solving-and-data-analysis': 7,
      'geometry-and-trigonometry': 7,
    } as const satisfies Readonly<Record<MathDomainId, number>>),
    formats: Object.freeze({ multipleChoice: 33, spr: 11 } as const),
    moduleFormats: Object.freeze({
      1: Object.freeze({ multipleChoice: 17, spr: 5 } as const),
      2: Object.freeze({ multipleChoice: 16, spr: 6 } as const),
    }),
    contextual: 14,
  }),
} as const satisfies {
  readonly readingWriting: {
    readonly total: number;
    readonly modules: Readonly<Record<ModuleId, number>>;
    readonly domains: Readonly<Record<ReadingWritingDomainId, number>>;
  };
  readonly math: {
    readonly total: number;
    readonly modules: Readonly<Record<ModuleId, number>>;
    readonly domains: Readonly<Record<MathDomainId, number>>;
    readonly formats: Readonly<{ multipleChoice: number; spr: number }>;
    readonly moduleFormats: Readonly<
      Record<ModuleId, Readonly<{ multipleChoice: number; spr: number }>>
    >;
    readonly contextual: number;
  };
});
