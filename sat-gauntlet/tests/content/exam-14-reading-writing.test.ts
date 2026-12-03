import { describe, expect, it } from 'vitest';
import { EXAM_11_RW_MODULE_1 } from '../../src/content/exams/11/readingWritingModule1';
import { EXAM_11_RW_MODULE_2 } from '../../src/content/exams/11/readingWritingModule2';
import { EXAM_12_RW_MODULE_1 } from '../../src/content/exams/12/readingWritingModule1';
import { EXAM_12_RW_MODULE_2 } from '../../src/content/exams/12/readingWritingModule2';
import { EXAM_13_RW_MODULE_1 } from '../../src/content/exams/13/readingWritingModule1';
import { EXAM_13_RW_MODULE_2 } from '../../src/content/exams/13/readingWritingModule2';
import { EXAM_14_RW_MODULE_1 as m1 } from '../../src/content/exams/14/readingWritingModule1';
import { EXAM_14_RW_MODULE_2 as m2 } from '../../src/content/exams/14/readingWritingModule2';
import { findNearDuplicates } from '../../src/domain/similarity';
import {
  assertReadingWritingSection,
  domainCounts,
  isVeryHard,
  subjectCounts,
  validateSources,
} from './assertions';

const all = [...m1, ...m2];
const priorRw = [
  ...EXAM_11_RW_MODULE_1,
  ...EXAM_11_RW_MODULE_2,
  ...EXAM_12_RW_MODULE_1,
  ...EXAM_12_RW_MODULE_2,
  ...EXAM_13_RW_MODULE_1,
  ...EXAM_13_RW_MODULE_2,
];

describe('Exam 14 Reading and Writing content contract', () => {
  it('meets section quotas, rigor, source, and cross-exam uniqueness gates', () => {
    assertReadingWritingSection(14, m1, m2);
    expect(domainCounts(all)).toEqual({
      'craft-and-structure': 15,
      'information-and-ideas': 14,
      'expression-of-ideas': 11,
      'standard-english-conventions': 14,
    });
    expect(subjectCounts(all)).toEqual({
      science: 14,
      'history-social-studies': 14,
      humanities: 13,
      literature: 13,
    });
    expect(all.filter(isVeryHard).length).toBeGreaterThanOrEqual(22);
    validateSources(all);
    expect(findNearDuplicates([...priorRw, ...all], 0.78)).toEqual([]);
  });

  it('keeps both extreme answer-length ranks within a balanced aggregate range', () => {
    const keyedRanks: number[] = [];
    let uniquelyShortestEligible = 0;
    let uniquelyLongestEligible = 0;
    let uniquelyShortestKeys = 0;
    let uniquelyLongestKeys = 0;
    const wordCount = (value: string) => value.trim().split(/\s+/u).length;

    for (const question of all.filter((item) => item.domain !== 'standard-english-conventions')) {
      const lengths = Object.entries(question.choices).map(([letter, text]) => ({
        letter,
        words: wordCount(text),
      }));
      const keyedLength = lengths.find((choice) => choice.letter === question.correctAnswer)!.words;
      const shorterCount = lengths.filter((choice) => choice.words < keyedLength).length;
      const tiedCount = lengths.filter((choice) => choice.words === keyedLength).length;
      keyedRanks.push(shorterCount + (tiedCount + 1) / 2);
      const shortestLength = Math.min(...lengths.map((entry) => entry.words));
      const longestLength = Math.max(...lengths.map((entry) => entry.words));
      if (lengths.filter((choice) => choice.words === shortestLength).length === 1) {
        uniquelyShortestEligible += 1;
        if (keyedLength === shortestLength) uniquelyShortestKeys += 1;
      }
      if (lengths.filter((choice) => choice.words === longestLength).length === 1) {
        uniquelyLongestEligible += 1;
        if (keyedLength === longestLength) uniquelyLongestKeys += 1;
      }
    }

    expect(keyedRanks).toHaveLength(40);
    const averageKeyRank = keyedRanks.reduce((sum, rank) => sum + rank, 0) / keyedRanks.length;
    expect(averageKeyRank).toBeGreaterThanOrEqual(2.1);
    expect(averageKeyRank).toBeLessThanOrEqual(2.9);
    expect(uniquelyShortestEligible).toBeGreaterThan(0);
    expect(uniquelyLongestEligible).toBeGreaterThan(0);
    const uniquelyShortestKeyRate = uniquelyShortestKeys / uniquelyShortestEligible;
    const uniquelyLongestKeyRate = uniquelyLongestKeys / uniquelyLongestEligible;
    expect(uniquelyShortestKeyRate).toBeGreaterThanOrEqual(0.1);
    expect(uniquelyShortestKeyRate).toBeLessThanOrEqual(0.4);
    expect(uniquelyLongestKeyRate).toBeGreaterThanOrEqual(0.1);
    expect(uniquelyLongestKeyRate).toBeLessThanOrEqual(0.4);
  });

  it('preserves the repaired measurement, comparison, and clause contracts', () => {
    const pollen = m1.find((item) => item.id === 'sat14-rw-m1-20')!;
    expect(pollen.passage).toMatch(/higher proportion of viable grains/i);
    expect(pollen.passage).toMatch(/sample size is not stated/i);
    expect(pollen.choices[pollen.correctAnswer]).toMatch(/higher viable proportion/i);
    expect(pollen.solution).toMatch(/does not establish a larger absolute number/i);

    const enzyme = m1.find((item) => item.id === 'sat14-rw-m1-13')!;
    expect(enzyme.passage).toMatch(/At the middle temperature, mixture P produced more product than mixture Q/u);

    const bird = m2.find((item) => item.id === 'sat14-rw-m2-19')!;
    expect(bird.passage).toContain('April 4');
    expect(bird.passage).toContain('April 22');
    expect(bird.passage).toContain('April 12');
    expect(bird.passage).toContain('April 30');
    expect(bird.choices[bird.correctAnswer]).toMatch(/median nesting began eight days earlier/u);
    expect(bird.choices[bird.correctAnswer]).toMatch(/two seasons do not identify why/u);

    const agreement = m2.find((item) => item.id === 'sat14-rw-m2-23')!;
    expect(agreement.choices[agreement.correctAnswer]).toBe('are');
    expect(agreement.stem).toMatch(/nor the surveyors’ later field notes/u);

    const appositive = m2.find((item) => item.id === 'sat14-rw-m2-27')!;
    expect(appositive.choices.C).toBe('a surveyor,');
    expect(appositive.choices.A).toBe('a surveyor, who');
    expect(appositive.choices.D).toBe('a surveyor;');
    expect(appositive.stem).toContain('in its discussion');

    const dosing = m1.find((item) => item.id === 'sat14-rw-m1-09')!;
    expect(dosing.passage).toMatch(/36 of 42 scheduled doses/u);
    expect(dosing.passage).toMatch(/30 of 40 doses/u);
    expect(dosing.choices[dosing.correctAnswer]).toMatch(/larger share of its scheduled doses/u);

    const vey = m1.find((item) => item.id === 'sat14-rw-m1-15')!;
    expect(vey.choices[vey.correctAnswer]).toMatch(/during the presentation/u);
    expect(vey.choices[vey.correctAnswer]).not.toMatch(/then/u);

    const conventions = m1.find((item) => item.id === 'sat14-rw-m1-24')!;
    expect(conventions.stem).toMatch(/conventions of Standard English/u);
    expect(conventions.stem).not.toMatch(/accurately identifies the matched group/u);
    expect(conventions.choices[conventions.correctAnswer]).toBe('suggests');
    expect(conventions.skill).toBe('agreement-with-main-clause-subject');
    expect(conventions.stem).toMatch(/which the clerks who indexed the tax rolls/u);
    expect(conventions.stem).toMatch(/later openings appear/u);

    const closures = m2.find((item) => item.id === 'sat14-rw-m2-10')!;
    expect(closures.passage).toMatch(/120 closures in the year before[\s\S]*138 the year after/u);
    expect(closures.choices[closures.correctAnswer]).toMatch(/from 120 to 138/u);

    const access = m1.find((item) => item.id === 'sat14-rw-m1-14')!;
    expect(access.choices.D).toMatch(/ordinary traffic had ended by October 1884/u);
    expect(access.distractorRationales.D).toMatch(/does not say when ordinary access ended/u);

    const veyCredit = m1.find((item) => item.id === 'sat14-rw-m1-15')!;
    expect(veyCredit.choices.C).toMatch(/created the guide in full/u);
    expect(veyCredit.choices.C).not.toMatch(/refuses credit to every contributor/u);

    const salt = m1.find((item) => item.id === 'sat14-rw-m1-18')!;
    expect(salt.difficulty).toBe('very-hard');
    expect(salt.passage).toMatch(/The student wants to compare the written directions with the diners’ practices/u);
    expect(salt.stem).toMatch(/student’s goal/u);
    expect(salt.stem).not.toMatch(/no-salt|after serving|Amra|brother|preference|seasoning/iu);
    const saltChoices = Object.values(salt.choices);
    const saltChoiceWordCounts = saltChoices.map((choice) => choice.trim().split(/\s+/u).length);
    expect(Math.max(...saltChoiceWordCounts) - Math.min(...saltChoiceWordCounts)).toBeLessThanOrEqual(8);
    const saltKey = salt.choices[salt.correctAnswer];
      expect(saltChoices.some((choice) => /first version pairs after-serving individual-bowl salt with her brother/iu.test(choice)
        && /second pairs the no-salt base with Amra/iu.test(choice))).toBe(true);
      expect(saltChoices.some((choice) => /first version pairs the no-salt base with her brother/u.test(choice)
        && /second pairs after-serving individual-bowl salt with Amra/u.test(choice))).toBe(true);
      expect(saltChoices.filter((choice) => /first version pairs the no-salt base with Amra/u.test(choice)
        && /second pairs after-serving individual-bowl salt with her brother/u.test(choice))).toHaveLength(1);
    const matchesFirstAmraAndSecondBrother = (choice: string) =>
      /first version pairs the no-salt base with Amra/iu.test(choice)
      && /second pairs after-serving individual-bowl salt with her brother/iu.test(choice);
    const mappedChoices = saltChoices.filter(matchesFirstAmraAndSecondBrother);
    expect(mappedChoices).toHaveLength(1);
    expect(mappedChoices[0]).toBe(saltKey);

    const sculptor = m2.find((item) => item.id === 'sat14-rw-m2-18')!;
    expect(sculptor.difficulty).toBe('very-hard');
    expect(sculptor.passage).toMatch(/measurements on two successive mornings recorded the same height/u);
    expect(sculptor.passage).toMatch(/the face surface was still cool and damp/u);
    expect(sculptor.passage).toMatch(/carving damp clay can leave ragged edges/u);
    expect(sculptor.passage).not.toMatch(/wait until that .* dried/u);
    expect(sculptor.choices[sculptor.correctAnswer]).toMatch(/damp face surface risked ragged edges/u);
    expect(sculptor.solution).toMatch(/local condition supports an inference about the risk of carving it/u);

    const pastPerfect = m2.find((item) => item.id === 'sat14-rw-m2-25')!;
    expect(pastPerfect.distractorRationales.C).toMatch(/1974 photograph and 1986 condition sketch/u);
    expect(pastPerfect.distractorRationales.C).not.toMatch(/photographs/u);

    const relativeClause = m2.find((item) => item.id === 'sat14-rw-m2-22')!;
    expect(relativeClause.solution).toMatch(/“which” is the object of “lists/u);
    expect(relativeClause.solution).toMatch(/“forms” is the subject of “are marked/u);

  });

  it('keeps evidence, writer-goal, and conventions tasks aligned to their domain and evidence', () => {
    const get = (id: string) => all.find((item) => item.id === id)!;

    const piano = get('sat14-rw-m1-08');
    expect(piano.difficulty).toBe('very-hard');
    expect(piano.passage).toMatch(/receipt dated a week before the notice/u);
    expect(piano.choices[piano.correctAnswer]).toMatch(/before the sale notice/u);
    expect(piano.difficultyEvidence).toHaveLength(3);

    for (const id of ['sat14-rw-m1-18', 'sat14-rw-m2-18', 'sat14-rw-m2-19']) {
      const item = get(id);
      expect(item.domain).toBe('expression-of-ideas');
      expect(item.stem).toMatch(/student’s goal/u);
    }
    expect(get('sat14-rw-m1-18').skill).toBe('notes-synthesis');
    expect(get('sat14-rw-m2-18').skill).toBe('notes-synthesis');
    expect(get('sat14-rw-m2-19').skill).toBe('revise-for-precision');

    for (const id of ['sat14-rw-m2-11', 'sat14-rw-m2-12']) {
      const item = get(id);
      expect(item.domain).toBe('information-and-ideas');
      expect(item.stem).toMatch(/conclusion/u);
      expect(item.stem).not.toMatch(/response to|affect the report/u);
    }

    const secPronoun = get('sat14-rw-m2-26');
    expect(secPronoun.domain).toBe('standard-english-conventions');
    expect(secPronoun.skill).toBe('possessive-apostrophe-with-plural-nouns');
    expect(secPronoun.choices[secPronoun.correctAnswer]).toBe('poets’');
    expect(secPronoun.stem).not.toMatch(/pronoun|case/u);

    const separateGrammar = get('sat14-rw-m1-26');
    expect(separateGrammar.domain).toBe('standard-english-conventions');
    expect(separateGrammar.choices[separateGrammar.correctAnswer]).toBe('contain');
    expect(separateGrammar.choices.C).toBe('does contain');
    expect(separateGrammar.choices).not.toEqual(get('sat14-rw-m1-22').choices);

    const possessiveIts = get('sat14-rw-m1-22');
    expect(possessiveIts.skill).toBe('possessive-its-versus-contraction-its');
    expect(possessiveIts.subject).toBe('literature');
    expect(possessiveIts.difficulty).toBe('hard');
    expect(possessiveIts.choices[possessiveIts.correctAnswer]).toBe('Its / it’s');
    expect(possessiveIts.stem).toMatch(/closing direction[\s\S]*whether ___ meant/u);

    const insect = get('sat14-rw-m2-09');
    expect(insect.choices.A).not.toMatch(/although this study covers only one week/u);
    expect(insect.choices.A).toMatch(/caused the lower-meadow population/u);

    const sculpture = get('sat14-rw-m2-18');
      expect(sculpture.passage).toMatch(/two successive mornings recorded the same height/u);
      expect(sculpture.passage).toMatch(/the face surface was still cool and damp/u);
      expect(sculpture.passage).toMatch(/carving damp clay can leave ragged edges/u);
      expect(sculpture.passage).not.toMatch(/wait to carve the face until .* dried/u);
      expect(sculpture.choices[sculpture.correctAnswer]).toMatch(/damp face surface risked ragged edges/u);
    expect(sculpture.subject).toBe('humanities');

    expect(get('sat14-rw-m2-07').difficulty).toBe('hard');

    const timelineGrammar = get('sat14-rw-m2-25');
    expect(timelineGrammar.difficulty).toBe('hard');
    expect(timelineGrammar.subject).toBe('humanities');
    expect(timelineGrammar.choices[timelineGrammar.correctAnswer]).toBe('had altered');
    expect(`${timelineGrammar.passage} ${timelineGrammar.stem}`).not.toMatch(/had already dulled|years earlier|by the time/iu);
    expect(timelineGrammar.stem).not.toMatch(/before water marked/u);

    const explicitSelfRefutation = /\b(?:the passage|the text|the notes|the study)\s+(?:never|does not|doesn’t)\s+(?:say|state|report|describe|mention)\b|\bcontradicting the stated\b|\bthough no such response\b/iu;
    const distractors = all.flatMap((item) =>
      Object.entries(item.choices)
        .filter(([letter]) => letter !== item.correctAnswer)
        .map(([, choice]) => choice),
    );
    expect(distractors.filter((choice) => explicitSelfRefutation.test(choice))).toEqual([]);
  });
});
