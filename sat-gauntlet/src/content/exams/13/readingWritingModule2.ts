import { buildMcQuestion } from '../../builders';
import type { ChoiceLetter, ReadingWritingMultipleChoiceQuestion } from '../../../domain/types';

interface WrongOption {
  readonly text: string;
  readonly trap: string;
  readonly explanation: string;
}

type ItemDraft = Omit<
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

function item(index: number, draft: ItemDraft): ReadingWritingMultipleChoiceQuestion {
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
    id: `sat13-rw-m2-${String(index).padStart(2, '0')}`,
    examId: 13,
    section: 'reading-writing',
    module: 2,
    source: SOURCE,
    choices,
    correctAnswer: key,
    distractorRationales,
  });
  if (question.section !== 'reading-writing') throw new Error('Exam 13 RW builder returned a non-RW question.');
  return question;
}

const MODULE_2_DRAFTS: readonly ItemDraft[] = [
  {
    domain: 'craft-and-structure', subject: 'science', skill: 'word-in-context', difficulty: 'hard', key: 'A',
    passage: 'In a fictional assay, biologist Osei calls a dye “sensitive” because a small change in acidity produces a visible shift in color. The dye is not fragile: samples can be warmed and cooled without losing the response. Osei uses the term to describe how readily the dye registers a chemical change, not how easily it is damaged.',
    stem: 'As used in the text, “sensitive” most nearly means',
    answer: 'responsive to a small change in conditions',
    wrongOptions: [
      { text: 'easily damaged by ordinary handling', trap: 'choosing the everyday meaning of “sensitive”', explanation: 'the passage explicitly says samples can be warmed and cooled without damage.' },
      { text: 'accurate under every possible condition', trap: 'equating responsiveness with universal reliability', explanation: 'the dye registers acidity changes, but the passage makes no claim about every condition.' },
      { text: 'unable to distinguish one chemical from another', trap: 'reversing the described response', explanation: 'a visible shift in response to acidity shows that the dye registers a change.' },
    ],
    solution: 'The dye visibly shifts after a small acidity change. The passage contrasts that responsiveness with fragility, so “sensitive” concerns its response rather than its durability.',
    strategy: 'Use the passage’s explicit contrast to select the sense tied to the dye’s behavior.',
    difficultyEvidence: ['The reader must distinguish a technical sense from the everyday association with fragility.', 'The passage limits the claim to response to acidity and does not imply universal accuracy.'],
  },
  {
    domain: 'craft-and-structure', subject: 'history-social-studies', skill: 'synthesize-two-texts', difficulty: 'very-hard', key: 'A',
    passage: 'A fictional council proclamation says the new grain scale was adopted after “a unanimous request from the market.” A shopkeeper’s letter from the same month welcomes the scale but says two stalls had objected to its location. The letter does not describe the request itself, and the proclamation gives no names or count. Together the records address approval and dissent at different stages.',
    stem: 'Which synthesis best accounts for both documents?',
    answer: 'The proclamation presents broad support for adopting the scale, while the letter records some opposition to where it would stand.',
    wrongOptions: [
      { text: 'The letter disproves the proclamation because any objection means the request could not have been unanimous.', trap: 'conflating objections to location with opposition to adoption', explanation: 'the letter concerns the scale’s location, whereas the proclamation describes a request for adopting it.' },
      { text: 'Both records show that every stallholder approved both the scale and its location.', trap: 'extending an uncounted request to unanimous agreement on location', explanation: 'the letter expressly reports two stalls objecting to the location.' },
      { text: 'The proclamation confirms that the shopkeeper’s letter was written after all location disputes ended.', trap: 'inventing a sequence the records do not provide', explanation: 'the records are from the same month and do not establish which came first.' },
    ],
    solution: 'The proclamation concerns adoption, while the letter welcomes the scale but reports objections to its placement. The records can both be accurate because approval of the policy does not imply agreement on location.',
    strategy: 'Compare the exact object of each claim before treating two statements as contradictory.',
    difficultyEvidence: ['The reader must separate support for adoption from disagreement about placement.', 'The records do not give a count or sequence that would support broader claims about consensus.', 'The strongest synthesis preserves the apparent tension without forcing a contradiction.'],
  },
  {
    domain: 'craft-and-structure', subject: 'humanities', skill: 'rhetorical-purpose', difficulty: 'very-hard', key: 'B',
    passage: 'In an invented lecture on restoration, conservator Daro argues that repaired fabric should remain visible when hiding it would make a new seam look original. He adds that visibility does not require every repair to dominate the room: a narrow border can distinguish old stitching from new work without turning the seam into the exhibit’s focus. The distinction lets him defend honesty without treating conspicuousness as a virtue.',
    stem: 'The sentence about a narrow border primarily serves to',
    answer: 'qualify Daro’s preference for visible repairs by separating visibility from visual dominance.',
    wrongOptions: [
      { text: 'replace Daro’s position with a recommendation to conceal all new stitching.', trap: 'mistaking a qualification for a reversal', explanation: 'the border keeps the repair distinguishable rather than hiding it.' },
      { text: 'argue that repaired fabric should become the exhibit’s main subject.', trap: 'ignoring the stated limit on prominence', explanation: 'Daro says the seam need not dominate the room.' },
      { text: 'claim that every narrow border will make old fabric appear new.', trap: 'reversing the stated purpose of the border', explanation: 'the border is meant to distinguish new work from original stitching.' },
    ],
    solution: 'Daro wants visitors to distinguish new work from original fabric but does not want every repair to dominate attention. The narrow border illustrates how both aims can be met.',
    strategy: 'Identify the principle in the first sentence and the limitation supplied by the example.',
    difficultyEvidence: ['The reader must distinguish transparency from conspicuousness, which the passage treats as separate goals.', 'The example qualifies the recommendation without abandoning it.', 'The answer must preserve both the visible seam and its secondary visual role.'],
  },
  {
    domain: 'craft-and-structure', subject: 'literature', skill: 'layered-inference', difficulty: 'very-hard', key: 'A',
    passage: 'In a fictional story, Eda borrows her neighbor’s ladder to reach a shelf that has been empty since her mother moved away. She returns the ladder with one rung freshly painted, though the rest remains dusty. When the neighbor asks whether she found the box she wanted, Eda says only that the shelf is easier to see now and leaves the box unmentioned.',
    stem: 'Which inference is best supported by the passage?',
    answer: 'Eda may have changed how she regards the empty shelf without finding or retrieving the box she originally sought.',
    wrongOptions: [
      { text: 'Eda found the box and removed it permanently from the house.', trap: 'treating an unanswered question as confirmation', explanation: 'Eda does not say that she found the box, and the passage gives no removal.' },
      { text: 'The neighbor painted every rung before lending the ladder.', trap: 'overgeneralizing one visible alteration', explanation: 'only one rung is freshly painted when Eda returns the ladder.' },
      { text: 'Eda has forgotten that her mother moved away.', trap: 'confusing silence about the box with forgetting the past', explanation: 'the empty shelf is explicitly tied to her mother’s departure.' },
    ],
    solution: 'The ladder reaches the shelf, but the passage never confirms that the box was found. Eda’s answer shifts from the object she sought to the shelf itself, suggesting a changed perspective rather than a solved search.',
    strategy: 'Separate the explicit result of the search from the change implied by Eda’s final response.',
    difficultyEvidence: ['The reader must resist treating the neighbor’s question as evidence of the answer.', 'Eda redirects attention from the box to the now-visible shelf.', 'The single painted rung signals a specific alteration without supporting a full-ladder claim.'],
  },
  {
    domain: 'craft-and-structure', subject: 'history-social-studies', skill: 'text-structure', difficulty: 'hard', key: 'D',
    passage: 'A fictional report first describes a bridge toll collected in coins, then reproduces a later rule allowing payment in grain during shortages. Only in its final section does the report explain that the bridge committee used the grain to repair the road leading to the crossing. The order delays the explanation of why an alternative payment mattered.',
    stem: 'How is the report primarily organized?',
    answer: 'It presents a change in payment practice before explaining the practical use that made the change consequential.',
    wrongOptions: [
      { text: 'It lists several unrelated toll rules in chronological order and never explains their effects.', trap: 'overlooking the final explanation', explanation: 'the last section connects grain payments to road repairs.' },
      { text: 'It begins with the committee’s road repair and then traces the origin of coin tolls.', trap: 'reversing the report’s order', explanation: 'the report starts with coin tolls and gives the repair explanation later.' },
      { text: 'It compares two bridges to determine which one collected more grain.', trap: 'inventing a second bridge and a quantity comparison', explanation: 'the passage describes one crossing and gives no comparative totals.' },
    ],
    solution: 'The report moves from the ordinary coin toll to the rule permitting grain, then explains how the grain was used. The delayed explanation makes the payment change meaningful.',
    strategy: 'Track the order of the sections and identify what the final section explains about the earlier details.',
    difficultyEvidence: ['The reader must distinguish the sequence of presentation from the sequence of events.', 'The final section supplies a purpose for an earlier payment rule rather than introducing another toll.'],
  },
  {
    domain: 'craft-and-structure', subject: 'science', skill: 'quantitative-claims', difficulty: 'very-hard', key: 'B',
    passage: 'A fictional survey recorded that 18 of 30 tagged moths returned to one garden and 20 of 40 returned to another. The report calls the first garden “more attractive” because it had the larger return rate. A reviewer notes that the gardens were observed on different nights, with different wind conditions, and that the tags did not track moths that left the study area.',
    stem: 'Which assessment of the reviewer’s concern is most accurate?',
    answer: 'The first garden had a higher observed return proportion, but the design does not establish that it attracted more moths overall.',
    wrongOptions: [
      { text: 'The second garden had a higher return rate because 20 moths exceeded 18.', trap: 'comparing counts instead of proportions', explanation: '18 of 30 is 60%, while 20 of 40 is 50%.' },
      { text: 'The first garden attracted exactly 10% more moths under identical conditions.', trap: 'turning a percentage-point difference into a causal comparison', explanation: 'the rates differ by 10 percentage points, but observation nights and wind were not matched.' },
      { text: 'The reviewer’s concern proves that neither garden received any returning moths.', trap: 'treating uncertainty as a denial of measured observations', explanation: 'the counts directly record returns even though they do not establish why the rates differ.' },
    ],
    solution: 'The observed rates are 60% and 50%, so the first garden’s tagged moths returned at a higher proportion. Different nights, wind conditions, and untracked departures limit causal claims about attraction.',
    strategy: 'Calculate the relevant proportions, then separate an observed rate from an explanation of that rate.',
    difficultyEvidence: ['The reader must calculate and compare 18/30 with 20/40 rather than compare raw counts.', 'A 10-percentage-point difference does not isolate garden attractiveness under unmatched conditions.', 'The omitted moths and differing nights limit what the observed return rates represent.'],
  },
  {
    domain: 'craft-and-structure', subject: 'humanities', skill: 'compare-author-claims', difficulty: 'hard', key: 'D',
    passage: 'In a fictional debate, planner Ivo argues that a neighborhood square should retain its open center so gatherings can form without a fixed stage. Planner Ren agrees that flexibility matters but wants a low platform along one edge, saying that a defined speaking area can help small groups hear a speaker without reserving the whole square for performances.',
    stem: 'Which statement best characterizes Ivo’s and Ren’s positions?',
    answer: 'Both value flexible use, but Ren believes a limited built feature can support one use without defining the entire square.',
    wrongOptions: [
      { text: 'Ivo favors a permanent stage, whereas Ren wants the center kept entirely empty.', trap: 'reversing who proposes the platform', explanation: 'Ren proposes the low platform; Ivo wants an open center without a fixed stage.' },
      { text: 'Both argue that the square should be reserved for formal performances.', trap: 'overgeneralizing from Ren’s speaking area', explanation: 'Ren says the platform should not reserve the whole square, and Ivo rejects a fixed stage.' },
      { text: 'Ren rejects flexible use because any platform fixes the square’s purpose.', trap: 'ignoring Ren’s limited scope for the feature', explanation: 'Ren explicitly proposes an edge platform that would not define the whole square.' },
    ],
    solution: 'Ivo protects flexibility by avoiding a fixed stage. Ren also values flexibility but argues that a small platform at the edge can support speaking without controlling the rest of the square.',
    strategy: 'Compare the scope of each design proposal and distinguish a local feature from a space-wide commitment.',
    difficultyEvidence: ['The reader must recognize agreement on flexibility alongside disagreement about a platform.', 'Ren’s proposal is limited to one edge and one use rather than the whole square.', 'The answer must not collapse a speaking area into a permanent performance venue.'],
  },
  {
    domain: 'information-and-ideas', subject: 'science', skill: 'interpret-results', difficulty: 'very-hard', key: 'D',
    passage: 'A fictional transit lab tested two floor markings in separate station corridors. In the first corridor, 31 of 50 arriving passengers stood behind a blue line; in the second, 37 of 60 stood behind a white line. Observers worked on different weekdays, and the corridors differed in width. The lab says both markings may help organize queues but cannot rank them from this trial.',
    stem: 'Which statement best supports the lab’s conclusion?',
    answer: 'The observed proportions are close, and weekday and corridor differences prevent attributing any small gap to line color.',
    wrongOptions: [
      { text: 'The white line was clearly better because 37 passengers stood behind it rather than 31.', trap: 'comparing raw counts from groups of different sizes', explanation: 'the samples were 50 and 60, so the counts alone do not compare rates.' },
      { text: 'The blue line was clearly better because its 62% rate exceeded the white line’s 61.7% rate.', trap: 'treating a small descriptive difference as a reliable causal ranking', explanation: 'the observed gap is about 0.3 percentage points, and the trial conditions were not matched.' },
      { text: 'Neither marking could affect queue behavior because the corridors were not identical.', trap: 'treating a confound as proof of no effect', explanation: 'the design limits comparison but does not show that markings have no effect.' },
    ],
    solution: 'The blue-line proportion is 31/50 = 62%; the white-line proportion is 37/60, about 61.7%. The tiny difference and unmatched weekdays and corridors do not support ranking line color.',
    strategy: 'Convert counts to rates, compare the size of the gap, and then assess whether conditions permit attribution.',
    difficultyEvidence: ['The reader must calculate two proportions from unequal sample sizes.', 'The tiny numerical gap must be interpreted in light of different weekdays and corridor widths.', 'The design limitation constrains ranking but does not establish no effect.'],
  },
  {
    domain: 'information-and-ideas', subject: 'history-social-studies', skill: 'scope-of-evidence', difficulty: 'very-hard', key: 'A',
    passage: 'In an invented archive, a 1922 meeting minute says that “several carriers” objected to a proposed night fee. The secretary’s margin note names two carriers, while a later newspaper says merchants had “nearly all” opposed the fee. No attendance list or vote tally survives, and the paper does not identify how it learned merchants’ views.',
    stem: 'Which conclusion is most defensible?',
    answer: 'At least two carriers objected at the meeting, but the records do not establish how many merchants opposed the fee overall.',
    wrongOptions: [
      { text: 'Nearly all carriers and merchants voted against the fee at the meeting.', trap: 'combining separate sources into a single unrecorded vote', explanation: 'the minute reports objections, the paper reports merchant opposition, and no vote tally survives.' },
      { text: 'Exactly two carriers opposed the fee and no one else did.', trap: 'treating named examples as a complete count', explanation: 'the margin note names two carriers, but “several” and the missing attendance list leave the total open.' },
      { text: 'The newspaper’s claim is false because it does not identify its sources.', trap: 'treating weak sourcing as proof of falsity', explanation: 'the missing source details limit confidence but do not disprove the claim.' },
    ],
    solution: 'The meeting minute and margin note establish that at least two carriers objected in the meeting. The newspaper makes a broader claim about merchants, but without a method, attendance list, or tally the total cannot be determined.',
    strategy: 'Separate what the meeting record directly identifies from what the later newspaper asserts about a wider group.',
    difficultyEvidence: ['The reader must distinguish objections from a formal vote.', 'The named carriers provide a minimum count, not an exhaustive count.', 'The newspaper’s broad claim is neither verified nor disproved by the missing attendance record.'],
  },
  {
    domain: 'information-and-ideas', subject: 'literature', skill: 'character-inference', difficulty: 'hard', key: 'A',
    passage: 'In a fictional story, Halen leaves a chair pulled away from the kitchen table after his sister moves to another city. His father pushes it back each evening; Halen pulls it out again before breakfast. When a guest asks whether anyone is expected, Halen says the chair makes room for the table to remain “a table for four,” then changes the subject.',
    stem: 'The repeated treatment of the chair most strongly suggests that Halen',
    answer: 'wants to preserve the possibility of his sister’s place at the table without claiming that she will return.',
    wrongOptions: [
      { text: 'expects his sister to arrive home for dinner each night.', trap: 'turning symbolic preparation into a definite schedule', explanation: 'Halen never says his sister is coming back or identifies an arrival time.' },
      { text: 'does not know how many chairs a kitchen table can hold.', trap: 'taking the phrase “table for four” literally', explanation: 'the conflict over the chair concerns who belongs at the table, not its physical capacity.' },
      { text: 'wants his father to stop using the kitchen table.', trap: 'assigning the chair a practical conflict not described', explanation: 'both father and Halen keep using the table; the chair’s place is the disputed detail.' },
    ],
    solution: 'Halen repeatedly restores the empty place and explains it as keeping the table a “table for four.” That preserves his sister’s place symbolically but does not establish that she will return.',
    strategy: 'Interpret the repeated action alongside Halen’s own explanation, without making it a literal prediction.',
    difficultyEvidence: ['The reader must combine a recurring action with Halen’s figurative explanation.', 'His words preserve a place without claiming a future visit.', 'The father’s contrary action prevents a simple consensus interpretation.'],
  },
  {
    domain: 'information-and-ideas', subject: 'humanities', skill: 'central-idea', difficulty: 'very-hard', key: 'C',
    passage: 'A fictional accessibility researcher recorded instructions in two formats: spoken announcements and printed cards. Travelers using both formats reached the same platform at similar rates, but those relying on announcements asked staff fewer questions when a train changed tracks. The researcher concludes that the formats can lead to the same destination while differing in how well they support changes along the way.',
    stem: 'Which statement best expresses the central idea?',
    answer: 'Two information formats may support the same basic task yet differ in how well they help users respond to changing conditions.',
    wrongOptions: [
      { text: 'Spoken announcements are always more accessible than printed information.', trap: 'generalizing one outcome to every user and task', explanation: 'the study compares these travelers and formats, and both led to the platform at similar rates.' },
      { text: 'Printed cards prevent travelers from reaching the correct platform when tracks change.', trap: 'reversing the reported success rate', explanation: 'travelers using both formats reached the same platform at similar rates.' },
      { text: 'Asking staff more questions shows that travelers using cards understood the announcements better.', trap: 'confusing a behavior measure with comprehension', explanation: 'the passage counts questions but does not report which group understood more or used both formats.' },
    ],
    solution: 'Both formats supported arrival at the platform, while announcements were associated with fewer questions after a track change. The text’s central point is that similar outcomes on one task can coexist with differences in support during change.',
    strategy: 'Hold the shared outcome and the differing follow-up behavior together when stating the main idea.',
    difficultyEvidence: ['The reader must distinguish arrival success from assistance needs after a changed track.', 'The result concerns the formats studied, not universal accessibility.', 'The conclusion focuses on different support across stages of a task.'],
  },
  {
    domain: 'information-and-ideas', subject: 'science', skill: 'quantitative-evidence', difficulty: 'very-hard', key: 'C',
    passage: 'A fictional lab compared sensor readings before and after a filter was added to a water sampler. In three paired trials, the filter lowered the recorded particle count by 8, 11, and 9 units; in a fourth trial, it lowered the count by 1. The lab notes that the fourth sample began near the instrument’s detection limit, where small absolute changes are difficult to distinguish from noise.',
    stem: 'Which interpretation best reflects the evidence?',
    answer: 'The filter lowered recorded counts in all four trials, but the smallest change is especially uncertain because that sample was near the detection limit.',
    wrongOptions: [
      { text: 'The filter removed exactly 29 particles from every sample.', trap: 'summing differences and applying the sum to each sample', explanation: '8 + 11 + 9 + 1 totals 29 units across trials, not in each sample.' },
      { text: 'The filter had no measurable effect in three trials because their changes were not identical.', trap: 'treating varying effect sizes as no effect', explanation: 'all four recorded changes are positive, though their sizes vary.' },
      { text: 'The 1-unit change proves the filter failed whenever particle counts were low.', trap: 'turning one uncertain trial into a general failure rule', explanation: 'the passage identifies uncertainty near the detection limit but does not generalize to all low-count samples.' },
    ],
    solution: 'Every paired difference is a decrease, but the 1-unit change is close to the instrument’s detection limit and may be harder to separate from noise. The data do not support applying a summed value to each sample or declaring the filter ineffective.',
    strategy: 'Track the sign of each paired change and interpret its size in relation to measurement sensitivity.',
    difficultyEvidence: ['The reader must distinguish the sum of four paired changes from an individual sample result.', 'The direction is consistent even though the magnitudes vary.', 'The detection limit changes how confidently the smallest difference can be interpreted.'],
  },
  {
    domain: 'information-and-ideas', subject: 'history-social-studies', skill: 'chronology-and-evidence', difficulty: 'very-hard', key: 'D',
    passage: 'A fictional historian dates the first use of a “shared berth” policy to a 1935 harbor circular. A dock schedule with the same phrase is stamped 1933, but an archivist notes that schedules were sometimes reprinted with old stamps after revisions. The circular is the earliest document whose date is independently confirmed; the schedule’s printing date and wording are visible, while its revision history is not.',
    stem: 'Which statement best characterizes the evidence about when the policy began?',
    answer: 'The phrase appears on a schedule stamped 1933, but the stamp does not securely date that version; the 1935 circular is the earliest independently confirmed record.',
    wrongOptions: [
      { text: 'The policy certainly began in 1933 because the earlier schedule uses its name.', trap: 'treating a potentially reused stamp as a verified date', explanation: 'the schedule may have been reprinted after revision, so its stamp does not secure the version’s date.' },
      { text: 'The policy certainly began in 1935 because no earlier document could have existed.', trap: 'turning the earliest confirmed record into proof of first use', explanation: 'an earliest surviving confirmed record does not establish that no earlier use occurred.' },
      { text: 'The schedule proves that the harbor circular copied its wording from a 1933 policy.', trap: 'inferring dependence from shared wording without secure chronology', explanation: 'the schedule’s version date is uncertain, and the records do not show that one copied the other.' },
    ],
    solution: 'The 1933 stamp is not a reliable date for the wording because schedules could be reprinted later. The 1935 circular is securely dated, making it the earliest confirmed record, not necessarily the policy’s first use.',
    strategy: 'Distinguish a visible stamp, a confirmed version date, and the stronger claim that a policy began then.',
    difficultyEvidence: ['The reader must account for the possibility that a stamped schedule was reprinted after revision.', 'The earliest independently confirmed record does not prove first use.', 'Shared wording alone does not show which document depended on the other.'],
  },
  {
    domain: 'information-and-ideas', subject: 'literature', skill: 'layered-inference', difficulty: 'hard', key: 'D',
    passage: 'In a fictional story, Ruma returns a library book with its last page folded inward. The librarian smooths the corner but does not ask why; Ruma checks the fold again before leaving. Weeks later, she borrows the same title and leaves the final page flat, though she still carries the old receipt in her coat pocket.',
    stem: 'Which inference about Ruma is best supported?',
    answer: 'Her way of handling the book has changed, though the receipt suggests the earlier reading still matters to her.',
    wrongOptions: [
      { text: 'She never read the final page of either copy.', trap: 'treating a fold as proof about what she read', explanation: 'the passage describes the folded page but does not say whether Ruma read it.' },
      { text: 'The librarian ordered her to return the book with the page flat.', trap: 'inventing an instruction', explanation: 'the librarian smooths the corner but asks no question and gives no order.' },
      { text: 'She has discarded the receipt because the new copy is undamaged.', trap: 'contradicting the stated possession of the receipt', explanation: 'Ruma still carries the old receipt in her pocket.' },
    ],
    solution: 'The second copy’s final page is flat, unlike the first, showing a change in how Ruma handles the book. Keeping the old receipt suggests the earlier encounter remains significant, but its exact meaning is unstated.',
    strategy: 'Compare the repeated actions across time and limit the inference to what the retained object supports.',
    difficultyEvidence: ['The reader must contrast two separate borrowings rather than treat them as one event.', 'The retained receipt supports continuing significance but not a specific reason.', 'The folded page does not establish whether Ruma read or avoided the ending.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'history-social-studies', skill: 'notes-synthesis', difficulty: 'very-hard', key: 'C',
    passage: 'A student is writing about the fictional Alder Street clinic. Notes say that volunteer interpreters began visiting on Thursdays in 1971; a 1978 survey found that patients who used them returned for follow-up visits more often; and the survey did not track whether interpreter users had different health needs. The student wants to describe the association while avoiding an unsupported claim that interpreters caused the return visits.',
    stem: 'Which choice best achieves the student’s purpose?',
    answer: 'Patients who used the Thursday interpreters returned for follow-up more often in the 1978 survey, though the survey cannot show that interpretation caused the difference.',
    wrongOptions: [
      { text: 'The interpreters caused patients to return more often after beginning work in 1971.', trap: 'turning an observed association into a causal claim', explanation: 'the survey did not track whether interpreter users differed in health needs.' },
      { text: 'The 1978 survey proved that every patient needed an interpreter to attend follow-up visits.', trap: 'generalizing a comparison into a universal requirement', explanation: 'the notes report a difference in return rates, not that every patient needed interpretation.' },
      { text: 'Interpreter users returned less often because the survey failed to measure their health needs.', trap: 'reversing the reported association', explanation: 'the survey found that interpreter users returned more often.' },
    ],
    solution: 'The sentence accurately reports the association and names the survey’s confound. It avoids claiming causation or extending the result to every patient.',
    strategy: 'State the observed relationship, then preserve the limitation that blocks a causal conclusion.',
    difficultyEvidence: ['The reader must connect the start of interpreter visits with a later survey finding without conflating dates and cause.', 'The sentence preserves the direction of the observed association.', 'Untracked health needs limit causal interpretation.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'humanities', skill: 'logical-transition', difficulty: 'hard', key: 'C',
    passage: 'A fictional arts center changed its entrance sign from a painted board to a digital display. The display can show several languages, while the old board could be read without power. The center’s report wants to explain that the new display expands language options but also makes access depend on electricity.',
    stem: 'Which transition best completes the sentence? “The display can rotate among several languages; _____, a power outage can make every version disappear.”',
    answer: 'at the same time',
    wrongOptions: [
      { text: 'as a result', trap: 'claiming the language options cause the outage limitation', explanation: 'the two statements describe separate benefits and costs rather than a causal sequence.' },
      { text: 'for example', trap: 'presenting a limitation as an example of language rotation', explanation: 'a power outage is a separate drawback, not an example of displaying several languages.' },
      { text: 'in other words', trap: 'treating a qualification as a restatement', explanation: 'the second clause adds a new limitation rather than restating the first clause.' },
    ],
    solution: 'The sentence pairs a capability with a simultaneous limitation. “At the same time” signals that both facts apply without suggesting causation or restatement.',
    strategy: 'Identify whether the second clause contrasts, explains, exemplifies, or adds a parallel limitation.',
    difficultyEvidence: ['The reader must relate a feature and its limitation without implying one causes the other.', 'The second clause adds a distinct dependency rather than restating the display’s language function.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'science', skill: 'evidence-synthesis', difficulty: 'very-hard', key: 'A',
    passage: 'A fictional river study found that a floating sensor recorded higher midday temperatures than a shaded bank sensor. The researchers note that the two devices were calibrated together before deployment, but they occupied different microenvironments during the study. The report needs a sentence that preserves the observed difference while preventing readers from treating it as a direct estimate of the river’s average temperature.',
    stem: 'Which sentence best meets the report’s goal?',
    answer: 'The floating sensor recorded higher midday readings than the shaded sensor, a contrast that may reflect their different exposure rather than the river’s average temperature.',
    wrongOptions: [
      { text: 'The river’s average temperature was exactly the floating sensor’s midday reading.', trap: 'equating one local reading with a riverwide average', explanation: 'the sensors sampled different microenvironments, and no riverwide average is provided.' },
      { text: 'The shaded sensor was miscalibrated because it reported lower temperatures.', trap: 'treating a location difference as proof of instrument error', explanation: 'the sensors were calibrated together, and different exposure can explain the contrast.' },
      { text: 'The floating sensor caused the river to warm at midday.', trap: 'reversing measurement and causal direction', explanation: 'the sensor records temperature; the passage gives no mechanism by which it changes the river.' },
    ],
    solution: 'The observed result is a higher reading at the floating sensor. Different exposure may account for it, so the report should not equate one local reading with a riverwide average or infer a faulty device.',
    strategy: 'Keep the measured comparison local to each sensor and state what the sampling locations prevent you from inferring.',
    difficultyEvidence: ['The reader must preserve the observed difference without treating it as an average.', 'Shared calibration reduces one instrument concern but does not remove environmental differences.', 'The answer distinguishes measurement location from the river’s overall condition.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'literature', skill: 'precise-conclusion', difficulty: 'hard', key: 'B',
    passage: 'In an invented story, a cartographer draws the road to her childhood house twice: once as a straight line and once with every turn included. The straight version fits on a small card, while the turning route takes a full page. She gives the card to her brother and keeps the longer map, saying that each version can guide someone who needs a different kind of return.',
    stem: 'Which sentence best concludes the paragraph?',
    answer: 'Together, the maps preserve two ways of returning: by a compact route and by the details of each turn.',
    wrongOptions: [
      { text: 'The straight card must be inaccurate because it omits every turn.', trap: 'assuming simplification means uselessness', explanation: 'the cartographer says each version can guide a different kind of return.' },
      { text: 'Her brother will refuse the card because he prefers the long map.', trap: 'inventing the brother’s response', explanation: 'the paragraph says only that she gives him the card.' },
      { text: 'The longer map proves that the cartographer wants to return alone.', trap: 'turning a kept object into an unsupported motive', explanation: 'the text does not explain why she keeps the longer map or say she will travel alone.' },
    ],
    solution: 'The cartographer assigns distinct uses to both maps: one compresses the route, and the other preserves its turns. A conclusion should preserve that complementarity rather than dismissing one as inaccurate or assigning a motive.',
    strategy: 'Choose a conclusion that follows the cartographer’s stated distinction without adding a prediction.',
    difficultyEvidence: ['The reader must preserve the contrast between compactness and detailed turns.', 'The text presents two useful forms rather than ranking one as correct.', 'The brother’s and cartographer’s future actions remain unspecified.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'history-social-studies', skill: 'notes-synthesis', difficulty: 'very-hard', key: 'A',
    passage: 'A student is writing about a fictional public clock. Notes say that a 1908 petition requested a clock near the ferry stop; the city installed one in 1910; a 1921 repair ledger records that the clock was moved farther inland after repeated salt damage; and the petition does not say who would maintain it. The student wants to explain both the residents’ request and the later practical change without assuming the original plan failed.',
    stem: 'Which choice best develops the student’s point?',
    answer: 'Residents secured a clock near the ferry in 1910, and a later move inland responded to salt damage without showing that the original request was misguided.',
    wrongOptions: [
      { text: 'The city ignored the petition by placing the clock inland in 1910.', trap: 'combining the installation date with the later move', explanation: 'the clock was installed in 1910 near the ferry and moved inland in 1921.' },
      { text: 'The petitioners failed to plan for maintenance, which caused the clock to be damaged by salt.', trap: 'inventing responsibility and a causal failure', explanation: 'the petition does not name a maintainer, and the notes do not blame the petitioners.' },
      { text: 'The 1921 repair ledger proves that residents no longer wanted a clock near the ferry.', trap: 'treating a maintenance response as evidence of changed public preference', explanation: 'the ledger records a move after salt damage but says nothing about residents’ later views.' },
    ],
    solution: 'The facts establish a request, a near-ferry installation, and a later move prompted by salt damage. They do not show that the initial placement was misguided or that residents later changed their preference.',
    strategy: 'Keep the installation and relocation dates distinct, and avoid adding motives absent from the notes.',
    difficultyEvidence: ['The reader must preserve the order of petition, installation, and relocation.', 'The later maintenance response does not establish that the initial plan was a mistake.', 'The absence of a named maintainer does not establish who caused the damage.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'science', skill: 'punctuation-with-dependent-clauses', difficulty: 'very-hard', key: 'A',
    passage: 'A fictional geology note compares two layers of ash. One formed after a vent closed; the other formed while it was still open. The author wants the sentence to distinguish the layers clearly and then identify what the comparison cannot establish about the eruption’s duration.',
    stem: 'Which choice completes the sentence in accordance with Standard English? “Because the second layer formed before the vent closed _____ it cannot by itself show how long the eruption continued.”',
    answer: ', it cannot by itself show how long the eruption continued.',
    wrongOptions: [
      { text: '; it cannot by itself show how long the eruption continued.', trap: 'separating a dependent clause from its main clause', explanation: 'the opening “Because” clause is dependent and should be joined to the main clause with a comma.' },
      { text: ': it cannot by itself show how long the eruption continued.', trap: 'using a colon after a dependent clause', explanation: 'a colon cannot replace the comma boundary between this dependent clause and its main clause.' },
      { text: ' it cannot by itself show how long the eruption continued.', trap: 'omitting required punctuation after an introductory dependent clause', explanation: 'the introductory “Because” clause needs a comma before the main clause.' },
    ],
    solution: 'The sentence begins with a dependent “Because” clause followed by a main clause. A comma marks that boundary; a semicolon or colon cannot join the clauses in this structure.',
    strategy: 'Find the end of the introductory dependent clause and mark its boundary before the main clause.',
    difficultyEvidence: ['The reader must identify a dependent clause introduced by “Because.”', 'Punctuation must mark the clause boundary without treating the opening as an independent clause.', 'The main clause states an evidentiary limit rather than a list or explanation introduced by a colon.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'humanities', skill: 'subject-verb-agreement', difficulty: 'hard', key: 'B',
    passage: 'A fictional theater review describes a production that combined shadow puppets with recorded voices. The chorus of narrators, together with two live musicians, _____ the transitions between scenes. The review treats the chorus as a single group, so the verb must agree with that singular head noun rather than with the later plural phrase.',
    stem: 'Which choice completes the sentence in accordance with Standard English?',
    answer: 'guides',
    wrongOptions: [
      { text: 'guide', trap: 'matching the verb to the nearest plural noun', explanation: '“two live musicians” is inside an intervening phrase; the subject is the singular “chorus.”' },
      { text: 'have guided', trap: 'using plural agreement and a perfect tense not required by the sentence', explanation: 'the subject is singular and the review describes the production’s general function.' },
      { text: 'are guiding', trap: 'treating the group noun as plural and adding ongoing aspect', explanation: 'the sentence describes what the chorus does in the production, not an action now in progress.' },
    ],
    solution: 'The grammatical subject is the singular collective noun “chorus.” The phrase “together with two live musicians” does not create a compound subject, so “guides” agrees with the subject.',
    strategy: 'Identify the head noun and ignore number changes in intervening phrases.',
    difficultyEvidence: ['The reader must identify a singular collective noun as the subject.', 'The nearby plural musicians do not form part of a compound subject.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'humanities', skill: 'parallel-structure', difficulty: 'very-hard', key: 'B',
    passage: 'A fictional museum trained docents to describe an object’s material, explain its repair history, and answer visitors’ questions about its use. The training guide says each task should support conversation rather than become a memorized speech. The sentence needs a parallel form for the third task while preserving the guide’s direct address to docents.',
    stem: 'Which choice completes the sentence in accordance with Standard English? “Docents learn to describe the material, to explain repairs, and _____ questions about use.”',
    answer: 'to answer',
    wrongOptions: [
      { text: 'answering', trap: 'breaking the parallel infinitive series with a gerund', explanation: 'the first two actions use “to” plus a verb, so the third should use the same form.' },
      { text: 'answered', trap: 'switching from an instruction to a past-tense verb', explanation: 'the sentence describes what docents learn to do, not what they already did.' },
      { text: 'the answer to', trap: 'replacing an action with a noun phrase', explanation: 'the series coordinates actions—describe, explain, and answer—not objects.' },
    ],
    solution: 'The three coordinated tasks are infinitive actions: “to describe,” “to explain,” and “to answer.” The noun phrase “the answer to” does not preserve the grammatical structure.',
    strategy: 'Compare the form of each item in a coordinated series and keep the same verb structure.',
    difficultyEvidence: ['The reader must preserve a three-part infinitive series.', 'The guide’s instructional context rules out a past-tense form.', 'The final element must be an action parallel to the first two, not a noun phrase.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'literature', skill: 'punctuation-with-appositive', difficulty: 'very-hard', key: 'D',
    passage: 'In a fictional novel, the narrator remembers a traveling mapmaker who stayed in the village for one winter. The mapmaker left behind a chart of the river bends and a note identifying the old ferry crossing. The sentence needs to name the chart as an appositive while keeping the note as a separate item in the list.',
    stem: 'Which choice completes the sentence in accordance with Standard English? “The mapmaker left a chart, _____, and a note for the ferryman.”',
    answer: 'a record of the river’s bends',
    wrongOptions: [
      { text: 'a record of the river’s bends;', trap: 'using a semicolon between list elements', explanation: 'the phrase renames the chart inside a simple series and is not an independent clause.' },
      { text: 'a record, of the river’s bends', trap: 'separating a noun from its essential modifier', explanation: '“of the river’s bends” completes the noun phrase and should not be split by a comma.' },
      { text: 'which were a record of the river’s bends', trap: 'using plural agreement for a singular antecedent', explanation: '“which” refers to the singular chart, so the relative clause requires “was,” not “were.”' },
    ],
    solution: 'The phrase “a record of the river’s bends” renames and clarifies “a chart.” It functions as an appositive in the list; the note remains the final separate item.',
    strategy: 'Identify whether the inserted phrase renames the preceding noun, then punctuate it as an appositive.',
    difficultyEvidence: ['The reader must distinguish an appositive from an independent clause.', 'The appositive sits inside a coordinated list and must not absorb or split the next item.', 'A relative clause would require paired punctuation and would alter the intended compact structure.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'science', skill: 'colon-and-semicolon-boundaries', difficulty: 'very-hard', key: 'B',
    passage: 'A fictional lab inventory groups its instruments by task. The team uses one device to measure salinity and another to record water depth; a third instrument measures both, but only when its battery is fully charged. The sentence should introduce a list after a complete clause and preserve the condition attached to the third device.',
    stem: 'Which choice completes the sentence in accordance with Standard English? “The inventory distinguishes three instruments _____ one measures salinity; another records depth; and a third measures both when fully charged.”',
    answer: ': one measures salinity; another records depth; and a third measures both when fully charged.',
    wrongOptions: [
      { text: '; one measures salinity; another records depth; and a third measures both when fully charged.', trap: 'using a semicolon where the second part supplies the announced list', explanation: 'the complete clause “The inventory distinguishes three instruments” introduces the examples that follow.' },
      { text: ', one measures salinity; another records depth; and a third measures both when fully charged.', trap: 'joining an independent clause to a list with a comma splice', explanation: 'the clause before the blank is complete, so a comma alone cannot introduce the following material.' },
      { text: ' one measures salinity; another records depth; and a third measures both when fully charged.', trap: 'omitting the boundary before an explanatory series', explanation: 'the clause is complete before the list begins, so the list needs a clear introductory boundary.' },
    ],
    solution: 'The words before the blank form a complete clause that announces three instruments. A colon correctly introduces the list; the semicolons then separate its detailed entries.',
    strategy: 'Check whether the clause before the blank can stand alone and whether the following material is a list it announces.',
    difficultyEvidence: ['The reader must identify a complete clause before the blank.', 'The following three entries form the announced list and contain internal detail.', 'A comma splice or semicolon would not express the clause-to-list relationship as directly.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'history-social-studies', skill: 'pronoun-case-and-antecedent', difficulty: 'hard', key: 'D',
    passage: 'In a fictional town archive, the clerk gave duplicate maps to two surveyors after they compared their field notes. One map belonged to Sal; the other was returned to the office. The sentence names two recipients in a compound object, so its pronoun must use the case required by the verb “gave.”',
    stem: 'Which choice completes the sentence in accordance with Standard English? “The clerk gave a copy to Sal and _____.”',
    answer: 'her',
    wrongOptions: [
      { text: 'she', trap: 'using a subject pronoun as the object of “to”', explanation: 'the preposition “to” requires an object pronoun in the compound phrase.' },
      { text: 'herself', trap: 'using a reflexive pronoun without a matching subject', explanation: 'the clerk is the subject, not Sal, so a reflexive form does not refer back to the subject.' },
      { text: 'hers', trap: 'using a possessive pronoun as a recipient', explanation: 'the blank names a person receiving the copy, not an item that belongs to someone.' },
    ],
    solution: 'The preposition “to” takes the object form “her.” The compound phrase is “to Sal and her,” regardless of the fact that the clerk is the sentence’s subject.',
    strategy: 'Remove the first recipient temporarily and check the pronoun after the preposition.',
    difficultyEvidence: ['The reader must resolve pronoun case inside a compound object.', 'The sentence’s subject “clerk” is not the antecedent for a reflexive pronoun in the blank.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'humanities', skill: 'semicolon-and-colon-boundaries', difficulty: 'very-hard', key: 'B',
    passage: 'A fictional conservator records the state of a painted screen before moving it. The north panel retains its original pigment, while the west panel has been retouched twice; both observations matter, but neither identifies the painter. The report wants to place the observations in a balanced sentence and then state a limit on what they establish.',
    stem: 'Which choice completes the sentence in accordance with Standard English? “The north panel retains its original pigment _____ the west panel has been retouched twice, so neither observation identifies the painter.”',
    answer: '; the west panel has been retouched twice, so neither observation identifies the painter.',
    wrongOptions: [
      { text: ', the west panel has been retouched twice, so neither observation identifies the painter.', trap: 'joining independent clauses with a comma alone', explanation: 'the clauses on either side of the comma can stand independently, creating a comma splice.' },
      { text: ': the west panel has been retouched twice, so neither observation identifies the painter.', trap: 'using a colon between parallel observations rather than to introduce an explanation or list', explanation: 'the second clause is a parallel observation, not a definition or list announced by the first.' },
      { text: ' and the west panel has been retouched twice; so neither observation identifies the painter.', trap: 'placing a semicolon before the coordinating conjunction “so”', explanation: 'the two observations are joined by “and”; the result clause introduced by coordinating “so” takes a comma rather than a semicolon before it.' },
    ],
    solution: 'The north-panel statement and west-panel statement are parallel independent clauses. A semicolon joins them; the following “so” clause gives the consequence that neither observation identifies the painter.',
    strategy: 'Find the independent clauses, then preserve the causal relation introduced by “so.”',
    difficultyEvidence: ['The reader must identify two independent clauses before the causal result.', 'The second clause adds a parallel observation rather than defining the first.', 'The “so” clause must remain attached to the claim that neither observation identifies the painter.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'literature', skill: 'verb-tense-sequence', difficulty: 'very-hard', key: 'B',
    passage: 'In a fictional diary entry written after the festival, a narrator describes how the musicians had tuned their instruments before the first performer arrived. During the final song, one string broke, and the player borrowed another instrument. The narrative needs past perfect for the earlier tuning and simple past for the later events without shifting to the present.',
    stem: 'Which choice completes the sentence in accordance with Standard English? “By the time the first performer arrived, the musicians _____ their instruments.”',
    answer: 'had tuned',
    wrongOptions: [
      { text: 'tune', trap: 'shifting a completed past event into the present', explanation: 'the diary describes events that occurred before a past arrival.' },
      { text: 'will have tuned', trap: 'using a future-perfect form in a past narrative', explanation: 'the musicians had already completed the tuning when the performer arrived.' },
      { text: 'were tuning', trap: 'changing a completed earlier action into one still in progress at arrival', explanation: 'the diary establishes the tuning as completed before the performer arrived.' },
    ],
    solution: 'The tuning was complete before another past event, the performer’s arrival. Past perfect “had tuned” marks the earlier action in the past narrative.',
    strategy: 'Anchor the sequence to the later past event and use past perfect for the completed action before it.',
    difficultyEvidence: ['The reader must order the tuning relative to the performer’s arrival.', 'The diary’s past narrative rules out present and future forms.', 'The sentence indicates a completed action rather than one still in progress.'],
  },
];

export const EXAM_13_RW_MODULE_2: readonly ReadingWritingMultipleChoiceQuestion[] = Object.freeze(
  MODULE_2_DRAFTS.map((draft, index) => item(index + 1, draft)),
);
