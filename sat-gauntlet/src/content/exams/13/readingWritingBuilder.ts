import { buildMcQuestion } from '../../builders';
import type { ChoiceLetter, ModuleId, ReadingWritingMultipleChoiceQuestion } from '../../../domain/types';

interface WrongOption {
  readonly text: string;
  readonly trap: string;
  readonly explanation: string;
}

export type ReadingWritingItemDraft = Omit<
  ReadingWritingMultipleChoiceQuestion,
  'id' | 'examId' | 'section' | 'module' | 'format' | 'choices' | 'correctAnswer' | 'distractorRationales' | 'source'
> & {
  readonly key: ChoiceLetter;
  readonly answer: string;
  readonly wrongOptions: readonly [WrongOption, WrongOption, WrongOption];
};

const SOURCE: ReadingWritingMultipleChoiceQuestion['source'] = Object.freeze({
  kind: 'original',
  label: 'Original hypothetical passage written for this exam; people, records, and events are invented.',
});

function buildItem(
  module: ModuleId,
  index: number,
  draft: ReadingWritingItemDraft,
): ReadingWritingMultipleChoiceQuestion {
  const choices = {} as Record<ChoiceLetter, string>;
  const distractorRationales: Partial<Record<ChoiceLetter, string>> = {};
  let wrongIndex = 0;

  for (const letter of ['A', 'B', 'C', 'D'] as const) {
    if (letter === draft.key) choices[letter] = draft.answer;
    else {
      const wrong = draft.wrongOptions[wrongIndex++]!;
      choices[letter] = wrong.text;
      distractorRationales[letter] = `Trap: ${wrong.trap} — ${wrong.explanation}`;
    }
  }

  const { key, answer: _answer, wrongOptions: _wrongOptions, ...content } = draft;
  const question = buildMcQuestion({
    ...content,
    id: `sat13-rw-m${module}-${String(index).padStart(2, '0')}`,
    examId: 13,
    section: 'reading-writing',
    module,
    source: SOURCE,
    choices,
    correctAnswer: key,
    distractorRationales,
  });
  if (question.section !== 'reading-writing') throw new Error('Exam 13 RW builder returned a non-RW question.');
  return question;
}

export function buildReadingWritingModule(
  module: ModuleId,
  drafts: readonly ReadingWritingItemDraft[],
): readonly ReadingWritingMultipleChoiceQuestion[] {
  return Object.freeze(drafts.map((draft, index) => buildItem(module, index + 1, draft)));
}
