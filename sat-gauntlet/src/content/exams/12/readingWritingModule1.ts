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
  readonly source?: ReadingWritingMultipleChoiceQuestion['source'];
};

const SYNTHETIC_SOURCE: ReadingWritingMultipleChoiceQuestion['source'] = Object.freeze({
  kind: 'original',
  label: 'Original synthetic passage; all people, records, and scenarios are invented.',
});

function item(index: number, draft: ItemDraft): ReadingWritingMultipleChoiceQuestion {
  const choices = {} as Record<ChoiceLetter, string>;
  const distractorRationales: Partial<Record<ChoiceLetter, string>> = {};
  let wrongIndex = 0;

  for (const letter of ['A', 'B', 'C', 'D'] as const) {
    if (letter === draft.key) {
      choices[letter] = draft.answer;
    } else {
      const wrong = draft.wrongOptions[wrongIndex]!;
      wrongIndex += 1;
      choices[letter] = wrong.text;
      distractorRationales[letter] = `Trap: ${wrong.trap} — ${wrong.explanation}`;
    }
  }

  const { key, answer: _answer, wrongOptions: _wrongOptions, source, ...content } = draft;
  const question = buildMcQuestion({
    ...content,
    id: `sat12-rw-m1-${String(index).padStart(2, '0')}`,
    examId: 12,
    section: 'reading-writing',
    module: 1,
    source: source ?? SYNTHETIC_SOURCE,
    choices,
    correctAnswer: key,
    distractorRationales,
  });
  if (question.section !== 'reading-writing') throw new Error('Exam 12 RW builder returned a non-RW question.');
  return question;
}

const MODULE_1_DRAFTS: readonly ItemDraft[] = [
  {
    domain: 'craft-and-structure', subject: 'science', skill: 'word-in-context', difficulty: 'hard', key: 'A',
    passage: 'In a fictional cave survey, two anemometers recorded average airflow in neighboring passages. Their readings differed by three-tenths of a meter per second, but each instrument’s calibration uncertainty was one-half meter per second. The report calls the discrepancy negligible for deciding whether the passages had different average airflow, though not literally zero.',
    stem: 'As used in the text, “negligible” most nearly means',
    answer: 'too small to affect the comparison meaningfully',
    wrongOptions: [
      { text: 'equal to zero in every measurement', trap: 'treating a small difference as no difference', explanation: 'the two readings differ by three-tenths of a meter per second, so the discrepancy is not zero.' },
      { text: 'likely to grow in a later measurement', trap: 'inventing a future trend', explanation: 'the passage compares the readings with their uncertainty without predicting a later result.' },
      { text: 'large enough to reverse the study’s conclusion', trap: 'reversing the report’s stated effect', explanation: 'the report says the discrepancy is too small to change the comparison.' },
    ],
    solution: 'The difference between the airflow readings is smaller than either instrument’s calibration uncertainty, and the report says it does not justify a distinction between the passages. “Negligible” therefore means too small to matter to that comparison, not nonexistent.',
    strategy: 'Compare the observed difference with the stated uncertainty and the conclusion it could affect.',
    difficultyEvidence: ['The reader must distinguish a nonzero discrepancy from one large enough to justify a comparison between the passages.', 'The measurement uncertainty and the report’s explicit conclusion jointly constrain the word’s meaning.'],
  },
  {
    domain: 'craft-and-structure', subject: 'history-social-studies', skill: 'synthesize-two-texts', difficulty: 'very-hard', key: 'B',
    passage: 'Mara’s fictional history argues that officials introduced a new method for sorting court appeals in 1831. Brant finds a clerk’s private notebook describing the same categories three years earlier, but the note does not say whether the clerk proposed them or had seen them used elsewhere. Brant’s evidence challenges the claim of official origin while leaving the method’s source unresolved.',
    stem: 'How does Brant’s evidence most directly qualify Mara’s claim?',
    answer: 'The categories appear in a private notebook before the official change, but the notebook does not establish who originated them.',
    wrongOptions: [
      { text: 'It proves the clerk invented the categories before the court used them.', trap: 'confusing earlier documentation with authorship', explanation: 'the notebook records the categories but does not identify who proposed them.' },
      { text: 'It confirms that officials first used the categories in 1831.', trap: 'ignoring the earlier record', explanation: 'the notebook describes the same categories three years before the official change.' },
      { text: 'It shows that every court office used the categories before 1831.', trap: 'generalizing one private note across offices', explanation: 'the notebook does not say where else the clerk had seen the method.' },
    ],
    solution: 'The notebook records the categories before the 1831 change, challenging the claim that officials originated them at that time. Because the clerk’s note does not identify who proposed the method or where it was previously used, it cannot establish the categories’ source.',
    strategy: 'Use the dates to test the origin claim, then respect the notebook’s limit on authorship.',
    difficultyEvidence: ['The answer requires comparing the notebook’s date with the official change described by Mara.', 'Earlier use challenges official origin, but a private record does not identify the person or office that invented the method.', 'The distractors confuse priority in a surviving source with authorship or universal use.'],
  },
  {
    domain: 'craft-and-structure', subject: 'humanities', skill: 'function-of-sentence', difficulty: 'hard', key: 'C',
    passage: 'In a fictional essay about translating work songs, Mera argues that a version should preserve a repeated refrain even when doing so makes one line less idiomatic. She notes that a fixed refrain lets readers hear how each verse changes its speaker, so the translation gives up local fluency to make shifts in voice easier to notice.',
    stem: 'What is the function of the second sentence in the text?',
    answer: 'It explains the interpretive benefit Mera sees in preserving the refrain.',
    wrongOptions: [
      { text: 'It introduces a second translator who rejects Mera’s method.', trap: 'inventing a counterargument', explanation: 'only Mera’s reasoning appears; no other translator is introduced.' },
      { text: 'It claims that the original songs used no repeated language.', trap: 'reversing the premise', explanation: 'the sentence treats the refrain as repeated and explains why to retain it.' },
      { text: 'It withdraws the recommendation made in the first sentence.', trap: 'mistaking a cost for a reversal', explanation: 'the sentence acknowledges a cost but still gives a reason for Mera’s choice.' },
    ],
    solution: 'Mera first states the translation choice, then explains its benefit: a stable refrain makes changes in speaker more audible. The sentence supports the recommendation while acknowledging a tradeoff.',
    strategy: 'Connect the second sentence’s stated effect to the choice introduced in the first.',
    difficultyEvidence: ['The reader must separate the admitted cost of less idiomatic wording from the argument for retaining the refrain.', 'The sentence explains a rhetorical benefit without claiming the choice has no drawback.'],
  },
  {
    domain: 'craft-and-structure', subject: 'literature', skill: 'layered-inference', difficulty: 'very-hard', key: 'D',
    passage: 'In a fictional scene, Elin returns to a chessboard after her opponent resigns. She circles the square that had protected the king, then studies an unplayed capture that would have won a rook. When her coach asks which position she wants to record, Elin chooses the move before the capture, saying the defense explains the game better.',
    stem: 'What does Elin’s choice most strongly suggest?',
    answer: 'She considers the opponent’s defensive choice more revealing than the winning tactic she could have played.',
    wrongOptions: [
      { text: 'She believes the unplayed capture was the move her opponent made.', trap: 'confusing a possible tactic with the recorded position', explanation: 'the capture was unplayed; Elin chooses the earlier defensive position.' },
      { text: 'She wants the coach to record only the game’s final result.', trap: 'ignoring the selected position', explanation: 'she chooses a specific earlier position rather than the final board.' },
      { text: 'She thinks the opponent’s defense made winning impossible.', trap: 'overstating the defensive effect', explanation: 'the passage says the defense explains the game but does not say no winning move existed.' },
    ],
    solution: 'Elin selects the position that shows how the king was protected, even though a later capture would have won material. Her choice indicates that she values the defensive decision as an explanation of the game, not simply the tactic she could have played.',
    strategy: 'Compare the position Elin records with the stronger capture she leaves out and the reason she gives.',
    difficultyEvidence: ['The reader must distinguish an available winning tactic from the position Elin deliberately chooses to preserve.', 'Her choice centers the opponent’s defense, while the passage does not claim that this defense made victory impossible.', 'The coach’s question and Elin’s explanation constrain the inference to what she finds revealing.'],
  },
  {
    domain: 'craft-and-structure', subject: 'history-social-studies', skill: 'text-structure', difficulty: 'hard', key: 'A',
    passage: 'A fictional historian first summarizes a governor’s claim that a common calendar began as a central reform. She then cites a village almanac, prepared six years earlier, that uses the same month divisions. The closing paragraph notes that the almanac could reflect a system adopted from elsewhere; its date alone does not show whether the governor knew of it.',
    stem: 'What is the role of the closing paragraph?',
    answer: 'It limits what the earlier almanac can prove about the origin of the later reform.',
    wrongOptions: [
      { text: 'It proves that the governor copied the calendar from the village almanac.', trap: 'turning an earlier example into a direct source', explanation: 'the paragraph says the almanac may reflect another source and gives no evidence of contact.' },
      { text: 'It shows that the village calendar was created after the governor’s reform.', trap: 'reversing the dated records', explanation: 'the almanac predates the reform by six years.' },
      { text: 'It shifts the essay to a comparison of seasonal weather.', trap: 'reading “calendar” as a new subject', explanation: 'the paragraph remains focused on the origin and interpretation of the month divisions.' },
    ],
    solution: 'The almanac shows that the same divisions were in use before the governor’s reform, but the closing paragraph warns that earlier use does not establish where the system began or whether the governor knew of that almanac.',
    strategy: 'Separate evidence of earlier use from evidence that one source directly caused another.',
    difficultyEvidence: ['The reader must combine the almanac’s earlier date with the governor’s later claim.', 'An earlier example challenges a simple origin story but does not prove direct borrowing or knowledge.', 'The closing paragraph qualifies the chronology rather than overturning either record.'],
  },
  {
    domain: 'craft-and-structure', subject: 'science', skill: 'compare-author-claims', difficulty: 'very-hard', key: 'C',
    passage: 'Two fictional teams studied a moth’s flight in a chamber. Team One argues that a brief temperature rise changes when the moth begins moving. Team Two accepts the timing shift but notes that the chamber’s lamp also brightened during those trials; because the trials did not vary heat and light independently, Team Two says the temperature effect remains uncertain.',
    stem: 'How does Team Two’s claim relate to Team One’s?',
    answer: 'It accepts the observed timing shift but questions whether temperature alone explains it.',
    wrongOptions: [
      { text: 'It disputes that the moth began moving at different times.', trap: 'confusing an explanation with an observation', explanation: 'Team Two accepts the timing shift and challenges its attribution.' },
      { text: 'It argues that brighter light caused the moth to move earlier.', trap: 'replacing one untested cause with another', explanation: 'the teams did not vary light and temperature independently, so the cause remains unresolved.' },
      { text: 'It claims that temperature and light had no effect in any trial.', trap: 'overstating the limitation', explanation: 'the evidence leaves attribution uncertain; it does not show that neither factor mattered.' },
    ],
    solution: 'Both teams accept that timing changed. Team Two points out that light changed along with temperature, so the experiment cannot isolate temperature as the cause; it does not identify light as the cause either.',
    strategy: 'Separate the shared observation from the disagreement about causal attribution.',
    difficultyEvidence: ['The reader must distinguish agreement about an observed shift from disagreement about its explanation.', 'A second changing variable prevents the study from isolating either cause.', 'The closest distractors overcorrect by denying the observation or naming an untested cause.'],
  },
  {
    domain: 'craft-and-structure', subject: 'literature', skill: 'word-in-context', difficulty: 'hard', key: 'B',
    passage: 'In a fictional novel, the narrator describes a guest who leaves the last chair beside the window empty. She says the chair is “reserved,” then adds that no one has been promised it and that she simply dislikes seeing every place at the table filled. The word reflects her reluctance to close off an unwritten possibility.',
    stem: 'As used in the text, “reserved” most nearly means',
    answer: 'kept open rather than assigned',
    wrongOptions: [
      { text: 'formally booked for an identified guest', trap: 'taking the word in its scheduling sense', explanation: 'the narrator says no one has been promised the chair.' },
      { text: 'quiet and unwilling to speak', trap: 'substituting a personality sense', explanation: 'the passage describes an empty place, not the guest’s manner of speaking.' },
      { text: 'set aside because it is unsafe to use', trap: 'inventing a practical restriction', explanation: 'the chair is usable; the narrator’s reason is symbolic rather than safety-related.' },
    ],
    solution: 'The narrator denies that a particular guest has been promised the chair. “Reserved” therefore means held open or unassigned, not booked for someone or unusable.',
    strategy: 'Use the narrator’s explicit denial of a promised guest to select the relevant sense.',
    difficultyEvidence: ['The reader must distinguish two familiar senses of “reserved” by using the surrounding clarification.', 'The stated reason makes the empty seat symbolic without turning it into a practical prohibition.'],
  },
  {
    domain: 'craft-and-structure', subject: 'humanities', skill: 'rhetorical-purpose', difficulty: 'very-hard', key: 'D',
    passage: 'In an essay on a fictional bookbinders’ guild, critic Olven argues that decorated endpapers are not an afterthought: readers encounter them only after opening the volume, making the opening part of the design. Guild invoices list the papers under “finish work,” beside glue and edge dye, a practical category that does not describe their effect on readers.',
    stem: 'Why does the author mention the guild’s invoices?',
    answer: 'To contrast a practical accounting category with the critic’s claim about the endpapers’ effect on readers.',
    wrongOptions: [
      { text: 'To prove that guild members opposed decorating their books.', trap: 'treating a category as evidence of disagreement', explanation: 'the invoices classify the work but do not record anyone’s opinion about it.' },
      { text: 'To show that glue and edge dye were more expensive than paper.', trap: 'inventing a price comparison', explanation: 'the passage lists the materials in one category but gives no prices.' },
      { text: 'To establish that the endpapers were added after the book was finished.', trap: 'misreading a bookkeeping label as chronology', explanation: '“finish work” is an invoice category and does not establish when the papers were attached.' },
    ],
    solution: 'Olven argues that endpapers shape the reader’s experience because they appear when a book is opened. The invoice groups them with practical finishing materials, creating a contrast between accounting terminology and interpretive effect.',
    strategy: 'Compare the critic’s interpretive claim with what the invoice category actually records.',
    difficultyEvidence: ['The reader must distinguish a practical classification from a claim about a design’s effect.', 'The invoice lists neighboring materials but does not support conclusions about price, chronology, or disagreement.', 'The answer explains why the example matters to Olven’s argument rather than merely restating it.'],
  },
  {
    domain: 'information-and-ideas', subject: 'science', skill: 'interpret-results', difficulty: 'very-hard', key: 'B',
    passage: 'A fictional yeast study counted cells in cultures after four and twelve hours at three oxygen levels. High-oxygen cultures had more cells at four hours, but by twelve hours the counts were similar. The team did not measure sugar use or follow individual cells, so it cannot explain why the early difference narrowed.',
    stem: 'Which conclusion is best supported by the results?',
    answer: 'Oxygen level was associated with an early difference in cell counts, but the study does not establish why the counts later converged.',
    wrongOptions: [
      { text: 'High oxygen permanently increases the number of cells in every culture.', trap: 'generalizing an early result across time and conditions', explanation: 'the counts were similar by twelve hours and the study tested only three levels.' },
      { text: 'The cultures used more sugar at high oxygen, causing their early growth.', trap: 'inventing an unmeasured mechanism', explanation: 'the team did not measure sugar use or establish a cause.' },
      { text: 'The later counts prove that oxygen had no association with cell growth.', trap: 'ignoring the earlier comparison', explanation: 'the four-hour counts differed, even though the twelve-hour counts converged.' },
    ],
    solution: 'The study reports more cells in high-oxygen cultures at four hours and similar counts at twelve hours. Since it did not measure sugar use or track individual cells, it cannot determine why the difference narrowed or claim a lasting advantage.',
    strategy: 'Compare the two measurement times and avoid assigning a cause the study did not measure.',
    difficultyEvidence: ['The reader must reconcile an early difference with a later convergence rather than select only one time point.', 'The study omits measurements that could explain the change and cannot support a permanent effect.', 'The distractors extend an early association into a mechanism, a universal claim, or a denial of the observed difference.'],
  },
  {
    domain: 'information-and-ideas', subject: 'history-social-studies', skill: 'scope-of-evidence', difficulty: 'very-hard', key: 'A',
    passage: 'A fictional district offered a questionnaire to residents who applied for a limited number of weekend workshop places. Most respondents favored shorter sessions, but no questionnaire went to people who did not apply or to residents outside the district. The report describes applicants’ views without claiming to represent the wider population.',
    stem: 'Which conclusion is best supported by the passage?',
    answer: 'Most responding applicants favored shorter sessions, but the results may not represent all residents.',
    wrongOptions: [
      { text: 'Most residents in the district favored shorter sessions.', trap: 'generalizing from applicants to all residents', explanation: 'people who did not apply were not surveyed.' },
      { text: 'Residents outside the district preferred longer sessions.', trap: 'assigning an opinion to a group not contacted', explanation: 'the report includes no responses from outside the district.' },
      { text: 'The workshop places were too limited to accommodate any applicant.', trap: 'confusing a limited number of places with no availability', explanation: 'the passage says applicants responded but gives no count of successful placements.' },
    ],
    solution: 'Most responding applicants chose shorter sessions. The survey excludes both residents who did not apply and people outside the district, so it cannot establish the preference of all residents.',
    strategy: 'Compare the target population with the people who actually received and answered the questionnaire.',
    difficultyEvidence: ['The reader must distinguish applicants from the district’s full population.', 'Two excluded groups—nonapplicants and residents outside the district—limit the scope of the result.', 'The distractors assign views to people who were not surveyed or turn a limited number of places into no access.'],
  },
  {
    domain: 'information-and-ideas', subject: 'literature', skill: 'character-inference', difficulty: 'hard', key: 'D',
    passage: 'In a fictional scene, Neri tells her cousin that she has forgotten a greeting in her grandmother’s dialect. When her aunt enters, Neri begins the greeting correctly but stops before the last word. Afterward, she says she does not remember how it ends; she still corrects her cousin’s pronunciation of the opening phrase.',
    stem: 'Which inference about Neri is best supported by the passage?',
    answer: 'She retains some familiarity with the greeting despite lacking a full conscious recollection of it.',
    wrongOptions: [
      { text: 'She remembers the entire greeting but chooses to hide its ending.', trap: 'treating partial recall as complete knowledge', explanation: 'Neri says she does not remember the last word.' },
      { text: 'She learned the opening phrase from her aunt that day.', trap: 'inventing a new source for the phrase', explanation: 'she begins the greeting as her aunt enters and already knows how to pronounce its opening.' },
      { text: 'She corrects her cousin about a different phrase unrelated to the greeting.', trap: 'separating details the passage connects', explanation: 'the correction concerns the greeting’s opening phrase.' },
    ],
    solution: 'Neri says she cannot recall the greeting’s ending, yet she begins it correctly and corrects her cousin’s pronunciation of its opening. The scene supports retained partial familiarity without full recollection.',
    strategy: 'Compare Neri’s stated uncertainty about the whole phrase with the specific part she can produce and correct.',
    difficultyEvidence: ['The reader must distinguish partial familiarity with the opening from conscious recall of the complete greeting.', 'Neri’s actions qualify her statement without proving that she remembers the missing final word.'],
  },
  {
    domain: 'information-and-ideas', subject: 'humanities', skill: 'central-idea', difficulty: 'hard', key: 'C',
    passage: 'An invented linguist compares two editions of a dictionary entry for the word “home.” One gives a compact definition; the other adds examples in which speakers use the word for a place, a person, or a familiar routine. The linguist argues that a definition remains useful, but examples reveal how context can shift a word’s meaning.',
    stem: 'Which choice best states the central idea of the text?',
    answer: 'A concise definition can orient readers, while varied examples show how a word’s meaning changes with use.',
    wrongOptions: [
      { text: 'Examples make compact definitions unnecessary in every dictionary.', trap: 'turning a qualification into a rejection', explanation: 'the linguist says a definition remains useful.' },
      { text: 'The word “home” has one fixed meaning across all speakers.', trap: 'ignoring the contrasting examples', explanation: 'the examples show the word used for several different things.' },
      { text: 'A dictionary should list routines but omit places and people.', trap: 'selecting one example category as a rule', explanation: 'the passage gives place, person, and routine as examples of varied use.' },
    ],
    solution: 'The first edition’s compact definition is described as useful, while the second edition’s varied examples show contextual shifts in meaning. The central idea preserves both points instead of treating examples as a replacement for definitions.',
    strategy: 'Compare what each edition contributes, then state the relationship the linguist draws between definition and example.',
    difficultyEvidence: ['The reader must compare two editorial approaches and retain the linguist’s qualified view of each.', 'The examples span distinct uses, while the passage explicitly rejects the idea that definitions are useless.'],
  },
  {
    domain: 'information-and-ideas', subject: 'science', skill: 'causal-limitation', difficulty: 'very-hard', key: 'A',
    passage: 'In a fictional field survey, researchers found more lichen patches on north-facing stone walls than on south-facing ones. North-facing walls were also older on average, and the survey measured shade only on the day of observation. The researchers suggest that lower sun exposure may help lichen persist but say wall age and seasonal shade remain possible explanations.',
    stem: 'Which statement best describes the evidence’s limitation?',
    answer: 'The survey shows an association but does not isolate sun exposure from wall age or seasonal shade.',
    wrongOptions: [
      { text: 'The survey proves that north-facing walls cause lichen to grow.', trap: 'turning association into causation', explanation: 'wall age and shade varied with orientation and were not controlled.' },
      { text: 'The survey cannot show where lichen was found.', trap: 'denying the reported observation', explanation: 'the researchers counted more patches on north-facing walls.' },
      { text: 'The survey establishes that seasonal shade has no effect.', trap: 'treating an unmeasured factor as ruled out', explanation: 'seasonal shade was not measured over time.' },
    ],
    solution: 'The survey reports more patches on north-facing walls, but those walls were older and shade was measured only once. It therefore cannot isolate orientation from the other possible explanations.',
    strategy: 'Identify the measured association and the uncontrolled variables that could account for it.',
    difficultyEvidence: ['The reader must distinguish one observed association from the causal explanation proposed for it.', 'Two confounds—wall age and seasonal shade—remain unresolved by the design.', 'The distractors either reject an observed count or treat missing measurements as proof of no effect.'],
  },
  {
    domain: 'information-and-ideas', subject: 'history-social-studies', skill: 'chronology-and-evidence', difficulty: 'very-hard', key: 'B',
    passage: 'A fictional textile guild’s wage book records that journeymen’s monthly pay rose after three workshops adopted a shorter week. A separate hiring book shows more apprentices joined during the same quarter. Neither book records hours worked or output per worker, and the surviving entries cover only the guild’s largest workshop.',
    stem: 'Which conclusion is best supported by the records?',
    answer: 'Pay rose after some workshops adopted a shorter week, but the records do not isolate the schedule as the cause or show a guildwide effect.',
    wrongOptions: [
      { text: 'The shorter week caused every guild worker’s pay to rise by reducing hours.', trap: 'claiming a cause and measure absent from the records', explanation: 'the books do not record hours or isolate the schedule as the reason for higher pay.' },
      { text: 'Apprentices earned more than journeymen after the schedule changed.', trap: 'confusing hiring totals with wages', explanation: 'the hiring book records entries, not apprentice pay.' },
      { text: 'Pay rose before any workshop adopted a shorter week.', trap: 'reversing the recorded chronology', explanation: 'the wage increase is recorded after the schedule change.' },
    ],
    solution: 'The wage book places the increase after the shorter week was adopted in some workshops, and the hiring book records more apprentices in the same quarter. Because hours and output were not measured and only the largest workshop’s entries survive, the records cannot isolate cause or establish a guildwide result.',
    strategy: 'Combine the two timelines, then check whether the records measure the variables needed for a causal or broad claim.',
    difficultyEvidence: ['The reader must integrate the wage and hiring records without treating their timing as proof of cause.', 'Missing hours and output prevent a productivity explanation, while the surviving coverage limits generalization.', 'The close distractors confuse a headcount with wages or reverse the documented order.'],
  },
  {
    domain: 'information-and-ideas', subject: 'literature', skill: 'layered-inference', difficulty: 'very-hard', key: 'D',
    passage: 'In a fictional winter scene, Mara leaves a bowl of water outside an unused garden shed each morning. When her brother asks whether she has adopted the stray cat, she says she has never seen it near enough to know its markings. On mornings with no tracks, she still refills the bowl; she never calls the cat by a name.',
    stem: 'Which inference about Mara is best supported by the passage?',
    answer: 'She sustains a small act of care without claiming ownership or familiarity with the animal.',
    wrongOptions: [
      { text: 'She has adopted the cat but is keeping it hidden from her brother.', trap: 'treating a question as a confirmed event', explanation: 'Mara says she has not seen the cat close enough to identify it.' },
      { text: 'She expects the cat to appear each morning at the shed.', trap: 'turning care into a prediction', explanation: 'she refills the bowl even when there are no tracks.' },
      { text: 'She wants her brother to take responsibility for feeding the cat.', trap: 'assigning a request she never makes', explanation: 'Mara continues the task herself and does not ask her brother to do it.' },
    ],
    solution: 'Mara keeps refilling the water, including when no tracks appear, which supports an ongoing act of care. Yet she says she does not know the cat closely enough to identify it and does not call it hers, so ownership and future visits remain unestablished.',
    strategy: 'Combine Mara’s repeated action with what she explicitly says she does not know.',
    difficultyEvidence: ['The inference must account for sustained care even when there is no sign the cat came by.', 'Mara’s stated uncertainty and refusal to name the animal limit claims about ownership or relationship.', 'The distractors turn helpful behavior into an unsupported prediction or adoption.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'history-social-studies', skill: 'notes-synthesis', difficulty: 'very-hard', key: 'C',
    passage: 'A student is writing about a fictional census reform. Notes: the old form listed household heads only; the revised form added a line for lodgers; the committee said the change would make seasonal residents visible in annual totals; the surviving report gives no count of how many lodgers were added. The student wants to explain both the revision and its intended effect.',
    stem: 'Which choice best accomplishes the student’s goal?',
    answer: 'The revised census added a line for lodgers so seasonal residents could appear in annual totals, although the report does not say how many were counted.',
    wrongOptions: [
      { text: 'The revised census proved that seasonal residents formed most households in the town.', trap: 'inventing an unsupported result', explanation: 'the report gives no count of lodgers or household proportions.' },
      { text: 'The old form listed lodgers, while the revised form removed them from the annual totals.', trap: 'reversing the documented change', explanation: 'the new line was added to make lodgers visible.' },
      { text: 'The committee added a new line after learning the exact number of seasonal residents.', trap: 'adding an unreported cause', explanation: 'the notes explain the intended effect but provide no count that prompted the revision.' },
    ],
    solution: 'The notes support the added line and the committee’s intended effect, while explicitly withholding a count. The correct choice includes all three points without converting an intention into a measured result.',
    strategy: 'Select the choice that states the revision, its stated purpose, and the limit on what was measured.',
    difficultyEvidence: ['The goal requires combining a procedural change with an intended consequence.', 'The answer must preserve the distinction between making a group countable and reporting its actual size.', 'Close alternatives turn an intended effect into a finding or invent a cause.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'humanities', skill: 'logical-transition', difficulty: 'hard', key: 'B',
    passage: 'A fictional calligrapher’s guide recommends spacing characters evenly in a practice row, because regular gaps make shape differences easier to compare. The guide also notes that finished poems may compress some gaps to preserve a visual rhythm. ____ the practice rule is meant to clarify comparison, not prescribe the appearance of every finished page.',
    stem: 'Which choice completes the text with the most logical transition?',
    answer: 'Accordingly,',
    wrongOptions: [
      { text: 'Likewise,', trap: 'signaling similarity instead of inference', explanation: 'the final sentence draws a conclusion from the guide’s distinction between practice and finished pages.' },
      { text: 'For instance,', trap: 'introducing an example where a conclusion follows', explanation: 'the sentence generalizes the purpose of the rule rather than giving another case.' },
      { text: 'Earlier,', trap: 'imposing a chronology', explanation: 'the sentences distinguish purposes, not events occurring at different times.' },
    ],
    solution: 'The guide distinguishes a practice method from the freedom of finished poems. The final sentence draws the resulting conclusion, so “Accordingly” is the logical transition.',
    strategy: 'Name the relationship between the preceding distinction and the final conclusion before choosing a transition.',
    difficultyEvidence: ['The reader must connect a stated practice rationale to a broader limit on the rule.', 'The options include plausible transitions whose chronology or contrast does not fit the logic.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'science', skill: 'sentence-placement', difficulty: 'very-hard', key: 'A',
    passage: 'A fictional team tested a foldable shade screen on a rooftop. It measured surface temperature at noon and late afternoon, comparing a screen-covered panel with an uncovered one. The covered panel was cooler at both times, but the report says the test lasted only three clear days. The team therefore describes the result as preliminary rather than seasonal.',
    stem: 'Where would the following sentence best be placed? “The team used ‘seasonal’ to mean a pattern that persists across changing weather and sun angles.”',
    answer: 'After the final sentence, where it clarifies the term used in the team’s conclusion.',
    wrongOptions: [
      { text: 'Before the first sentence, where it would define the rooftop setting.', trap: 'placing a definition before its term appears', explanation: 'the sentence defines “seasonal,” a word used only in the conclusion.' },
      { text: 'After the second sentence, where it would explain how the panels were measured.', trap: 'confusing a definition with a method detail', explanation: 'the sentence explains the team’s use of “seasonal,” not the measurement procedure.' },
      { text: 'Between the third and fourth sentences, where it would report another temperature result.', trap: 'misclassifying a definition as data', explanation: 'it gives no additional temperature observation.' },
    ],
    solution: 'The inserted sentence defines a term appearing in the final sentence. Placing it immediately after that conclusion keeps the definition next to its referent and does not interrupt the method or results.',
    strategy: 'Find the exact word being defined, then place the sentence next to the claim that uses it.',
    difficultyEvidence: ['The reader must distinguish setup, measurement, result, and interpretation.', 'The insertion clarifies a scope term rather than adding a method or finding, so placement depends on the conclusion’s wording.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'literature', skill: 'precise-conclusion', difficulty: 'hard', key: 'C',
    passage: 'In a fictional poem, the speaker first describes a landscape as “dim blue,” then erases the color word in a later draft. The final line names only which objects remain visible. The speaker says readers should notice what the scene allows them to see, but the poem never says whether the sky itself changed.',
    stem: 'Which choice best completes the text by emphasizing the meaning of the speaker’s revision?',
    answer: 'The revision shifts attention from naming the sky’s color to noticing what remains visible in the scene.',
    wrongOptions: [
      { text: 'The speaker no longer remembers what color the sky was.', trap: 'turning an editorial choice into a memory failure', explanation: 'the speaker deliberately removes the word and explains what readers should notice instead.' },
      { text: 'The landscape changed color between the two drafts.', trap: 'inferring a change in the scene from a change in wording', explanation: 'the poem explicitly leaves open whether the sky itself changed.' },
      { text: 'Readers should ignore the visible objects and focus only on the sky.', trap: 'reversing the stated emphasis', explanation: 'the speaker asks readers to notice the objects that remain visible.' },
    ],
    solution: 'The speaker replaces a named color with a description of visible objects and explicitly directs readers’ attention to those objects. The poem leaves the sky’s actual color change unresolved, so the completion should describe the effect of the revision rather than invent a change in the landscape.',
    strategy: 'Compare the information the earlier draft names with the focus of the revised line.',
    difficultyEvidence: ['The reader must distinguish a change in the speaker’s wording from a change in the landscape.', 'The speaker’s explanation and the final line both redirect attention toward visible objects, while the poem withholds whether the sky changed.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'humanities', skill: 'notes-synthesis', difficulty: 'hard', key: 'D',
    passage: 'A student is describing a fictional printmaker’s studio. Notes: the worktable is narrow; two lamps are fixed at opposite ends; a movable mirror redirects either lamp; the printmaker says the arrangement lets her inspect raised lines without moving the paper. The student wants to explain how the studio supports close inspection.',
    stem: 'Which choice best uses the notes to accomplish the student’s goal?',
    answer: 'The printmaker can redirect either of the two fixed lamps with a movable mirror, inspecting raised lines while keeping the paper in place.',
    wrongOptions: [
      { text: 'The printmaker moves the paper between two lamps to make every line appear raised.', trap: 'reversing what stays fixed', explanation: 'the notes say the mirror redirects light so the paper need not move.' },
      { text: 'The narrow table prevents the printmaker from examining the paper closely.', trap: 'inventing a limitation contrary to the notes', explanation: 'the lamps and mirror are described as supporting inspection.' },
      { text: 'The studio contains two mirrors that each move one of the lamps.', trap: 'swapping the objects’ roles', explanation: 'there is one movable mirror, and the lamps are fixed.' },
    ],
    solution: 'The notes identify fixed lamps, one movable mirror, and the goal of examining raised lines without moving the paper. The correct choice combines those details without reversing the tools’ roles.',
    strategy: 'Match each object to its stated role before composing the concise summary.',
    difficultyEvidence: ['The reader must combine the lamp arrangement, movable mirror, and inspection goal.', 'The distractors preserve some details but reverse which object moves or how the light is redirected.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'history-social-studies', skill: 'semicolon-and-colon-boundaries', difficulty: 'very-hard', key: 'B',
    passage: 'A fictional records office prepared a notice about a boundary dispute. Its editor wanted the notice to preserve the order of events: first, surveyors marked the eastern line; later, two councils signed separate maps. A final clause identifies which map the office accepted.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “The surveyors marked the eastern line____ later, the two councils signed separate maps____ only the map bearing both seals was accepted.”',
    answer: ';',
    wrongOptions: [
      { text: ',', trap: 'joining independent clauses with a comma splice', explanation: 'each blank would leave two complete clauses joined only by a comma.' },
      { text: '.', trap: 'ending a sentence before a lowercase continuation', explanation: 'both following clauses begin with lowercase words and remain part of one sentence.' },
      { text: ':', trap: 'using a colon before a chronological continuation', explanation: 'the first clause does not introduce the later event as an explanation or list.' },
    ],
    solution: 'Both blanks separate independent clauses: the surveyors marked the line, the councils signed maps, and one map was accepted. A semicolon correctly marks each boundary; a comma would splice clauses, a period would strand the lowercase continuations, and the first colon would not introduce an explanation.',
    strategy: 'Check the grammatical relationship at each boundary and verify that the same punctuation works in both places.',
    difficultyEvidence: ['The reader must identify three independent clauses and check the chosen mark at two separate boundaries.', 'The colon can introduce the final explanatory clause but cannot also introduce the chronological clause after the first blank, so both positions constrain the choice.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'science', skill: 'pronoun-case-and-antecedent', difficulty: 'hard', key: 'D',
    passage: 'A fictional field team tracked the same tagged beetles for two weeks. Each recorder kept a separate log, and the editor identifies Lena as the first to note a mismatch. The summary thanks Lena and one other reviewer for the observation, while noting that the whole team later checked every log.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “The summary thanks Lena and ____ for first identifying the mismatch, although the team later checked every recorder’s log.”',
    answer: 'me',
    wrongOptions: [
      { text: 'I', trap: 'using a subject pronoun in a compound object', explanation: 'the pronoun is part of the object of “thanks,” so the object form is required.' },
      { text: 'myself', trap: 'using a reflexive without a matching subject', explanation: 'the sentence has no first-person subject that could license this reflexive form.' },
      { text: 'mine', trap: 'using a possessive pronoun as a person', explanation: 'the blank names a reviewer rather than identifying something that belongs to the speaker.' },
    ],
    solution: '“Lena and me” are the compound object of “thanks,” so the object pronoun “me” is correct. “I” is a subject form, “myself” lacks a licensing first-person subject, and “mine” is possessive.',
    strategy: 'Remove the named person temporarily and check the remaining pronoun’s role in the sentence.',
    difficultyEvidence: ['The reader must identify a coordinated object and distinguish the person credited with the observation from the team that later checked the logs.', 'The familiar subject, reflexive, and possessive forms are close grammatical distractors but do not fit the object slot.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'humanities', skill: 'subject-verb-agreement', difficulty: 'very-hard', key: 'A',
    passage: 'A fictional language institute published an atlas of regional expressions. The editors included examples from six districts, but the atlas’s introduction explains that each district contributed an equal number of entries. A reviewer wants the sentence to make the atlas, not the editors, the subject of the verb.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “The atlas of regional expressions, together with six district indexes, ____ an equal number of entries from each district.”',
    answer: 'contains',
    wrongOptions: [
      { text: 'contain', trap: 'agreeing with the plural noun inside the phrase', explanation: 'the subject is singular “atlas”; “indexes” is inside an interrupting phrase.' },
      { text: 'have contained', trap: 'changing both agreement and tense', explanation: 'the sentence states what the atlas includes, and its singular subject calls for “contains.”' },
      { text: 'are containing', trap: 'using a plural progressive form', explanation: 'the singular subject requires singular agreement, and the sentence describes the atlas’s contents.' },
    ],
    solution: 'The grammatical subject is the singular noun “atlas.” The phrase “together with six district indexes” does not change its number, so the singular present-tense verb “contains” is correct.',
    strategy: 'Set the interrupting phrase aside and match the verb to the sentence’s true subject.',
    difficultyEvidence: ['The reader must ignore a plural noun in an interrupting phrase and maintain agreement with a singular head noun.', 'The verb form also must match the sentence’s general present-tense description.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'literature', skill: 'verb-tense-sequence', difficulty: 'hard', key: 'C',
    passage: 'In a fictional memoir, the narrator describes finding a postcard years after a family trip. The message records a promise made before the trip ended, while the surrounding paragraph stays in the past tense. The sentence must show that the promise preceded the narrator’s later discovery.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “By the time I found the postcard, my aunt ____ to send it after the trip.”',
    answer: 'had promised',
    wrongOptions: [
      { text: 'promises', trap: 'shifting to present tense', explanation: 'both the promise and discovery belong to the memoir’s past timeline.' },
      { text: 'has promised', trap: 'using present perfect for a completed past sequence', explanation: 'the sentence anchors the discovery in a completed past event.' },
      { text: 'would promise', trap: 'placing the promise after the discovery', explanation: 'the promise occurred before the narrator found the postcard.' },
    ],
    solution: 'The phrase “By the time I found” establishes a past reference point, and the promise occurred earlier still. The past perfect “had promised” marks that earlier event.',
    strategy: 'Order the two past events, then select the tense that marks the earlier one.',
    difficultyEvidence: ['The reader must distinguish the earlier promise from the later discovery in a past narrative.', 'The tempting future-in-the-past form reverses the event order implied by the sentence.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'history-social-studies', skill: 'modifier-placement', difficulty: 'very-hard', key: 'A',
    passage: 'At an invented excavation in the Alen valley, a mapping assistant records where pottery fragments appear before the team lifts them from a burial mound. The site guide explains that the grid preserves each object’s position, even after the soil layer is removed.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “Before lifting any objects from the mound, ____ recorded each position on a grid.”',
    answer: 'the mapping assistant',
    wrongOptions: [
      { text: 'the pottery fragments', trap: 'making the objects perform the recording', explanation: 'the fragments are recorded on the grid; they do not record their own positions.' },
      { text: 'the grid was', trap: 'making the recording tool perform the action', explanation: 'the grid stores positions, while a person records them.' },
      { text: 'the burial mound', trap: 'attaching the modifier to the place being mapped', explanation: 'the mound is the location, not the assistant who records each object.' },
    ],
    solution: 'The introductory phrase “Before lifting any objects from the mound” must modify the person who performs the recording. “The mapping assistant” can lift and record; the fragments, grid, and mound cannot perform that action.',
    strategy: 'Identify the actor named by the introductory phrase, then make that actor the subject of the main clause.',
    difficultyEvidence: ['The reader must attach the opening phrase to the person who records before excavation, not to an object or location.', 'Several nouns from the context can fill the subject slot grammatically, but only the assistant can perform both actions.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'science', skill: 'parallel-structure', difficulty: 'very-hard', key: 'D',
    passage: 'A fictional astronomy club compared three ways of recording meteor observations. Its handbook asks members to note the time, describe the apparent direction, and record whether clouds blocked the view. The club’s review sheet is designed to make the three requests parallel in grammatical form.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “The handbook asks each observer to note the time, to describe the direction, and ____ whether clouds blocked the view.”',
    answer: 'to record',
    wrongOptions: [
      { text: 'recording', trap: 'shifting from infinitives to a gerund', explanation: 'the first two actions use the infinitive form “to” plus a verb.' },
      { text: 'the recording of', trap: 'turning an action into a noun phrase', explanation: 'the list calls for a parallel action, not a noun phrase.' },
      { text: 'records', trap: 'changing to a finite verb', explanation: 'the blank is coordinated with two infinitives governed by “asks.”' },
    ],
    solution: 'The list begins “to note” and “to describe,” so the third coordinated action should use the same infinitive form: “to record.”',
    strategy: 'Compare the grammatical forms of the coordinated actions and continue the established pattern.',
    difficultyEvidence: ['The reader must recognize three parallel actions governed by the same request.', 'The intervening nouns and clause after the blank make it easy to mistake the third item for a separate finite clause.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'literature', skill: 'punctuation-with-appositive', difficulty: 'hard', key: 'B',
    passage: 'A fictional editor prepared a note about a playwright’s final draft. The note identifies the draft as the only version submitted before opening night and then explains that it contains a rewritten ending. The sentence needs punctuation that clearly sets off the added identification.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “The final draft____ which was the only version submitted before opening night, contains a rewritten ending.”',
    answer: ',',
    wrongOptions: [
      { text: ';', trap: 'separating a dependent clause as a sentence', explanation: 'the “which” clause is a modifier, not an independent clause that can follow a semicolon.' },
      { text: ':', trap: 'using a colon before a relative clause', explanation: 'the clause beginning with “which” modifies the draft rather than explaining a complete preceding statement.' },
      { text: '—', trap: 'opening a dash parenthetical without closing it', explanation: 'the sentence closes the descriptive clause with a comma, not a matching dash.' },
    ],
    solution: 'The clause beginning with “which” adds a nonessential description of the final draft, so it should be set off with a comma. The sentence then resumes its main verb, “contains.”',
    strategy: 'Identify whether the clause after the blank is independent or modifies the noun immediately before it.',
    difficultyEvidence: ['The reader must distinguish a nonessential relative clause from an independent clause and preserve the sentence’s main subject and verb.', 'The following comma closes the modifier, constraining the opening punctuation and ruling out an unmatched dash.'],
  },
];

export const EXAM_12_RW_MODULE_1: readonly ReadingWritingMultipleChoiceQuestion[] = Object.freeze(
  MODULE_1_DRAFTS.map((draft, index) => item(index + 1, draft)),
);
