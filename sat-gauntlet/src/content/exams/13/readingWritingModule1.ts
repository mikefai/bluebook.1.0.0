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
    id: `sat13-rw-m1-${String(index).padStart(2, '0')}`,
    examId: 13,
    section: 'reading-writing',
    module: 1,
    source: SOURCE,
    choices,
    correctAnswer: key,
    distractorRationales,
  });
  if (question.section !== 'reading-writing') throw new Error('Exam 13 RW builder returned a non-RW question.');
  return question;
}

const MODULE_1_DRAFTS: readonly ItemDraft[] = [
  {
    domain: 'craft-and-structure', subject: 'science', skill: 'word-in-context', difficulty: 'hard', key: 'B',
    passage: 'In a fictional marsh survey, engineer Tavi compared readings from a wind gauge before and after the instrument was sheltered by a low screen. The sheltered readings were less variable, but they also averaged lower. Tavi therefore describes the screen as attenuating gust effects, while cautioning that it may also alter the average the team intends to measure.',
    stem: 'As used in the text, “attenuating” most nearly means',
    answer: 'reducing the strength or effect of',
    wrongOptions: [
      { text: 'eliminating every instance of', trap: 'equating reduction with removal', explanation: 'the screen reduces variability, but the passage never says that gust effects disappear entirely.' },
      { text: 'measuring more precisely than', trap: 'confusing an effect with a measurement method', explanation: 'the word describes what the screen does to gust effects, not how accurately the gauge measures them.' },
      { text: 'replacing with a different source of', trap: 'mistaking an added instrument effect for substitution', explanation: 'the screen may alter the average, but it does not replace gust effects with another source.' },
    ],
    solution: 'The screen makes the readings less variable, so it weakens the effect of gusts. Tavi separately warns that the screen may change the average; that caveat does not mean it eliminates or measures gusts.',
    strategy: 'Use the described before-and-after effect, then keep the separate measurement caveat distinct.',
    difficultyEvidence: ['The reader must distinguish reduced variability from elimination of every gust effect.', 'The passage separates the screen’s intended effect from a possible bias in the average reading.'],
  },
  {
    domain: 'craft-and-structure', subject: 'history-social-studies', skill: 'synthesize-two-texts', difficulty: 'very-hard', key: 'D',
    passage: 'A fictional historian argues that the 1874 port rule created a new cargo category because the rulebook is the earliest dated official document using the term “bonded return.” A dock clerk’s undated worksheet uses the same phrase beside three entries, but the worksheet was stored in a folder that also contains papers from the 1860s. Its placement suggests an earlier use without dating the worksheet itself.',
    stem: 'How does the worksheet most directly affect the historian’s claim?',
    answer: 'It makes earlier use plausible, but its undated entries cannot establish that the category existed before the 1874 rule.',
    wrongOptions: [
      { text: 'It proves the category began in the 1860s because the folder contains papers from that decade.', trap: 'assigning a folder date to every item inside it', explanation: 'the worksheet itself is undated, and neighboring papers do not date its entries.' },
      { text: 'It confirms that the rulebook coined the term, since the worksheet does not identify its writer.', trap: 'treating missing authorship as proof of first use', explanation: 'the worksheet contains the same phrase, so it complicates a claim that the rulebook coined it.' },
      { text: 'It disproves the rule’s creation of an official category because a clerk used the phrase in a private worksheet.', trap: 'conflating prior terminology with official status', explanation: 'the worksheet may show earlier terminology but cannot establish an official cargo classification.' },
    ],
    solution: 'The worksheet is evidence that the phrase may have circulated before the rule, but neither its date nor its official status is established. It therefore weakens a claim of first use while leaving the rule’s role in creating an official category unresolved.',
    strategy: 'Separate evidence about a term’s possible use from evidence about the date and authority of a formal rule.',
    difficultyEvidence: ['The reader must distinguish the date of a folder’s contents from the date of the undated worksheet.', 'The worksheet bears on terminology, whereas the historian’s claim concerns an official category.', 'The evidence can challenge “earliest use” without disproving the rule’s formal effect.'],
  },
  {
    domain: 'craft-and-structure', subject: 'humanities', skill: 'function-of-sentence', difficulty: 'hard', key: 'D',
    passage: 'In a fictional essay on museum labels, critic Sena favors short descriptions that leave room for a visitor’s own associations. She acknowledges that a label omitting an object’s original use can frustrate specialists, then argues that a nearby archive card can supply that history without making the first encounter depend on it.',
    stem: 'What is the function of the second sentence in the text?',
    answer: 'It acknowledges a cost of Sena’s preferred labels and explains how a separate resource can address it.',
    wrongOptions: [
      { text: 'It rejects Sena’s preference by arguing that every label must include a complete history.', trap: 'turning a concession into a reversal', explanation: 'Sena recognizes specialists’ frustration but maintains the short-label approach.' },
      { text: 'It introduces evidence that visitors consistently ignore archive cards.', trap: 'inventing an observed visitor response', explanation: 'the sentence says a card can provide context; it reports no visitor behavior.' },
      { text: 'It defines the original use of the objects on display.', trap: 'mistaking a proposed resource for the missing information itself', explanation: 'the archive card is said to supply that information, but the sentence does not state what the uses were.' },
    ],
    solution: 'The sentence first names a limitation of short labels, then offers an archive card as a way to supply the omitted history separately. Sena’s main preference remains intact.',
    strategy: 'Track the sentence’s concession and its proposed response before deciding whether it supports or reverses the claim.',
    difficultyEvidence: ['The reader must recognize a concession without mistaking it for a change in the critic’s position.', 'The second clause proposes a separate remedy while preserving the first-encounter goal.'],
  },
  {
    domain: 'craft-and-structure', subject: 'literature', skill: 'layered-inference', difficulty: 'very-hard', key: 'A',
    passage: 'When Neri found the brass key in her aunt’s sewing tin, she placed it beside the unopened letter rather than trying it in the attic door. Before leaving, she dusted the lock and returned the key to the tin. The next morning she told her cousin that the room was “ready whenever it is,” then asked him to keep the letter dry.',
    stem: 'Which inference about Neri is best supported by the text?',
    answer: 'She may be preparing for a future decision about the room while postponing an encounter with what the letter might reveal.',
    wrongOptions: [
      { text: 'She has decided that the key cannot open the attic door and intends to discard it.', trap: 'treating her delay as a failed test', explanation: 'Neri never tries the key, and she returns it to the tin rather than discarding it.' },
      { text: 'She knows the letter contains instructions from her aunt about the room.', trap: 'claiming knowledge the passage withholds', explanation: 'the letter remains unopened, so Neri cannot be shown to know its contents.' },
      { text: 'She wants her cousin to enter the attic immediately without her.', trap: 'overreading “ready whenever” as an immediate invitation', explanation: '“whenever” leaves the timing open, and Neri has not entered the room herself.' },
    ],
    solution: 'Neri prepares the lock and preserves the key, which suggests the room may be approached later. Her choice not to test the key and her care with the still-closed letter imply postponement, not certainty about either object.',
    strategy: 'Combine the objects’ physical handling with Neri’s qualified wording, while avoiding claims about the unopened letter.',
    difficultyEvidence: ['The reader must infer intention from several actions rather than from an explicit statement.', 'The wording “whenever it is” signals readiness without fixing a time or decision.', 'The unopened letter constrains what Neri can be said to know.'],
  },
  {
    domain: 'craft-and-structure', subject: 'history-social-studies', skill: 'compare-author-claims', difficulty: 'very-hard', key: 'D',
    passage: 'Historian Parel credits a 1902 licensing act with standardizing the names of neighborhood lending societies. Researcher Omari finds the same names on a printer’s proof dated 1899, but the proof is marked “trial” and lists no issuing society. Parel replies that the act may have formalized a vocabulary already circulating in print; Omari agrees only that private labels preceded the law.',
    stem: 'Which statement best describes the historians’ shared and differing views?',
    answer: 'Both accept that the names appeared before the act, but they differ on whether the act standardized them officially.',
    wrongOptions: [
      { text: 'Both agree that the act invented the names, though Omari questions whether societies adopted them.', trap: 'reversing the proof’s date and the scholars’ positions', explanation: 'the proof predates the act, and both historians accept that the labels appeared earlier.' },
      { text: 'Omari argues that the proof establishes official adoption, while Parel claims the act had no effect.', trap: 'assigning each historian the other’s claim', explanation: 'the proof names no issuing society, and Parel allows that the act formalized the terms.' },
      { text: 'Parel denies that the labels circulated before 1902, whereas Omari says the act standardized them.', trap: 'overstating disagreement about chronology', explanation: 'Parel accepts that vocabulary may have circulated earlier; Omari limits the earlier evidence to private labels.' },
    ],
    solution: 'The trial proof gives both researchers a pre-1902 appearance of the names. Omari treats that as evidence of private labels only, while Parel allows that the act could have standardized the terms formally.',
    strategy: 'Separate the chronology both scholars accept from the different institutional meaning they assign to it.',
    difficultyEvidence: ['The reader must compare two positions and distinguish an early printed label from official adoption.', 'Parel’s reply narrows rather than rejects Omari’s evidence.', 'The answer must preserve both the shared chronology and the disagreement about standardization.'],
  },
  {
    domain: 'craft-and-structure', subject: 'science', skill: 'quantitative-claims', difficulty: 'very-hard', key: 'C',
    passage: 'A fictional materials lab tested two coatings on separate batches of 60 and 70 tiles. The first coating left 12 tiles uncracked; the second left 14 uncracked. A draft calls the second coating “more protective,” but the batches also differed in firing temperature, and the report gives no matched-temperature comparison. The larger count alone therefore does not isolate a coating effect.',
    stem: 'Which revision would make the draft’s claim most consistent with the evidence?',
    answer: 'The second batch had more uncracked tiles, but the test cannot show that its coating caused the difference.',
    wrongOptions: [
      { text: 'The second coating protected a greater share of tiles because 14 is greater than 12.', trap: 'comparing counts without denominators', explanation: 'the batches contain different numbers of tiles, so the counts do not establish which share was greater.' },
      { text: 'The second coating was less protective because its batch contained ten more tiles.', trap: 'assuming a larger batch proves a lower protection rate', explanation: 'batch size alone does not determine the proportion uncracked or isolate coating performance.' },
      { text: 'The second coating caused exactly two additional tiles to remain uncracked.', trap: 'treating an unmatched difference as a causal effect', explanation: 'firing temperature also differed, so the two-tile count gap cannot be attributed to coating.' },
    ],
    solution: 'The observed counts are 12 and 14, but the denominators differ and firing temperature is an uncontrolled difference. The draft can report the larger second-batch count, not a coating-specific protective effect.',
    strategy: 'Check denominators first, then identify whether the experiment controls other variables before accepting a causal claim.',
    difficultyEvidence: ['The reader must reject a raw-count comparison when the batch sizes differ.', 'The differing firing temperatures prevent attribution of the outcome to coating alone.', 'The best revision preserves the observation while narrowing the causal claim.'],
  },
  {
    domain: 'craft-and-structure', subject: 'literature', skill: 'rhetorical-purpose', difficulty: 'hard', key: 'B',
    passage: 'In a fictional novel, each chapter opens with a list of objects left behind in a different house. The lists include ordinary items—a chipped cup, a bent ruler—but omit the names of the people who owned them. The narrator later says that the lists are “inventories of departure, not of property,” shifting attention from what can be owned to what absence makes noticeable.',
    stem: 'The narrator’s final statement primarily serves to',
    answer: 'reinterpret the lists as records of absence rather than as catalogs of possessions.',
    wrongOptions: [
      { text: 'explain why the objects have unusually high monetary value.', trap: 'reading “property” as a price claim', explanation: 'the passage contrasts ownership with departure and gives no prices or appraisals.' },
      { text: 'announce that the lists were written by the people who left each house.', trap: 'inventing the lists’ authorship', explanation: 'the narrator describes what the lists mean, not who compiled them.' },
      { text: 'suggest that no one ever owned the objects in the houses.', trap: 'taking a figurative contrast literally', explanation: 'the statement redirects attention from ownership; it does not deny that the items had owners.' },
    ],
    solution: 'The ordinary objects could be read as property, but the narrator calls the lists records of departure. That phrase makes the lists point to people’s absence rather than to the items as assets.',
    strategy: 'Use the narrator’s explicit contrast to identify how it changes the reader’s interpretation of the recurring lists.',
    difficultyEvidence: ['The reader must distinguish the literal objects from the lists’ figurative function.', 'The statement redirects the meaning of an established chapter pattern rather than adding a new plot event.'],
  },
  {
    domain: 'craft-and-structure', subject: 'humanities', skill: 'compare-author-claims', difficulty: 'very-hard', key: 'C',
    passage: 'In an invented debate about rebuilding a plaza, Leno argues that retaining the uneven paving preserves evidence of how residents used the space. Varga agrees that wear records use but favors replacing the stones where water pools, reasoning that access matters more than preserving every trace. Both oppose a full redesign; they differ over when a trace becomes a barrier.',
    stem: 'How would Leno and Varga most likely respond to a proposal to replace only the stones that obstruct wheelchairs?',
    answer: 'Leno might ask whether the selective repair preserves meaningful wear elsewhere, while Varga would likely support removing the specific barrier.',
    wrongOptions: [
      { text: 'Both would reject it because each believes every original stone must remain.', trap: 'ignoring Varga’s stated access priority', explanation: 'Varga favors replacing stones where water pools and prioritizes access over preserving every trace.' },
      { text: 'Leno would endorse a complete redesign, while Varga would preserve all worn stones.', trap: 'reversing both authors’ stated positions', explanation: 'Leno opposes losing evidence through full redesign, and Varga accepts selective replacement for access.' },
      { text: 'Varga would oppose it because wheelchair access is unrelated to how residents use the plaza.', trap: 'treating access as unrelated to use', explanation: 'Varga explicitly weighs access against preservation, so an obstructive stone fits her concern.' },
    ],
    solution: 'The proposal is selective rather than a full redesign. Leno’s concern is preserving evidence in the paving, so she might examine whether useful traces remain; Varga’s stated priority supports removing a particular access barrier.',
    strategy: 'Apply each author’s stated priority to the proposal’s scope rather than assuming either accepts all or no replacement.',
    difficultyEvidence: ['The reader must distinguish selective repair from the full redesign both authors oppose.', 'Leno values traces, while Varga explicitly accepts replacement when preservation obstructs access.', 'The response must avoid treating one local repair as a verdict on every stone.'],
  },
  {
    domain: 'information-and-ideas', subject: 'science', skill: 'interpret-results', difficulty: 'very-hard', key: 'C',
    passage: 'In a fictional greenhouse, researchers placed 24 seedlings under blue filters and 24 under clear filters. After ten days, the blue-filter group averaged 2.1 new leaves and the clear-filter group 2.8. The team rotated trays daily, but the blue filters also reduced total light. Because wavelength and brightness changed together, the results do not identify which change explains the difference.',
    stem: 'Which conclusion is best supported by the experiment?',
    answer: 'Seedlings under the blue filters produced fewer new leaves on average, but the experiment cannot isolate wavelength from brightness.',
    wrongOptions: [
      { text: 'Blue wavelengths prevent leaf growth in seedlings regardless of light intensity.', trap: 'generalizing beyond the tested conditions', explanation: 'the study tested one filter setup and did not vary wavelength independently of brightness.' },
      { text: 'Clear light caused exactly 0.7 more leaves on every seedling.', trap: 'turning a group-average difference into an individual result', explanation: '2.8 and 2.1 are group averages, not identical outcomes for every plant.' },
      { text: 'Rotating the trays eliminated every difference between the two lighting treatments.', trap: 'confusing a control procedure with equal outcomes', explanation: 'tray rotation addresses position, but the reported averages remain different and brightness still differs.' },
    ],
    solution: 'The clear-filter group averaged 0.7 more new leaves. Tray rotation reduces a position concern, but because the blue filters also reduce brightness, wavelength alone cannot be identified as the cause.',
    strategy: 'State the measured group difference, then identify which variables the design changed together.',
    difficultyEvidence: ['The reader must distinguish group averages from outcomes for each individual seedling.', 'The tray rotation controls position but does not separate wavelength from brightness.', 'The result supports a comparison of setups, not a general rule about blue wavelengths.'],
  },
  {
    domain: 'information-and-ideas', subject: 'history-social-studies', skill: 'scope-of-evidence', difficulty: 'hard', key: 'A',
    passage: 'A fictional town archive preserves 83 signatures on a petition asking the council to keep the evening ferry. The archive’s index describes the petition as a “community objection,” but no passenger counts or meeting minutes survive for that month. Several signatures repeat surnames found in the ferry operator’s payroll, although the records do not show whether those signers also lived nearby.',
    stem: 'Which claim is best supported by the archival evidence?',
    answer: 'The preserved petition records 83 signatures asking the council to retain the evening ferry.',
    wrongOptions: [
      { text: 'Most residents opposed the council’s plan to end evening service.', trap: 'generalizing petition signers to the whole population', explanation: 'the archive gives no denominator or evidence that the signers represented most residents.' },
      { text: 'The ferry operator required employees to sign the petition.', trap: 'inferring coercion from overlapping surnames', explanation: 'shared surnames do not establish employment relationships or pressure to sign.' },
      { text: 'Passenger demand for evening service was high throughout the month.', trap: 'substituting an advocacy document for usage data', explanation: 'the petition records opposition, but no passenger counts survive.' },
    ],
    solution: 'The petition directly records 83 signatures and asks to retain the ferry. Without passenger counts, residential data, or evidence about who signed under pressure, broader claims are unsupported.',
    strategy: 'Prefer the fact the surviving document directly records over claims about representativeness, motive, or usage.',
    difficultyEvidence: ['The reader must distinguish a count of signers from a count of residents or passengers.', 'Payroll surnames suggest a possible connection but do not establish employment or coercion.', 'The document records a request, not actual ferry use.'],
  },
  {
    domain: 'information-and-ideas', subject: 'literature', skill: 'character-inference', difficulty: 'hard', key: 'A',
    passage: 'In a fictional story, Iven asks the baker each morning whether the blue window is still painted blue, though he can see it from the queue. The baker answers with a different detail each day: yesterday it was newly washed, today it is cracked at one corner. Iven writes each answer on the back of his bus ticket and never asks who owns the shop.',
    stem: 'The details in the passage most strongly suggest that Iven',
    answer: 'is using a recurring question to collect changes he may not want to ask about directly.',
    wrongOptions: [
      { text: 'cannot see the shop window from where he waits.', trap: 'ignoring the stated visibility', explanation: 'the passage explicitly says Iven can see the window from the queue.' },
      { text: 'is trying to persuade the baker to repaint the window blue.', trap: 'turning observation into a request', explanation: 'he asks whether the color remains but never requests a repaint.' },
      { text: 'has already identified the shop’s owner and is recording the owner’s schedule.', trap: 'inventing the subject of the notes', explanation: 'Iven never asks who owns the shop, and his tickets record window details.' },
    ],
    solution: 'Because Iven can see the color, the repeated question serves another purpose. His notes preserve small changes while his avoidance of ownership suggests he is interested in the shop’s history without asking directly about it.',
    strategy: 'Compare what Iven can already observe with what he chooses to ask and record.',
    difficultyEvidence: ['The question is redundant if read literally because Iven can see the window.', 'The changing answers and saved tickets indicate attention to alterations over time.', 'His refusal to ask about ownership limits how specifically his motive can be stated.'],
  },
  {
    domain: 'information-and-ideas', subject: 'humanities', skill: 'central-idea', difficulty: 'hard', key: 'C',
    passage: 'A fictional sound artist maps a neighborhood using recordings rather than street names. Her first map marks the bakery by its oven fan and the bridge by a low metal hum; a later version adds the hours when each sound is audible. She says the map is not more accurate than a conventional one but answers a different question: how a place announces itself to someone moving through it.',
    stem: 'Which statement best expresses the central idea of the text?',
    answer: 'The artist’s sound map offers a distinct way to experience a neighborhood rather than a more accurate substitute for a street map.',
    wrongOptions: [
      { text: 'A sound map can replace street maps because sounds remain constant throughout the day.', trap: 'claiming equivalence and stability the passage denies', explanation: 'the artist calls the maps different in purpose and adds hours because sounds vary in availability.' },
      { text: 'Conventional maps are unreliable because they omit businesses and bridges.', trap: 'treating omitted sounds as missing geographic facts', explanation: 'the text does not criticize the location accuracy of conventional maps.' },
      { text: 'The artist records sounds mainly to measure how noisy the neighborhood is.', trap: 'mistaking a sensory map for a noise study', explanation: 'the map records identifying sounds and their hours, not decibel levels or noise totals.' },
    ],
    solution: 'The artist explicitly says her map is not more accurate than a conventional one; it answers a different question about how a place is perceived through sound.',
    strategy: 'Use the artist’s stated contrast between accuracy and purpose to distinguish the central idea from narrower details.',
    difficultyEvidence: ['The reader must preserve the artist’s qualification that the map is not more accurate.', 'The changing hours show that sounds function as situated landmarks rather than fixed street coordinates.'],
  },
  {
    domain: 'information-and-ideas', subject: 'science', skill: 'causal-limitation', difficulty: 'very-hard', key: 'C',
    passage: 'A fictional field team compared two ponds after installing mesh covers over one pond to reduce leaf fall. Over six weeks, the covered pond had lower surface acidity on four of six sampling days, while both ponds received different amounts of runoff after storms. The team had chosen the covered pond because it was easier to reach, so it was not randomly assigned.',
    stem: 'Which interpretation of the findings is most defensible?',
    answer: 'The covered pond had lower acidity on most sampling days, but the comparison cannot establish that the mesh caused the difference.',
    wrongOptions: [
      { text: 'The mesh reduced acidity on every day when runoff reached either pond.', trap: 'inventing a day-by-day pattern and a mechanism', explanation: 'the passage reports four of six days and does not match the ponds’ runoff amounts.' },
      { text: 'The ponds had identical acidity because both received storm runoff.', trap: 'treating a shared event as equal exposure', explanation: 'the runoff amounts differed, and the reported acidity was lower in one pond on four days.' },
      { text: 'The mesh had no effect because the covered pond was not randomly selected.', trap: 'treating a design limitation as proof of no effect', explanation: 'nonrandom selection limits causal inference but does not demonstrate that the mesh had no effect.' },
    ],
    solution: 'The direct result is lower surface acidity in the covered pond on four of six days. Nonrandom selection and unequal runoff prevent isolating the mesh’s effect, but they do not erase the observed comparison.',
    strategy: 'Report the outcome as measured, then weigh selection and exposure differences before making a causal claim.',
    difficultyEvidence: ['The reader must distinguish a majority of sampling days from every day.', 'Nonrandom pond selection and unequal runoff are separate limits on causal inference.', 'The design weaknesses bar a causal conclusion without proving the intervention ineffective.'],
  },
  {
    domain: 'information-and-ideas', subject: 'history-social-studies', skill: 'chronology-and-evidence', difficulty: 'hard', key: 'B',
    passage: 'In an invented municipal archive, a 1911 ledger lists 46 households that paid a “street-lamp assessment.” A separate council notice from that year says the assessment applied only to blocks where lamps had been installed by March. The ledger does not list exempt blocks, and the notice gives no count of households in the covered blocks.',
    stem: 'What can be concluded from the ledger and notice?',
    answer: 'The 46 entries identify households assessed under the stated rule, but they do not reveal the share of all households on lit blocks that paid.',
    wrongOptions: [
      { text: 'Exactly 46 households lived in blocks with lamps by March.', trap: 'equating assessed households with all eligible households', explanation: 'the notice defines where the assessment applied, but the ledger does not enumerate every household there.' },
      { text: 'Every household on a lit block paid the assessment.', trap: 'inferring complete collection from a payment ledger', explanation: 'the record does not say that it includes every liable household or report nonpayment.' },
      { text: 'Most of the town’s households had lamps installed by March.', trap: 'generalizing from an unbounded count', explanation: 'the archive gives neither the total number of households nor the number on eligible blocks.' },
    ],
    solution: 'The ledger records 46 payers and the notice states which blocks were liable. Neither source provides the number of eligible households or exempt blocks, so a payment rate or townwide share cannot be calculated.',
    strategy: 'Identify the record’s denominator before interpreting a count as complete or representative.',
    difficultyEvidence: ['The reader must distinguish a count of payers from the number of eligible households.', 'The notice’s eligibility rule does not show whether collection was complete.', 'No townwide denominator is available for a claim about most households.'],
  },
  {
    domain: 'information-and-ideas', subject: 'literature', skill: 'layered-inference', difficulty: 'very-hard', key: 'B',
    passage: 'In a fictional story, Leva mails her brother a blank postcard every winter. This year she writes the station name where their father once waited, then crosses it out before posting the card. Her brother replies with a drawing of the station clock, its hands pointing to no numbers. Leva pins the drawing beside the calendar but does not mark a date.',
    stem: 'Which inference best accounts for both siblings’ choices?',
    answer: 'They appear to acknowledge a shared memory while avoiding a definite statement about when or whether to revisit it.',
    wrongOptions: [
      { text: 'They have agreed to meet at the station at the exact time shown on the drawing.', trap: 'treating an unreadable clock as a scheduled time', explanation: 'the hands point to no numbers, and Leva leaves the calendar unmarked.' },
      { text: 'Leva regrets sending the postcard because her brother failed to understand it.', trap: 'inventing disappointment and misunderstanding', explanation: 'the brother replies with a related image, and the passage gives no judgment of his response.' },
      { text: 'The siblings have forgotten which station their father used.', trap: 'reading omission as lack of memory', explanation: 'Leva writes the station name before crossing it out, and the brother depicts its clock.' },
    ],
    solution: 'Both siblings refer to the station connected with their father, but neither fixes a time: Leva removes the name and date, while the brother’s clock has no readable numbers. Their exchange suggests recognition without a definite plan.',
    strategy: 'Read the crossed-out name, ambiguous clock, and unmarked calendar together instead of treating any one as a literal schedule.',
    difficultyEvidence: ['The reader must infer shared recognition from two different symbolic choices.', 'The crossed-out location and unreadable clock both withhold precise plans.', 'The calendar detail limits an interpretation that they have scheduled a meeting.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'history-social-studies', skill: 'notes-synthesis', difficulty: 'very-hard', key: 'A',
    passage: 'A student is writing about the fictional Marrow Street night market. The student’s notes say that vendors began sharing a covered courtyard in 1988; a 1996 council survey found that late-shift workers used the market after nearby shops closed; and a 2004 lighting grant extended operating hours. The student wants to show how a shared space became useful to a broader group over time.',
    stem: 'Which choice best uses the notes to achieve the student’s goal?',
    answer: 'What began in 1988 as vendors’ shared courtyard later served late-shift workers, and a 2004 lighting grant helped the market stay open longer.',
    wrongOptions: [
      { text: 'The council surveyed Marrow Street in 1996, while vendors began sharing a courtyard in 1988 and received a lighting grant in 2004.', trap: 'listing dates without showing the change in use', explanation: 'the sentence reports events but does not connect the market’s original purpose with its later users.' },
      { text: 'Late-shift workers used Marrow Street after nearby shops closed, so the market must have been founded for them in 1988.', trap: 'projecting later use backward as original intent', explanation: 'the notes identify vendors as the early users and provide no evidence about their original purpose.' },
      { text: 'A 2004 lighting grant proved that the market had already served every neighborhood resident for sixteen years.', trap: 'overgeneralizing a grant and inventing universal use', explanation: 'the survey identifies late-shift workers, not every resident, and the grant does not prove earlier reach.' },
    ],
    solution: 'The best sentence connects the initial shared courtyard, the later group identified in the survey, and the lighting grant’s effect on hours. It shows a widening use without inventing the market’s original intent or universal reach.',
    strategy: 'Select the facts that establish the requested development, preserving their chronology and limits.',
    difficultyEvidence: ['The reader must synthesize three notes into a sequence rather than list them separately.', 'The notes distinguish the vendors’ early use from workers’ later use.', 'The grant supports longer hours, not a claim that every resident attended.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'humanities', skill: 'logical-transition', difficulty: 'hard', key: 'B',
    passage: 'A fictional design team tested two versions of a public notice. The version with a large map drew more questions about location; the version with larger type drew fewer requests for staff assistance. The team’s report wants to explain why it kept both features, even though the tests measured different kinds of response.',
    stem: 'Which transition best completes the report’s reasoning? “The map clarified where the service operated; _____, larger type made its instructions easier to use.”',
    answer: 'in addition',
    wrongOptions: [
      { text: 'therefore', trap: 'asserting a causal sequence between separate outcomes', explanation: 'the tests measured different responses, so the type result does not follow from the map result.' },
      { text: 'instead', trap: 'presenting the features as substitutes', explanation: 'the report says the team kept both features, not that it chose one instead of the other.' },
      { text: 'nevertheless', trap: 'implying a contradiction where the ideas are compatible', explanation: 'clarifying location and improving readability can both support the notice.' },
    ],
    solution: 'The two clauses describe complementary results from distinct design features. “In addition” adds the type result without claiming causation, substitution, or conflict.',
    strategy: 'Compare the logical relation between the clauses before choosing a transition.',
    difficultyEvidence: ['The reader must distinguish simultaneous complementary effects from causation.', 'The transition must preserve that both features remain in the design.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'science', skill: 'sentence-placement', difficulty: 'very-hard', key: 'D',
    passage: 'A fictional team measured the temperature inside three instrument cases during a desert trial. Cases with reflective covers warmed more slowly in direct sun, but all three reached similar temperatures when stored indoors. The team reports the field result first and then needs a sentence that clarifies why the indoor comparison matters without claiming that the covers changed the instruments themselves.',
    stem: 'Which sentence best follows the second sentence?',
    answer: 'Because indoor storage removed direct sunlight, that comparison suggests the cover’s advantage depended on exposure rather than on a constant difference among the cases.',
    wrongOptions: [
      { text: 'The instruments therefore recorded more accurate measurements whenever they were used outdoors.', trap: 'claiming an unmeasured outcome', explanation: 'the team measured case temperatures, not instrument accuracy or measurement results.' },
      { text: 'The indoor result proves that reflective covers have no effect in any climate.', trap: 'generalizing one storage comparison to every climate', explanation: 'the test compares these cases indoors and in a desert trial, not all climates.' },
      { text: 'The cases were made by three different manufacturers, which explains their similar indoor temperatures.', trap: 'inventing a cause absent from the passage', explanation: 'the text gives no manufacturer information, and similarity alone does not identify its cause.' },
    ],
    solution: 'The indoor condition removes the direct-sun exposure that distinguished the outdoor comparison. The sentence uses that contrast to interpret the cover’s context-dependent advantage without making claims about accuracy or other climates.',
    strategy: 'Choose a sentence that explains the role of the comparison while staying within the measured outcome.',
    difficultyEvidence: ['The reader must connect indoor storage to the absence of direct sunlight.', 'The comparison supports an exposure-dependent interpretation but cannot establish universal performance.', 'Temperature data do not establish instrument accuracy.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'literature', skill: 'precise-conclusion', difficulty: 'hard', key: 'D',
    passage: 'In an invented novel, the narrator first describes a town clock as the source of every resident’s schedule. Later, she notes that the clock has been stopped for weeks, yet shopkeepers still open before the first bus and children still gather at the square after school. The final paragraph should reconcile the clock’s symbolic importance with the routines that continue without it.',
    stem: 'Which sentence best concludes the paragraph?',
    answer: 'The stopped clock remains a shared emblem of the town, even as its daily rhythms prove to depend on more than its hands.',
    wrongOptions: [
      { text: 'The town therefore had no common schedule before the clock was repaired.', trap: 'adding an unsupported repair and reversing the evidence', explanation: 'the passage says the clock remains stopped while routines continue.' },
      { text: 'The clock’s hands must still have been moving too slowly for anyone to notice.', trap: 'inventing a mechanical explanation', explanation: 'the text explicitly says the clock has been stopped for weeks.' },
      { text: 'The residents no longer care about the square or the bus.', trap: 'contradicting the described routines', explanation: 'shopkeepers and children continue using shared schedules and places.' },
    ],
    solution: 'The conclusion preserves the clock’s symbolic role while recognizing that residents keep routines without it. It reconciles both details without inventing a repair or denying the clock’s meaning.',
    strategy: 'A conclusion should account for both the symbolic claim and the later evidence that qualifies it.',
    difficultyEvidence: ['The reader must reconcile a metaphorical role with concrete routines that continue in the clock’s absence.', 'The sentence must not infer a repair or deny the clock’s symbolic importance.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'humanities', skill: 'notes-synthesis', difficulty: 'very-hard', key: 'A',
    passage: 'A student is preparing a comparison of two fictional reading rooms. Notes say that the North Room places desks beside windows and has fewer movable lamps; the East Room uses central tables and offers one lamp per reader; in a small survey, readers in both rooms reported similar satisfaction, but East Room readers more often moved their chairs. The student wants to compare how layout shaped behavior without claiming one room was preferred.',
    stem: 'Which choice best achieves the student’s purpose?',
    answer: 'Although readers in both rooms reported similar satisfaction, the East Room’s central tables and individual lamps coincided with more frequent chair-moving.',
    wrongOptions: [
      { text: 'Readers preferred the East Room because its central tables caused them to move their chairs more often.', trap: 'equating movement with preference and asserting causation', explanation: 'the survey reports similar satisfaction and does not establish why readers moved chairs.' },
      { text: 'The North Room had windows beside its desks, whereas the East Room had central tables and more lamps.', trap: 'listing design features without addressing behavior or satisfaction', explanation: 'the sentence omits the survey results that frame the comparison.' },
      { text: 'Both rooms received identical survey results, so their layouts affected readers in the same way.', trap: 'treating one shared rating as identical behavior', explanation: 'satisfaction was similar, but chair-moving differed between rooms.' },
    ],
    solution: 'The sentence combines the comparable satisfaction result with the behavioral difference and links that difference to the observed layout without calling it a cause or preference.',
    strategy: 'Preserve both the similarity in reported satisfaction and the difference in observed behavior.',
    difficultyEvidence: ['The reader must distinguish satisfaction ratings from a separate behavior measure.', 'The notes show a difference in chair movement but do not establish that layout caused it.', 'The requested comparison excludes a claim that either room was preferred.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'history-social-studies', skill: 'notes-synthesis', difficulty: 'hard', key: 'A',
    passage: 'A student is writing about the fictional East Gate wall. Notes say that artisans painted it in 1932; a 1948 workers’ petition asked the city to preserve the painted names of their trades; and a later restoration kept the names but changed the wall’s border pattern. The student wants to explain how the wall functioned both as a record of labor and as an object that continued to be redesigned.',
    stem: 'Which choice best develops the student’s point?',
    answer: 'The preserved trade names kept the wall’s labor record visible, while the revised border shows that preservation did not prevent later redesign.',
    wrongOptions: [
      { text: 'The 1948 petition created the painted names, and the restoration removed them to modernize the wall.', trap: 'reversing the chronology and restoration outcome', explanation: 'artisans painted the wall in 1932, and the later restoration kept the names.' },
      { text: 'The border pattern was the only part of the wall that workers valued.', trap: 'substituting the border for the named trades', explanation: 'the petition specifically requested preservation of the painted trade names.' },
      { text: 'Because the city changed the border, the wall stopped recording labor after restoration.', trap: 'treating any redesign as total erasure', explanation: 'the restoration retained the names that recorded trades.' },
    ],
    solution: 'The trade names remain as a record of work, while the new border shows that the wall could still change. The sentence brings together both functions without reversing the restoration details.',
    strategy: 'Select a sentence that accounts for both the retained feature and the altered feature.',
    difficultyEvidence: ['The reader must distinguish the preserved names from the changed border.', 'The sentence must show continuity and change rather than treating them as mutually exclusive.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'history-social-studies', skill: 'punctuation-with-coordinating-conjunctions', difficulty: 'very-hard', key: 'C',
    passage: 'At a fictional archive review, clerk Siva records the date on which a map revision entered the catalog. The committee’s minutes preserve the reviewers’ names but do not say who authorized the revision. The sentence should contrast the dated record with the missing authorization.',
    stem: 'Which choice completes the sentence in accordance with Standard English? “The clerk recorded the revision date _____”',
    answer: ', but the minutes omit who authorized it.',
    wrongOptions: [
      { text: '; but the minutes omit who authorized it.', trap: 'combining a semicolon with a coordinating conjunction', explanation: 'the semicolon already joins the two independent clauses, so “but” should instead follow a comma.' },
      { text: ': but the minutes omit who authorized it.', trap: 'placing a coordinating conjunction after a colon', explanation: 'the contrast is expressed by “but,” which should join the clauses with a comma rather than follow a colon.' },
      { text: ', the minutes omit who authorized it.', trap: 'joining two independent clauses with only a comma', explanation: 'the clerk recorded the date and the minutes omit the authorizer, so a comma alone creates a comma splice.' },
    ],
    solution: 'Both clauses are independent, and “but” marks their contrast. A comma before “but” correctly joins them; a semicolon or colon before the coordinating conjunction creates a faulty boundary.',
    strategy: 'Identify the coordinating conjunction and use the conventional comma boundary between the two independent clauses.',
    difficultyEvidence: ['The reader must recognize two independent clauses joined by a contrastive coordinating conjunction.', 'The semicolon and colon distractors each create an incorrect double boundary before “but.”', 'The date is recorded, while authorization remains absent; the contrast must remain explicit.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'science', skill: 'subject-verb-agreement', difficulty: 'very-hard', key: 'C',
    passage: 'A fictional ecology report describes a sensor network that logged rainfall and soil moisture at four sites. The network, along with two hand-held gauges, _____ records from the same storm, but only the sensors operated overnight. The report needs a verb that agrees with the grammatical subject rather than the nearer plural noun.',
    stem: 'Which choice completes the sentence in accordance with Standard English?',
    answer: 'provides',
    wrongOptions: [
      { text: 'provide', trap: 'matching the verb to the nearer plural phrase', explanation: '“along with two hand-held gauges” is an interrupting phrase; the singular subject is “network.”' },
      { text: 'have provided', trap: 'using plural agreement and an unsupported perfect tense', explanation: 'the singular network requires “has” if using the perfect, and the sentence states a general report fact.' },
      { text: 'are providing', trap: 'treating a singular subject as plural and adding ongoing aspect', explanation: 'the subject is the singular network, and the report describes its function rather than an action in progress.' },
    ],
    solution: 'The subject is “network.” The phrase “along with two hand-held gauges” adds information but does not change the subject’s singular number, so “provides” is correct.',
    strategy: 'Remove an interrupting phrase and match the verb to the core subject.',
    difficultyEvidence: ['The reader must identify the singular head noun before the intervening phrase.', 'The added gauges are not part of a compound subject and do not control agreement.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'humanities', skill: 'parallel-structure', difficulty: 'hard', key: 'B',
    passage: 'In a fictional exhibit catalog, curator Sela explains how the team prepared a set of handwritten maps. The staff cataloged each sheet, photographed its faded margins, and _____ the paper between sessions. The catalog describes three completed steps, so the final verb should match the form of the first two verbs.',
    stem: 'Which choice completes the sentence in accordance with Standard English?',
    answer: 'stabilized',
    wrongOptions: [
      { text: 'stabilizing', trap: 'breaking the parallel series with a participle', explanation: '“cataloged” and “photographed” are simple past verbs, so the third coordinated verb should be “stabilized.”' },
      { text: 'to stabilize', trap: 'switching from finite verbs to an infinitive', explanation: 'the series lists completed actions, not purposes, and the first two verbs are finite past tense.' },
      { text: 'had been stabilizing', trap: 'adding an unmarked earlier ongoing action', explanation: 'the sentence presents three parallel completed steps, not a distinct past-perfect process.' },
    ],
    solution: 'The three actions form a coordinated series of completed steps. The simple past “stabilized” parallels “cataloged” and “photographed.”',
    strategy: 'Read the entire coordinated list and keep each verb in the same grammatical form.',
    difficultyEvidence: ['The reader must identify a three-part verb series across a long sentence.', 'The final verb must match the tense and finite form of both preceding actions.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'literature', skill: 'pronoun-case-and-antecedent', difficulty: 'hard', key: 'C',
    passage: 'In a fictional rehearsal note, director Amel describes how two understudies learned the same scene. The final cue was first assigned to Mira and _____, though the director later gave it to the performer whose timing matched the rest of the scene. The blank follows a preposition and therefore requires an object pronoun.',
    stem: 'Which choice completes the sentence in accordance with Standard English?',
    answer: 'me',
    wrongOptions: [
      { text: 'I', trap: 'using a subject pronoun after a preposition', explanation: '“to” governs the compound object, so the object form “me” is required.' },
      { text: 'myself', trap: 'using a reflexive pronoun without a matching subject', explanation: 'the sentence does not have “I” as its subject referring back to this pronoun.' },
      { text: 'mine', trap: 'using a possessive pronoun as the object of a preposition', explanation: 'the sentence names another recipient, not something belonging to the speaker.' },
    ],
    solution: 'The preposition “to” takes the object of its phrase. In the compound “Mira and me,” the object form is “me.”',
    strategy: 'Temporarily remove the other person from the compound phrase and test the pronoun after the preposition.',
    difficultyEvidence: ['The reader must identify the pronoun’s role inside a compound object.', 'The full compound can obscure the preposition’s case requirement.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'literature', skill: 'modifier-placement', difficulty: 'very-hard', key: 'D',
    passage: 'The fictional novelist Ilya drafted a chapter while traveling on a night train. Her editor wants to preserve the sentence’s opening modifier while making clear who performed the action. The sentence begins, “Revising the final scene before dawn, _____,” and the correct completion must attach the revision to the person who was actually doing it.',
    stem: 'Which choice completes the sentence in accordance with Standard English?',
    answer: 'Ilya noticed that the station lights had turned pale.',
    wrongOptions: [
      { text: 'the station lights appeared pale to Ilya.', trap: 'leaving the opening modifier without a human doer', explanation: 'the station lights cannot revise a scene, so the modifier dangles from the grammatical subject.' },
      { text: 'the final scene seemed almost finished.', trap: 'attaching the modifier to the thing being revised', explanation: 'the scene is the object of revision, not the person performing it.' },
      { text: 'a pale station came into view outside the window.', trap: 'attaching the modifier to a place rather than the reviser', explanation: 'the station is not the agent who revised the scene.' },
    ],
    solution: 'The opening participial phrase describes the person revising the scene. “Ilya” is the subject of the main clause and the only option that names the person performing that action.',
    strategy: 'Ask who performs the action in the opening modifier and make that person the main-clause subject.',
    difficultyEvidence: ['The reader must resolve the modifier’s implied agent before evaluating the main clause.', 'Several options place the scene or station immediately after the modifier, creating plausible but dangling attachments.', 'Only the subject Ilya can perform the revision.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'science', skill: 'verb-tense-sequence', difficulty: 'hard', key: 'C',
    passage: 'In a fictional lab log, technicians first sealed a sample jar and then stored it in a cool cabinet. The next morning, they opened the jar and measured its contents; a comparison sample remained sealed. The report narrates the completed sequence and needs a tense that marks sealing as earlier than the later measurement.',
    stem: 'Which choice completes the sentence in accordance with Standard English? “Before the technicians measured the sample, they _____ it overnight.”',
    answer: 'had stored',
    wrongOptions: [
      { text: 'store', trap: 'shifting a completed past sequence into the present', explanation: 'the technicians measured the sample in a completed past event.' },
      { text: 'were storing', trap: 'using an ongoing action where the report marks an earlier completed step', explanation: 'the sentence needs to show that storage was completed before measurement.' },
      { text: 'will have stored', trap: 'placing a past event in the future perfect', explanation: 'both storage and measurement occurred before the report was written.' },
    ],
    solution: 'The storage happened before the later measurement in a past narrative. Past perfect “had stored” marks that earlier completed action.',
    strategy: 'Establish the sequence of past events, then use past perfect for the earlier completed action when needed.',
    difficultyEvidence: ['The reader must distinguish the overnight storage from the later measurement.', 'The sentence describes a finished past sequence rather than an ongoing or future event.'],
  },
];

export const EXAM_13_RW_MODULE_1: readonly ReadingWritingMultipleChoiceQuestion[] = Object.freeze(
  MODULE_1_DRAFTS.map((draft, index) => item(index + 1, draft)),
);
