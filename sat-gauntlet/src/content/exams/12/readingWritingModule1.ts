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
    passage: 'Fictional historian Mara cites an 1831 circular announcing a new system for sorting court appeals. Brant finds the same category labels in a clerk’s notebook filed in an 1828 account book. The book was used for several years, however, and its appeal pages carry no dates; an inventory stamp dates the cover but not individual entries. The circular names the court office as adopter but says nothing about who devised the categories.',
    stem: 'How does Brant’s evidence most directly qualify Mara’s claim?',
    answer: 'The notebook offers an apparent earlier record, but its undated pages cannot establish when the labels were entered or who introduced them.',
    wrongOptions: [
      { text: 'It proves the clerk introduced the categories before court officials adopted them, though the notebook does not say where the labels originated.', trap: 'confusing a book’s cover date with an entry date and authorship', explanation: 'the appeal pages are undated, and recording the labels does not identify who proposed them.' },
      { text: 'It confirms court officials first used the labels in 1831, since a cover date cannot establish when undated pages were written.', trap: 'treating the circular’s date as proof of first use', explanation: 'the notebook’s cover is dated 1828, but its appeal pages are undated, so the sources cannot establish when the categories first appeared.' },
      { text: 'It shows that every court office used the categories before 1831 because the labels appear in a clerk’s private account book.', trap: 'generalizing one undated record across offices', explanation: 'the notebook pages are undated and do not describe use in any other office.' },
    ],
    solution: 'The book’s cover belongs to 1828, but the appeal pages are undated and the book remained in use for several years. The notebook therefore offers a possible earlier trace without proving the labels predate the 1831 circular. Neither the notebook nor the circular identifies their inventor.',
    strategy: 'Separate the date of a container from the date of an undated entry, then check whether either source names an originator.',
    difficultyEvidence: ['The reader must distinguish the account book’s cover date from the dates of entries written inside it.', 'The notebook may complicate the circular’s chronology, but its undated pages cannot establish prior use.', 'The circular names an adopting office rather than an inventor, so authorship remains open.'],
  },
  {
    domain: 'craft-and-structure', subject: 'humanities', skill: 'function-of-sentence', difficulty: 'hard', key: 'C',
    passage: 'In a fictional essay about translating work songs, Mera argues that a version should preserve a repeated refrain even when doing so makes one line less idiomatic. She notes that a fixed refrain lets readers hear how each verse changes its speaker, so the translation gives up local fluency to make shifts in voice easier to notice.',
    stem: 'What is the function of the second sentence in the text?',
    answer: 'It explains why Mera keeps the refrain: its recurring form lets readers hear how each verse shifts speakers despite less idiomatic lines.',
    wrongOptions: [
      { text: 'It introduces a second translator who rejects Mera’s method and argues that each line should sound idiomatic on its own.', trap: 'inventing a counterargument', explanation: 'only Mera’s reasoning appears; no other translator or competing principle is introduced.' },
      { text: 'It says the source songs contain no repeated phrases, so the translation needs to create a refrain that the originals lack.', trap: 'reversing the premise', explanation: 'the sentence treats the refrain as repeated and explains why to retain it.' },
      { text: 'It retracts the first sentence’s recommendation, because admitting reduced fluency means the refrain should be removed from the translation.', trap: 'mistaking a cost for a reversal', explanation: 'the sentence acknowledges a cost but still gives a reason for Mera’s choice.' },
    ],
    solution: 'Mera first states the translation choice, then explains its benefit: a stable refrain makes changes in speaker more audible. The sentence supports the recommendation while acknowledging a tradeoff.',
    strategy: 'Connect the second sentence’s stated effect to the choice introduced in the first.',
    difficultyEvidence: ['The reader must separate the admitted cost of less idiomatic wording from the argument for retaining the refrain.', 'The sentence explains a rhetorical benefit without claiming the choice has no drawback.'],
  },
  {
    domain: 'craft-and-structure', subject: 'literature', skill: 'layered-inference', difficulty: 'very-hard', key: 'D',
    passage: 'After a fictional chess match, Elin places a diagram of her opponent’s king-side defense on the main page of her analysis. She moves a rook capture she never played into a footnote and leaves the final score outside the diagram. In a later note, she records the opponent’s two defensive moves before listing her own available tactics.',
    stem: 'What does Elin’s choice most strongly suggest?',
    answer: 'She wants the analysis to document decisions that shaped later options, without claiming a result.',
    wrongOptions: [
      { text: 'She believes the unplayed rook capture would have decided the match and should anchor the written account.', trap: 'overstating the importance of an unplayed tactic', explanation: 'Elin moves the capture to a footnote and gives the opponent’s defensive sequence the main diagram; the passage never evaluates the capture.' },
      { text: 'She wants the coach to record only the final score, since the score sheet already accounts for each choice.', trap: 'ignoring the selected position', explanation: 'she gives the final score less prominence and foregrounds the decisions that shaped the play.' },
      { text: 'She thinks the opponent’s defense made winning impossible, so the coach should focus on how the game ended.', trap: 'overstating the defensive effect', explanation: 'the passage says the defense explains the game but does not say no winning move existed or that a win was impossible.' },
    ],
    solution: 'Elin gives the opponent’s defensive sequence the main diagram and relegates her own unplayed capture to a footnote, while omitting the final score from the diagram. These choices suggest a focus on decisions and their effects; the passage does not say whether the capture would have won.',
    strategy: 'Compare what Elin foregrounds, what she moves to a footnote, and what she omits from the diagram.',
    difficultyEvidence: ['The reader must combine three editorial choices rather than rely on a stated explanation of the game.', 'Elin gives the unplayed capture less space than the opponent’s defense, but the passage does not evaluate its strength or outcome.', 'The omitted score and sequence of defensive moves point to an interest in decision structure, not simply outcome.'],
  },
  {
    domain: 'craft-and-structure', subject: 'history-social-studies', skill: 'text-structure', difficulty: 'hard', key: 'A',
    passage: 'A fictional historian first summarizes a governor’s claim that a common calendar began as a central reform. She then cites a village almanac, prepared six years earlier, that uses the same month divisions. The closing paragraph notes that the almanac could reflect a system adopted from elsewhere; its date alone does not show whether the governor knew of it.',
    stem: 'What is the role of the closing paragraph?',
    answer: 'It limits the almanac’s evidentiary force: its earlier date challenges the reform chronology but does not establish the calendar’s origin or the governor’s knowledge.',
    wrongOptions: [
      { text: 'It proves that the governor copied this calendar directly from the village almanac and knew of it before the reform.', trap: 'turning an earlier example into a direct source', explanation: 'the paragraph says the almanac may reflect another source and gives no evidence of contact or knowledge.' },
      { text: 'It shows that the village calendar was created after the reform, because the closing qualification reverses the stated six-year difference.', trap: 'reversing the dated records', explanation: 'the almanac predates the reform by six years.' },
      { text: 'It redirects the essay from calendar origins to the seasonal weather patterns that made villagers choose those month divisions.', trap: 'reading “calendar” as a new subject', explanation: 'the paragraph remains focused on the origin and interpretation of the month divisions.' },
    ],
    solution: 'The almanac shows that the same divisions were in use before the governor’s reform, but the closing paragraph warns that earlier use does not establish where the system began or whether the governor knew of that almanac.',
    strategy: 'Separate evidence of earlier use from evidence that one source directly caused another.',
    difficultyEvidence: ['The reader must combine the almanac’s earlier date with the governor’s later claim.', 'An earlier example challenges a simple origin story but does not prove direct borrowing or knowledge.', 'The closing paragraph qualifies the chronology rather than overturning either record.'],
  },
  {
    domain: 'craft-and-structure', subject: 'science', skill: 'compare-author-claims', difficulty: 'very-hard', key: 'C',
    passage: 'Two fictional biology teams debate whether a cave lizard is nocturnal. Team One applies that label because motion cameras recorded the lizards after sunset on four nights. Team Two accepts those sightings but notes that the cameras ran only from dusk to midnight; a separate daytime survey found moving lizards in three cave chambers. Team One’s report classifies species by peak activity, while Team Two asks for continuous coverage before using that label.',
    stem: 'How does Team Two’s claim relate to Team One’s?',
    answer: 'It accepts the nighttime sightings but argues that they do not establish when the lizards are most active across a full day.',
    wrongOptions: [
      { text: 'It denies the four reported night sightings, arguing that the cameras’ dusk-only schedule and infrared lamps could have disturbed the animals before activity began.', trap: 'rejecting an accepted observation and inventing a cause', explanation: 'Team Two accepts the sightings, and the passage gives no evidence that camera lights altered the lizards’ behavior.' },
      { text: 'It concludes lizards are diurnal because a daytime survey found movement in three cave chambers, even though it covered only one part of the day.', trap: 'treating activity during one period as proof of peak activity', explanation: 'daytime movement does not establish that the lizards are most active during the day.' },
      { text: 'It claims neither survey establishes any time when the lizards move, despite the recorded night sightings and the separate daytime counts.', trap: 'overstating the evidence limit', explanation: 'the teams agree that the lizards were active at night, and the second survey also records daytime movement.' },
    ],
    solution: 'Both teams accept the night sightings. However, the first cameras operated only from dusk to midnight, the second survey found daytime movement, and the report defines “nocturnal” by peak activity. Together, those limits show night activity without establishing the lizards’ most active period.',
    strategy: 'Compare the observation window with the report’s definition, then account for the separate daytime evidence.',
    difficultyEvidence: ['The reader must combine the camera schedule, daytime survey, and report’s definition of nocturnal.', 'Night sightings establish activity after sunset but cannot by themselves identify a daily peak.', 'The answer accepts the observation both teams share while preserving uncertainty about classification.'],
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
    answer: 'To contrast a practical invoice label with Olven’s claim that opening the book shapes a reader’s experience of its design.',
    wrongOptions: [
      { text: 'To prove guild members opposed decorative endpapers, reading a practical invoice label as evidence that binders resisted ornament.', trap: 'treating a category as evidence of disagreement', explanation: 'the invoices classify the work but do not record anyone’s opinion about decoration.' },
      { text: 'To show that glue and edge dye cost more than the paper, even though the invoice groups all three materials together.', trap: 'inventing a price comparison', explanation: 'the passage lists the materials in one category but gives no prices.' },
      { text: 'To establish that binders attached the endpapers only after the rest of the book was fully assembled.', trap: 'misreading a bookkeeping label as chronology', explanation: '“finish work” is an invoice category and does not establish when the papers were attached.' },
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
      { text: 'High oxygen permanently increases cell counts in every culture, because the early advantage remains after the later measurements.', trap: 'generalizing an early result across time and conditions', explanation: 'the counts were similar by twelve hours, so the early difference did not remain.' },
      { text: 'The cultures consumed more sugar at high oxygen, which caused early growth and kept high-oxygen counts ahead at twelve hours despite similar measured totals.', trap: 'inventing an unmeasured mechanism', explanation: 'the team did not measure sugar use or establish a cause, and the counts were similar by twelve hours.' },
      { text: 'The later counts prove oxygen had no association with cell growth at either time point or in any culture.', trap: 'ignoring the earlier comparison', explanation: 'the four-hour counts differed, even though the twelve-hour counts converged.' },
    ],
    solution: 'The study reports more cells in high-oxygen cultures at four hours and similar counts at twelve hours. Since it did not measure sugar use or track individual cells, it cannot determine why the difference narrowed or claim a lasting advantage.',
    strategy: 'Compare the two measurement times and avoid assigning a cause the study did not measure.',
    difficultyEvidence: ['The reader must reconcile an early difference with a later convergence rather than select only one time point.', 'The study omits measurements that could explain the change and cannot support a permanent effect.', 'The distractors extend an early association into a mechanism, a universal claim, or a denial of the observed difference.'],
  },
  {
    domain: 'information-and-ideas', subject: 'history-social-studies', skill: 'scope-of-evidence', difficulty: 'very-hard', key: 'A',
    passage: 'A fictional archive added Saturday hours at two branches. During the first eight weeks, Saturday visits rose at both; weekday visits fell by a similar amount at the northern branch but were not tallied at the southern branch. The north branch also installed a new finding-aid display that week, while the south branch changed hours only. The report compares weekly counts with the prior eight weeks, a period with different daylight hours.',
    stem: 'Which conclusion is best supported by the passage?',
    answer: 'Saturday counts rose at both branches, but the evidence does not establish that added hours increased total use or caused the change.',
    wrongOptions: [
      { text: 'Total weekly visits rose at both branches, showing that Saturday access added use rather than shifting visits from weekdays in either branch.', trap: 'treating a partial count as total use', explanation: 'weekday visits were not tallied at the southern branch, and Saturday counts alone cannot establish total weekly use.' },
      { text: 'The finding-aid display increased visits in the north, while the southern branch had no change after hours were extended.', trap: 'assigning causes and results not isolated in the record', explanation: 'the report gives neither a causal comparison for the display nor a claim that southern visits were unchanged.' },
      { text: 'The Saturday schedule brought new visitors to both branches despite the different daylight hours in the comparison periods.', trap: 'assuming new visitors and a causal effect', explanation: 'the counts do not distinguish new visitors from returning ones or isolate hours from other changes.' },
    ],
    solution: 'Saturday counts increased after the schedule change at both branches. However, the southern branch lacks weekday totals, the northern branch added a display, and the comparison periods had different daylight hours; the report therefore cannot show a total-use increase or isolate the schedule as the cause.',
    strategy: 'Compare the measured window with the claim, then account for concurrent changes and unequal comparison periods.',
    difficultyEvidence: ['The reader must distinguish Saturday visits from total weekly visits, especially because weekday counts are missing for one branch.', 'The display changed at only one branch, while unequal daylight limits a simple before-and-after comparison at both.', 'The strongest conclusion is about the observed Saturday counts; neither new visitors nor a causal schedule effect is measured.'],
  },
  {
    domain: 'information-and-ideas', subject: 'literature', skill: 'character-inference', difficulty: 'hard', key: 'D',
    passage: 'In a fictional chamber rehearsal, Sela is offered the conductor’s raised platform for a run-through. She declines and shifts her music stand until she can see the percussionist. Before the strings enter, she asks the conductor to repeat a cue; after the ensemble stops, she marks the delayed entrance rather than the solo passage.',
    stem: 'Which inference about Sela is best supported by the passage?',
    answer: 'She is more concerned with tracking ensemble cues than occupying a prominent position or making her solo the center of attention.',
    wrongOptions: [
      { text: 'She is uncomfortable taking a visible role and wants to avoid performing before the ensemble, even when the part is familiar.', trap: 'treating a declined position as fear of performance', explanation: 'she declines the platform but continues participating and asks for a cue.' },
      { text: 'She believes the string entrance should be removed because the percussion cue arrived late, even though she only marks the delay.', trap: 'turning a timing note into a proposed change', explanation: 'she marks the delayed entrance but does not recommend removing the strings.' },
      { text: 'She wants to lead from the platform once the percussionist sees her clearly, using visibility to direct the ensemble.', trap: 'assuming visibility is her goal', explanation: 'she declines the platform and moves her stand to see the percussionist herself.' },
    ],
    solution: 'Sela turns down the elevated position, adjusts her stand to see the percussionist, asks for a cue before the strings enter, and marks an ensemble timing issue. These actions point to attention to coordination rather than prominence or a solo feature.',
    strategy: 'Combine the position Sela declines with the cues she chooses to monitor and record.',
    difficultyEvidence: ['The reader must interpret both Sela’s refusal of the prominent platform and her deliberate adjustment of the stand.', 'Her request for a cue and her note about the delayed entrance concern ensemble coordination, not her solo.', 'The passage never states that she fears performing or wants the platform, so those alternatives overread one action.'],
  },
  {
    domain: 'information-and-ideas', subject: 'humanities', skill: 'central-idea', difficulty: 'hard', key: 'C',
    passage: 'An invented linguist compares two editions of a dictionary entry for the word “home.” One gives a compact definition; the other adds examples in which speakers use the word for a place, a person, or a familiar routine. The linguist argues that a definition remains useful, but examples reveal how context can shift a word’s meaning.',
    stem: 'Which choice best states the central idea of the text?',
    answer: 'A concise definition can orient readers, while varied examples show how a word’s meaning changes with use.',
    wrongOptions: [
      { text: 'Examples make compact definitions unnecessary in every dictionary, because readers can infer a word’s meaning from use without a concise guide.', trap: 'turning a qualification into a rejection', explanation: 'the linguist says a definition remains useful.' },
      { text: 'The word “home” has one fixed meaning across all speakers, so editors need not distinguish personal or routine uses.', trap: 'ignoring the contrasting examples', explanation: 'the examples show the word used for several different things.' },
      { text: 'A dictionary should list routines but omit places and people, since only routines depend on a speaker’s context.', trap: 'selecting one example category as a rule', explanation: 'the passage gives place, person, and routine as examples of varied use.' },
    ],
    solution: 'The first edition’s compact definition is described as useful, while the second edition’s varied examples show contextual shifts in meaning. The central idea preserves both points instead of treating examples as a replacement for definitions.',
    strategy: 'Compare what each edition contributes, then state the relationship the linguist draws between definition and example.',
    difficultyEvidence: ['The reader must compare two editorial approaches and retain the linguist’s qualified view of each.', 'The examples span distinct uses, while the passage explicitly rejects the idea that definitions are useless.'],
  },
  {
    domain: 'information-and-ideas', subject: 'science', skill: 'causal-limitation', difficulty: 'very-hard', key: 'A',
    passage: 'In a fictional field survey, researchers found more lichen patches on north-facing stone walls than on south-facing ones. North-facing walls were also older on average, and the survey measured shade only on the day of observation. The researchers suggest that lower sun exposure may help lichen persist but say wall age and seasonal shade remain possible explanations.',
    stem: 'Which statement best describes the evidence’s limitation?',
    answer: 'The survey shows an association but cannot separate sun exposure from wall age or seasonal shade.',
    wrongOptions: [
      { text: 'The survey proves that north-facing walls cause lichen to grow more often there, regardless of their age or seasonal shade.', trap: 'turning association into causation', explanation: 'wall age and shade varied with orientation and were not controlled.' },
      { text: 'It denies that the survey could locate the counted lichen on the walls it compared.', trap: 'denying the reported observation', explanation: 'the researchers counted more patches on north-facing walls.' },
      { text: 'It rules out seasonal shade as an explanation despite measuring shade on just one day.', trap: 'treating an unmeasured factor as ruled out', explanation: 'seasonal shade was not measured over time.' },
    ],
    solution: 'The survey reports more patches on north-facing walls, but those walls were older and shade was measured only once. It therefore cannot isolate orientation from the other possible explanations.',
    strategy: 'Identify the measured association and the uncontrolled variables that could account for it.',
    difficultyEvidence: ['The reader must distinguish one observed association from the causal explanation proposed for it.', 'Two confounds—wall age and seasonal shade—remain unresolved by the design.', 'The distractors either reject an observed count or treat missing measurements as proof of no effect.'],
  },
  {
    domain: 'information-and-ideas', subject: 'history-social-studies', skill: 'chronology-and-evidence', difficulty: 'very-hard', key: 'B',
    passage: 'A fictional textile guild’s wage book records that journeymen’s monthly pay rose after three workshops adopted a shorter week. A separate hiring book shows more apprentices joined during the same quarter. Neither book records hours worked or output per worker, and the surviving entries cover only the guild’s largest workshop.',
    stem: 'Which conclusion is best supported by the records?',
    answer: 'Pay rose after some workshops shortened the week, but the surviving books do not isolate a cause or establish a guildwide effect.',
    wrongOptions: [
      { text: 'The shorter week raised pay in every surviving guild workshop by reducing hours, a direct causal effect those wage records confirm for workers.', trap: 'claiming a cause and measure absent from the records', explanation: 'the books do not record hours or isolate the schedule as the reason for higher pay.' },
      { text: 'Apprentices earned more than journeymen after the schedule changed, although the hiring book records entries rather than individual pay.', trap: 'confusing hiring totals with wages', explanation: 'the hiring book records entries, not apprentice pay.' },
      { text: 'Pay rose before any workshop shortened its week, while later wage entries merely documented an increase already underway.', trap: 'reversing the recorded chronology', explanation: 'the wage increase is recorded after the schedule change.' },
    ],
    solution: 'The wage book places the increase after the shorter week was adopted in some workshops, and the hiring book records more apprentices in the same quarter. Because hours and output were not measured and only the largest workshop’s entries survive, the records cannot isolate cause or establish a guildwide result.',
    strategy: 'Combine the two timelines, then check whether the records measure the variables needed for a causal or broad claim.',
    difficultyEvidence: ['The reader must integrate the wage and hiring records without treating their timing as proof of cause.', 'Missing hours and output prevent a productivity explanation, while the surviving coverage limits generalization.', 'The close distractors confuse a headcount with wages or reverse the documented order.'],
  },
  {
    domain: 'information-and-ideas', subject: 'literature', skill: 'layered-inference', difficulty: 'very-hard', key: 'D',
    passage: 'In a fictional winter scene, Mara leaves a bowl of water outside an unused garden shed each morning. When her brother asks whether she has adopted the stray cat, she says she has never seen it near enough to know its markings. On mornings with no tracks, she still refills the bowl; she never calls the cat by a name.',
    stem: 'Which inference about Mara is best supported by the passage?',
    answer: 'She maintains the water bowl without claiming the cat or describing its visits as familiar or routine.',
    wrongOptions: [
      { text: 'She has adopted the cat and is keeping it hidden from her brother until the animal becomes familiar with the shed.', trap: 'treating a question as a confirmed event', explanation: 'Mara says she has not seen the cat close enough to identify it.' },
      { text: 'She expects the cat at the shed each morning and thinks leaving water there will make its visits more predictable.', trap: 'turning care into a prediction', explanation: 'she refills the bowl even when there are no tracks.' },
      { text: 'She wants her brother to take charge of feeding, while she avoids accepting responsibility for the animal’s care.', trap: 'assigning a request she never makes', explanation: 'Mara continues the task herself and does not ask her brother to do it.' },
    ],
    solution: 'Mara keeps refilling the water, including when no tracks appear, which supports an ongoing act of care. Yet she says she does not know the cat closely enough to identify it and does not call it hers, so ownership and future visits remain unestablished.',
    strategy: 'Combine Mara’s repeated action with what she explicitly says she does not know.',
    difficultyEvidence: ['The inference must account for sustained care even when there is no sign the cat came by.', 'Mara’s stated uncertainty and refusal to name the animal limit claims about ownership or relationship.', 'The distractors turn helpful behavior into an unsupported prediction or adoption.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'history-social-studies', skill: 'notes-synthesis', difficulty: 'very-hard', key: 'C',
    passage: 'A student is writing about a fictional census reform. Notes: the old form listed household heads only; the revised form added a line for lodgers; the committee said the change would make seasonal residents visible in annual totals; the surviving report gives no count of how many lodgers were added. The student wants to explain both the revision and its intended effect.',
    stem: 'Which choice best accomplishes the student’s goal?',
    answer: 'The new form added a line for lodgers, aiming to include seasonal residents without reporting their total.',
    wrongOptions: [
      { text: 'The revised census proved that seasonal residents formed most households in the town, though its added line changed only their classification.', trap: 'inventing an unsupported result', explanation: 'the report gives no count of lodgers or household proportions.' },
      { text: 'The old form listed lodgers, while the revised form removed them from annual totals to avoid counting the same household twice.', trap: 'reversing the documented change', explanation: 'the new line was added to make lodgers visible.' },
      { text: 'The committee added a new line after learning the exact number of seasonal residents, then revised its totals to show their share of households.', trap: 'adding an unreported cause', explanation: 'the notes explain the intended effect but provide no count or household share that prompted the revision.' },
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
    domain: 'expression-of-ideas', subject: 'science', skill: 'sentence-placement', difficulty: 'hard', key: 'A',
    passage: 'A fictional lab compared two transcripts of the same oral history. In one version, punctuation determined where readers paused; in the other, line breaks followed the speakers’ breaths. Readers rated the breath-based version easier to follow. They also misidentified more changes of speaker in that version. The team next compares the two results, then plots them separately.',
    stem: 'Where would the following sentence best be placed? “Only after both results are available, but before comparing them, the team notes that one measure cannot substitute for the other.”',
    answer: 'Between the second result and the comparison sentence; both results exist there, and the comparison has not begun.',
    wrongOptions: [
      { text: 'Before the opening sentence; the team can state its reporting rule before introducing either transcript format.', trap: 'placing the note before its stated time', explanation: 'the inserted sentence says the note comes only after both results are available.' },
      { text: 'After the easier-reading result but before the speaker-error result; the first score is enough to establish that rule.', trap: 'treating one available result as both', explanation: 'the sentence explicitly requires both results to be available, and the second has not yet been reported.' },
      { text: 'After the comparison and plotting sentence; the note can summarize the chart once both results are shown.', trap: 'ignoring the sentence’s time limit', explanation: 'the inserted sentence must come before the team compares the results, while this position is after that comparison.' },
    ],
    solution: 'The inserted sentence supplies two explicit time limits: both results must already be available, and the team must not yet have compared them. Only the gap after the speaker-error result and before the next sentence satisfies both limits.',
    strategy: 'Use each temporal phrase as a boundary: locate the point after both measurements and before their comparison.',
    difficultyEvidence: ['The placement must satisfy two separate temporal limits rather than merely follow both antecedents.', 'The position after the first result fails because the speaker-error measure has not been reported; positions after the comparison fail the second limit.', 'The sentence’s word “only” narrows the valid gap to one point in the sequence.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'literature', skill: 'precise-conclusion', difficulty: 'hard', key: 'C',
    passage: 'In a fictional poem, the speaker first describes a landscape as “dim blue,” then erases the color word in a later draft. The final line names only which objects remain visible. The speaker says readers should notice what the scene allows them to see, but the poem never says whether the sky itself changed.',
    stem: 'Which choice best completes the text by emphasizing the meaning of the speaker’s revision?',
    answer: 'The revision shifts from naming the sky’s color toward noticing which objects remain visible, not asserting that the landscape changed.',
    wrongOptions: [
      { text: 'The speaker no longer recalls the sky’s color and replaces an accurate observation with a later description from memory after the revision.', trap: 'turning an editorial choice into a memory failure', explanation: 'the speaker deliberately removes the word and explains what readers should notice instead.' },
      { text: 'The landscape changed color between drafts, so the speaker removes the earlier phrase to match the changed view.', trap: 'inferring a change in the scene from a change in wording', explanation: 'the poem explicitly leaves open whether the sky itself changed.' },
      { text: 'Readers should ignore the visible objects and focus on the sky’s original color, as the first draft does.', trap: 'reversing the stated emphasis', explanation: 'the speaker asks readers to notice the objects that remain visible.' },
    ],
    solution: 'The speaker replaces a named color with a description of visible objects and explicitly directs readers’ attention to those objects. The poem leaves the sky’s actual color change unresolved, so the completion should describe the effect of the revision rather than invent a change in the landscape.',
    strategy: 'Compare the information the earlier draft names with the focus of the revised line.',
    difficultyEvidence: ['The reader must distinguish a change in the speaker’s wording from a change in the landscape.', 'The speaker’s explanation and the final line both redirect attention toward visible objects, while the poem withholds whether the sky changed.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'humanities', skill: 'notes-synthesis', difficulty: 'hard', key: 'D',
    passage: 'A student is describing a fictional printmaker’s studio. Notes: the worktable is narrow; two lamps are fixed at opposite ends; a movable mirror redirects either lamp; the printmaker says the arrangement lets her inspect raised lines without moving the paper. The student wants to explain how the studio supports close inspection.',
    stem: 'Which choice best uses the notes to accomplish the student’s goal?',
    answer: 'A movable mirror directs either fixed lamp’s light so the printmaker can inspect raised lines closely without moving the paper.',
    wrongOptions: [
      { text: 'The printmaker moves the paper between two fixed lamps to make each line appear raised, testing whether position changes the shallow relief.', trap: 'reversing what stays fixed', explanation: 'the notes say the mirror redirects light so the paper need not move.' },
      { text: 'The narrow worktable limits close inspection of raised lines, leaving the printmaker to study them from farther away.', trap: 'inventing a limitation contrary to the notes', explanation: 'the lamps and mirror are described as supporting inspection.' },
      { text: 'The studio has two mirrors, one at each end, so each redirects a fixed lamp toward the paper for close inspection.', trap: 'swapping the objects’ roles', explanation: 'there is one movable mirror, and the lamps are fixed.' },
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
    passage: 'A fictional language institute publishes an atlas of regional expressions with six district indexes. Editors give each index examples from every district and add margin notes after the main lists are printed. The institute’s style guide distinguishes the book’s entries from annotations added during copy editing.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “Although the district indexes accompany it, the atlas, together with six regional appendices, ____ one entry per district, while the margin notes ____ forms omitted from the main lists.”',
    answer: 'contains … record',
    wrongOptions: [
      { text: 'contain … record', trap: 'matching the first verb to the nearby plural phrase', explanation: 'the first subject is singular “atlas,” while plural “margin notes” correctly takes “record.”' },
      { text: 'contains … records', trap: 'using a singular verb with the plural subject in the second clause', explanation: '“atlas contains” is correct, but plural “margin notes” requires “record.”' },
      { text: 'contained … record', trap: 'shifting the first clause out of the present description', explanation: 'the atlas is described as it currently appears, so “contains” is required; the separate plural subject takes “record.”' },
    ],
    solution: 'The main clause’s subject is singular “atlas,” despite the intervening plural indexes and appendices, so it takes “contains.” In the second clause, plural “margin notes” takes “record.” The sentence requires two separate agreement decisions.',
    strategy: 'Find the head subject in each clause separately, then match each verb to that subject.',
    difficultyEvidence: ['The reader must distinguish the singular head “atlas” from plural nouns in its interrupting phrase.', 'A second clause reverses the number relationship: plural “margin notes” requires “record.”', 'The correct pair must preserve present-tense description while satisfying agreement independently in both clauses.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'literature', skill: 'verb-tense-sequence', difficulty: 'very-hard', key: 'C',
    passage: 'A fictional museum devoted to a novelist’s papers plans an exhibition next month. Its schedule requires every projection test to be complete before visitors arrive. The maintenance log already records one restart of the west projector last week; the opening checklist still requires two full tests of every unit.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “By the time the exhibition opens, the technicians ____ every projector twice, although the log shows that the west unit ____ once last week.”',
    answer: 'will have tested … restarted',
    wrongOptions: [
      { text: 'tested … had restarted', trap: 'placing both events in a completed past timeline', explanation: 'the tests must be finished by a future opening, while the restart occurred at a specific past time.' },
      { text: 'will test … has restarted', trap: 'using simple future for a required completed result and present perfect with a finished-time marker', explanation: 'the checklist requires completed tests by opening, and “last week” calls for simple past.' },
      { text: 'have tested … would restart', trap: 'mixing a present reference with a conditional past form', explanation: 'the opening is in the future and the restart is a completed event last week.' },
    ],
    solution: 'The tests must be complete by a future opening, so “will have tested” marks completion before that future reference point. The restart is tied to the finished time “last week,” which requires simple past “restarted,” not present or past perfect.',
    strategy: 'Anchor each clause to its own time marker, then distinguish completion before a future event from a finished past event.',
    difficultyEvidence: ['The reader must place the projector tests before a future opening and select a form that marks completion by then.', 'The second clause has its own explicit past marker, “last week,” requiring a different tense in the same sentence.', 'Each clause’s tense must be evaluated independently; carrying the future or perfect form across the conjunction produces a mismatch.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'history-social-studies', skill: 'modifier-placement', difficulty: 'hard', key: 'A',
    passage: 'At an invented excavation in the Alen valley, a mapping assistant records each fragment’s location on a grid before it is moved. A conservator, meanwhile, labels the fragments with tray numbers, and the site director checks the completed map against the excavation plan. The grid preserves where each object was found after its soil layer is removed.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “Using the grid to preserve each fragment’s original position, ____ marked its location before the conservator assigned a tray number.”',
    answer: 'the mapping assistant',
    wrongOptions: [
      { text: 'the conservator', trap: 'confusing the labeling task with the mapping task', explanation: 'the conservator assigns tray numbers; the mapping assistant uses the grid to record locations.' },
      { text: 'the grid itself', trap: 'making the recording tool perform the action', explanation: 'the grid preserves the locations but does not mark them without an actor.' },
      { text: 'the excavation plan', trap: 'attaching the opening phrase to the document being checked', explanation: 'the director checks the plan against the map; the plan does not record the fragments.' },
    ],
    solution: 'The opening phrase describes using the grid to mark locations. The mapping assistant performs that task, while the conservator labels trays and the director checks the map later; the grid and plan are tools or records, not actors. The main clause must therefore begin with “the mapping assistant.”',
    strategy: 'Identify who performs the grid task, then attach the opening modifier to that same person rather than to another role or record.',
    difficultyEvidence: ['The modifier must attach to the person using the grid, not simply any person mentioned in the excavation.', 'The passage assigns different tasks to the assistant, conservator, and director, so role details resolve the human distractor.', 'The grid and excavation plan are plausible nearby subjects but cannot perform the verb “marked.”'],
  },
  {
    domain: 'standard-english-conventions', subject: 'science', skill: 'parallel-structure', difficulty: 'very-hard', key: 'D',
    passage: 'A fictional astronomy club’s field form includes spaces for a meteor’s appearance time, estimated path, and weather conditions. During training, experienced members compare notes to decide whether clouds obscured the end of a recorded path. Editors are revising the handbook so that observers understand which checks the form requires.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “The handbook asks observers not only to record when a meteor first appears but also ____ whether clouds obscure its path; a separate line ____ the direction of travel.”',
    answer: 'to note … records',
    wrongOptions: [
      { text: 'to note … record', trap: 'matching the first construction but missing agreement in the separate clause', explanation: 'the first phrase correctly parallels “to record,” but singular “line” requires “records.”' },
      { text: 'noting … records', trap: 'changing the coordinated infinitive to a gerund', explanation: '“not only to record” must be paired with the infinitive “but also to note”; “line records” is correct.' },
      { text: 'that they note … records', trap: 'breaking the parallel construction with a finite clause', explanation: 'the first phrase is an infinitive governed by “asks,” so the paired action must also be an infinitive.' },
    ],
    solution: 'The “not only…but also” construction coordinates “to record” with “to note,” so the blank needs the infinitive “to note.” In the separate clause, “line” is singular, so its verb is “records,” not “record.” Both decisions are needed for the complete sentence.',
    strategy: 'Resolve the paired infinitives first, then identify the singular subject of the separate clause.',
    difficultyEvidence: ['The reader must preserve infinitive parallelism across “not only…but also.”', 'The semicolon separates a second clause with its own singular subject, “line,” requiring a finite singular verb.', 'A choice can satisfy the parallel phrase but still fail the independent agreement check.'],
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
