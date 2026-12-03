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
  label: 'Original synthetic passage; the scenario and details are invented.',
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
    id: `sat11-rw-m2-${String(index).padStart(2, '0')}`,
    examId: 11,
    section: 'reading-writing',
    module: 2,
    source: source ?? SYNTHETIC_SOURCE,
    choices,
    correctAnswer: key,
    distractorRationales,
  });
  if (question.section !== 'reading-writing') throw new Error('Exam 11 RW builder returned a non-RW question.');
  return question;
}

const MODULE_2_DRAFTS: readonly ItemDraft[] = [
  {
    domain: 'craft-and-structure', subject: 'science', skill: 'synthesize-two-texts', difficulty: 'very-hard', key: 'C',
    passage: 'Two fictional sky-map teams describe the same faint arc. Team One calls it a “bridge” because its marks connect two bright regions. Team Two notes that the arc fades in a second image and says the map cannot establish whether the regions share a source.',
    stem: 'Which statement best captures how Team Two’s note qualifies Team One’s description?',
    answer: 'The connecting appearance is visible, but it does not establish a shared source.',
    wrongOptions: [
      { text: 'Team Two confirms that the arc joins two regions from one source.', trap: 'treating a visual link as proof', explanation: 'Team Two explicitly says the map cannot establish a shared source.' },
      { text: 'Team One rejects the arc because it disappears from every image.', trap: 'misattributing the second observation', explanation: 'the fading in a second image is reported by Team Two, not Team One.' },
      { text: 'The teams agree that the arc cannot be seen in the map.', trap: 'overstating the qualification', explanation: 'Team One sees connecting marks, and Team Two observes a fading arc.' },
    ],
    solution: 'Team One describes the visible connection; Team Two adds that the arc fades in another image and that the map cannot establish a common source. The second note limits the inference without denying the appearance.',
    strategy: 'Separate what the map shows visually from what it can establish about origin.',
    difficultyEvidence: ['The answer combines the first team’s visual description with the second team’s evidentiary limit.', 'The distinction between appearance and source is central to the inference.', 'The distractors either erase the visible arc or overclaim what it proves.'],
  },
  {
    domain: 'craft-and-structure', subject: 'history-social-studies', skill: 'word-in-context', difficulty: 'hard', key: 'A',
    passage: 'In the fictional port of Merrow, a “charter” listed which boats could use the covered quay. The document also allowed the harbor clerk to suspend access during repairs, so boat owners treated the list as a permission rule rather than a permanent guarantee.',
    stem: 'As used in the text, “charter” most nearly means',
    answer: 'a formal document setting out rights or rules',
    wrongOptions: [
      { text: 'a boat built for long voyages', trap: 'choosing a nautical sense from the setting', explanation: 'the text says the charter lists permissions; it is not a vessel.' },
      { text: 'a personal letter from one boat owner', trap: 'mistaking a record for correspondence', explanation: 'the document governs access for multiple boats and includes a clerk’s authority.' },
      { text: 'a permanent promise that cannot be changed', trap: 'ignoring the suspension clause', explanation: 'the clerk may suspend access during repairs, so the rule is conditional.' },
    ],
    solution: 'The charter lists which boats may use the quay and grants the clerk a power to suspend access. In this context it is a formal rules document, not a ship, personal letter, or irrevocable promise.',
    strategy: 'Use the document’s stated contents and authority to choose the relevant sense.',
    difficultyEvidence: ['The reader must select the institutional meaning despite the nautical setting.', 'The repair clause prevents interpreting the permission as permanent.'],
  },
  {
    domain: 'craft-and-structure', subject: 'humanities', skill: 'compare-author-claims', difficulty: 'very-hard', key: 'B',
    passage: 'At a fictional oral-history exhibit, editor Salma wants transcript labels to break at a fixed width so their columns align; she says even columns help visitors scan speakers’ names quickly. Poet Iven favors line breaks that preserve speakers’ pauses, even when columns vary, because a pause can signal a change in tone.',
    stem: 'Which comparison best captures the reasons behind Salma’s and Iven’s layout choices?',
    answer: 'Salma values aligned columns for quick scanning; Iven preserves pauses as tone cues.',
    wrongOptions: [
      { text: 'Salma favors preserving vocal pauses, while Iven prioritizes quick name-finding in aligned columns.', trap: 'reversing the reasons', explanation: 'Salma links fixed columns to scanning names; Iven links variable breaks to pauses and tone.' },
      { text: 'Both speakers prefer aligned columns because they make every change in tone easier to identify.', trap: 'assigning one method to both', explanation: 'Iven accepts uneven columns to preserve the pauses that can signal tone changes.' },
      { text: 'Iven wants to remove pauses so the labels can fit the same width as Salma’s.', trap: 'reversing a stated design goal', explanation: 'Iven preserves pauses even when doing so makes columns vary.' },
    ],
    solution: 'Salma says fixed-width columns let visitors scan names quickly. Iven accepts variable columns because preserving a speaker’s pause can signal a tonal change. The key pairs each layout choice with the separate reason its speaker gives.',
    strategy: 'Match each speaker’s proposed layout to the distinct benefit that speaker names.',
    difficultyEvidence: ['The answer must pair two separate design choices with their different stated benefits.', 'The benefits—quick visual scanning and tone interpretation—are not stated together in one summary sentence.', 'The close distractors swap the speakers’ reasons or assign a shared method.'],
  },
  {
    domain: 'craft-and-structure', subject: 'history-social-studies', skill: 'word-in-context', difficulty: 'hard', key: 'D',
    passage: 'A fictional borough’s first seating plan was marked “provisional.” Residents could try it for one month, then send written objections before the council adopted a final arrangement. The temporary label mattered because the benches could still be moved.',
    stem: 'As used in the text, “provisional” most nearly means',
    answer: 'temporary and subject to revision',
    wrongOptions: [
      { text: 'secret from residents', trap: 'confusing temporary status with secrecy', explanation: 'residents are invited to review and object to the plan.' },
      { text: 'complete and unchangeable', trap: 'reversing the review period', explanation: 'the benches may still be moved before a final arrangement is adopted.' },
      { text: 'based on a vote already taken', trap: 'adding an unstated approval process', explanation: 'the passage describes a future review, not a completed vote.' },
    ],
    solution: 'The plan is tried for a month, residents may object, and the benches can still move. Those details show that “provisional” means temporary and open to revision.',
    strategy: 'Translate the label using the actions residents may still take.',
    difficultyEvidence: ['The reader must infer the term from the plan’s review conditions.', 'The final sentence distinguishes revisability from secrecy or final approval.'],
  },
  {
    domain: 'craft-and-structure', subject: 'science', skill: 'evaluate-claim-scope', difficulty: 'very-hard', key: 'A',
    passage: 'In a fictional materials lab, a new paper filter retained more blue dye than the old filter in each of four trials. A preparation log shows that all four samples came from aliquots of one batch, whose grains were within a single measured size range. No trial used another batch or a different grain-size range.',
    stem: 'A report concludes that the new filter will outperform the old one for every blue-dye mixture. Which evaluation is best supported by the result and the preparation log?',
    answer: 'Across four trials, the new filter retained more dye; one batch leaves other grain sizes untested.',
    wrongOptions: [
      { text: 'The four-trial advantage proves the new design should replace the old filter for every untested mixture.', trap: 'generalizing beyond the tested range', explanation: 'the four trials support a measured difference only within one batch and one grain-size range, not a recommendation for every untested mixture.' },
      { text: 'The single-batch setup makes the four-trial comparison unusable.', trap: 'discarding an observed comparison', explanation: 'the shared batch limits generalization but does not erase the reported difference within those trials.' },
      { text: 'The old filter retained more dye in these trials; other grain sizes remain untested.', trap: 'reversing the measured result', explanation: 'the new filter retained more dye in each of the four trials.' },
    ],
    solution: 'The records give a clear result within the tested setup: the new filter retained more dye in all four trials. The log shows that those trials used only one batch and one grain-size range, so the report’s universal claim goes beyond the evidence; performance with other grain sizes remains unknown.',
    strategy: 'Pair the direction and replication of the measured difference with the range of mixtures actually tested, then compare that evidence with the report’s broader claim.',
    difficultyEvidence: ['The answer must combine a four-trial result with a separate preparation log to evaluate a universal claim.', 'The one-batch and one-range details restrict scope without invalidating the observed comparison.', 'The close alternatives either overgeneralize the result, discard it, or reverse its direction.'],
  },
  {
    domain: 'craft-and-structure', subject: 'humanities', skill: 'text-structure', difficulty: 'hard', key: 'B',
    passage: 'An invented architect explains that an entering visitor cannot see the upper flight beyond a landing wall, so the stairwell appears to end there. A mirror at the landing reflects the upper window and part of that flight, making the passage seem to continue farther. The mirror was installed to carry daylight downward, not to create an illusion.',
    stem: 'How does the text develop its point?',
    answer: 'It explains a limited first view, then distinguishes the mirror’s visual effect from its lighting purpose.',
    wrongOptions: [
      { text: 'It lists three separate design failures and proposes repairs.', trap: 'turning description into criticism', explanation: 'the architect explains a visual effect and gives no repair plan.' },
      { text: 'It introduces a mirror, then argues that the stairwell has no window.', trap: 'contradicting the stated feature', explanation: 'the text says the mirror reflects the upper window.' },
      { text: 'It compares two stairwells and concludes that one is safer.', trap: 'inventing a second structure and judgment', explanation: 'only one stairwell is described and no safety claim appears.' },
    ],
    solution: 'The text first explains that a wall blocks the upper flight from an entering visitor’s view. The mirror then reveals a reflected view of that flight, changing the impression; the final sentence gives the mirror’s actual lighting purpose.',
    strategy: 'Trace the sequence of claims rather than treating each design detail as a separate topic.',
    difficultyEvidence: ['The reader must distinguish a visual effect from the architect’s design purpose.', 'The final sentence qualifies the mirror explanation rather than contradicting it.'],
  },
  {
    domain: 'craft-and-structure', subject: 'history-social-studies', skill: 'synthesize-records', difficulty: 'very-hard', key: 'A',
    passage: 'A fictional depot ledger marks the east door “closed” during the first week of a strike. A station keeper’s later letter says the door remained locked after the strike ended because the new schedule sent every evening train to the west platform. Neither source says whether passengers asked for the east door to reopen.',
    stem: 'Which conclusion is best supported by both sources?',
    answer: 'The ledger dates closure; the letter explains continuation, leaving passenger wishes unknown.',
    wrongOptions: [
      { text: 'The east door reopened as soon as the strike ended.', trap: 'reversing the later account', explanation: 'the keeper says it stayed locked after the strike.' },
      { text: 'Passengers demanded that the east door remain closed.', trap: 'inventing a public preference', explanation: 'the sources explicitly do not say whether passengers requested reopening.' },
      { text: 'The strike caused the west platform schedule to be adopted.', trap: 'assigning causation across the timeline', explanation: 'the letter describes the later schedule but does not link it causally to the strike.' },
    ],
    solution: 'The ledger ties closure to the strike’s first week, while the keeper’s letter says the door remained locked later under a schedule routing evening trains west. The sources offer that later explanation but leave passenger preferences unstated.',
    strategy: 'Separate the initial closure’s timing from the later schedule reason, and preserve what the sources omit.',
    difficultyEvidence: ['The answer separates the ledger’s timing for the initial closure from the letter’s later schedule explanation.', 'It avoids treating the strike’s timing as proof of why the initial closure began.', 'The final sentence rules out claims about passenger preference.'],
  },
  {
    domain: 'information-and-ideas', subject: 'humanities', skill: 'interpret-comparison', difficulty: 'very-hard', key: 'C',
    passage: 'In a fictional library redesign, the north room received movable lamps while the south room received wider tables. Logs from the same month show similar visit lengths in both rooms. Staff notes from the north room describe frequent changes in reading position, but no comparable position count survives for the south room. The archive has no pre-redesign records or individual-level tracking.',
    stem: 'An analyst claims the movable lamps caused north-room visitors to change positions more often than south-room visitors while visit lengths stayed the same. Which assessment best fits the records?',
    answer: 'Logs show similar visit lengths and frequent north-room shifts; absent south-room counts and a baseline, a lamp effect cannot be isolated.',
    wrongOptions: [
      { text: 'The analyst is right because similar visit lengths prove the lamps changed north-room behavior without affecting duration.', trap: 'treating similar outcomes as proof of the proposed cause', explanation: 'similar lengths do not isolate the lamps, and no before-and-after records exist.' },
      { text: 'The records show that every north-room visitor moved more often than every south-room visitor.', trap: 'turning an unpaired note into a universal comparison', explanation: 'there is no comparable south-room count or individual-level tracking.' },
      { text: 'The analyst is wrong because the wider south-room tables made visitors stay longer than those in the north room.', trap: 'inventing a duration difference and cause', explanation: 'the logs report similar visit lengths; they do not link table width to a longer stay.' },
    ],
    solution: 'The logs establish similar visit lengths, and staff notes describe frequent north-room position changes. They provide no comparable south-room count, no before-and-after baseline, and no individual tracking. Since the rooms also received different redesigns, the records neither verify the analyst’s cross-room comparison nor isolate lamps as a cause.',
    strategy: 'Separate the recorded duration and position evidence from the analyst’s cross-room causal claim.',
    difficultyEvidence: ['The answer combines logs on visit length with staff notes about north-room position changes.', 'There is no comparable south-room position count, so the analyst’s cross-room comparison is not established.', 'Different room changes and no baseline prevent attributing the observation to the lamps.'],
  },
  {
    domain: 'information-and-ideas', subject: 'science', skill: 'draw-inference-from-controls', difficulty: 'hard', key: 'C',
    passage: 'A fictional workshop tested two varnishes on matching wooden strips. Both strips were dried in the same cabinet, but the strip with varnish R was brushed along the grain and the strip with varnish S across it. R showed fewer streaks, so the team plans another pair with the brush direction held constant.',
    stem: 'Why does the team plan a second pair of strips?',
    answer: 'To separate the varnish effect from a possible effect of brush direction.',
    wrongOptions: [
      { text: 'To test whether the strips need different drying cabinets.', trap: 'ignoring the shared condition', explanation: 'both strips already dried in the same cabinet.' },
      { text: 'To confirm that varnish S always creates fewer streaks.', trap: 'reversing the measured outcome', explanation: 'the first test found fewer streaks on the strip with varnish R.' },
      { text: 'To show that brush direction has no effect on streaking.', trap: 'assuming the conclusion before the test', explanation: 'the new pair is needed because direction differed and may matter.' },
    ],
    solution: 'The first comparison changed both varnish and brush direction, while holding drying conditions constant. A second pair with direction fixed can help distinguish a varnish difference from a direction effect.',
    strategy: 'Identify the variable that changed together with the treatment and the variable the planned test will hold constant.',
    difficultyEvidence: ['The reader must distinguish one controlled condition from one confounded condition.', 'The team is planning to resolve uncertainty, not confirm an assumed result.'],
  },
  {
    domain: 'information-and-ideas', subject: 'history-social-studies', skill: 'compare-recorded-claims', difficulty: 'hard', key: 'B',
    passage: 'A fictional neighborhood newsletter says a shared courtyard was usually quiet before noon. A caretaker’s calendar records deliveries on four mornings, while a resident’s letter mentions only one noisy delivery. The documents cover different months and do not count ordinary conversations.',
    stem: 'Which statement is best supported by the sources?',
    answer: 'The documents record some morning deliveries but do not establish how often the courtyard was noisy overall.',
    wrongOptions: [
      { text: 'The courtyard was noisy every morning before noon.', trap: 'generalizing a small count', explanation: 'four delivery entries and one letter do not show that noise occurred every morning.' },
      { text: 'The caretaker’s calendar and resident’s letter directly contradict each other.', trap: 'treating different samples as incompatible', explanation: 'the sources cover different months and the letter mentions only one delivery.' },
      { text: 'The newsletter proves that no deliveries arrived before noon.', trap: 'reading “usually quiet” as “always silent”', explanation: 'the calendar records deliveries and “usually” allows exceptions.' },
    ],
    solution: 'The calendar and letter mention deliveries, but the records cover different months and omit ordinary conversations. They establish some events, not the overall frequency of noise.',
    strategy: 'Compare each source’s time span and what it actually counts before judging agreement.',
    difficultyEvidence: ['The reader must reconcile an aggregate description with event records.', 'Different months and omitted conversations limit what can be inferred about frequency.'],
  },
  {
    domain: 'information-and-ideas', subject: 'humanities', skill: 'evaluate-curatorial-claim', difficulty: 'very-hard', key: 'D',
    passage: 'A fictional textile exhibit places two woven panels side by side. The guide says their repeated border pattern suggests a shared workshop, but it also notes that only one panel retains its original edge. The guide calls the pairing a question for visitors, not proof of common makers.',
    stem: 'Which choice best explains why the guide treats the pairing as suggestive rather than conclusive?',
    answer: 'The matching pattern supports a possible connection, while the incomplete evidence cannot establish common makers.',
    wrongOptions: [
      { text: 'The panels have no repeated features that visitors can compare.', trap: 'denying the stated similarity', explanation: 'the guide explicitly identifies a repeated border pattern.' },
      { text: 'The original edge on both panels proves that they came from one workshop.', trap: 'reversing the condition and overclaiming', explanation: 'only one panel retains an original edge, and the guide rejects proof of common makers.' },
      { text: 'The guide believes visitors should not compare the panels.', trap: 'misreading a question as a prohibition', explanation: 'the pairing is presented for visitors to consider, not forbidden.' },
    ],
    solution: 'The repeated border is evidence for a possible relationship, but only one panel keeps its original edge and the guide expressly withholds proof of shared makers. The pairing invites an inference without settling it.',
    strategy: 'State both the evidence that motivates the pairing and the limitation that keeps it tentative.',
    difficultyEvidence: ['The answer must preserve the repeated pattern as real evidence.', 'The missing original edge makes the source comparison incomplete.', 'The guide’s wording distinguishes an invitation to infer from a demonstrated conclusion.'],
  },
  {
    domain: 'information-and-ideas', subject: 'history-social-studies', skill: 'limit-a-generalization', difficulty: 'hard', key: 'D',
    passage: 'A fictional register records that five of seven workers at a small print shop joined an evening class. The shop owner says the class was popular among staff, but no register survives for other shops or for workers who chose not to enroll.',
    stem: 'Which statement is best supported by the passage?',
    answer: 'Five of seven recorded shop workers enrolled.',
    wrongOptions: [
      { text: 'Most workers in the town joined evening classes.', trap: 'generalizing beyond one shop', explanation: 'the passage includes no records from other workplaces.' },
      { text: 'The class had unanimous support at the print shop.', trap: 'turning a favorable description into unanimous opinion', explanation: '“Popular” does not mean unanimous, and the register records enrollment rather than every worker’s view.' },
      { text: 'Workers who did not enroll opposed education.', trap: 'assigning motives to nonparticipants', explanation: 'the register records enrollment only; it gives no reason or opinion for the two workers who did not enroll.' },
    ],
    solution: 'Five of the seven workers listed in this shop’s register enrolled, so a majority of the recorded workers did. Enrollment does not show what the two non-enrollees thought about the class, and the record cannot establish a townwide pattern.',
    strategy: 'Keep the claim within the population named in the record.',
    difficultyEvidence: ['The reader must translate a small fraction into a majority claim.', 'The archive’s missing populations limit broader claims.'],
  },
  {
    domain: 'information-and-ideas', subject: 'literature', skill: 'infer-character-motive', difficulty: 'very-hard', key: 'B',
    passage: 'In a fictional story, Leva returns a borrowed key in a plain envelope instead of handing it to the neighbor. She writes no explanation, but folds the envelope around the small brass tag the neighbor once used to label each room in their shared house.',
    stem: 'Which inference about Leva is best supported by the details?',
    answer: 'She is communicating through a remembered object while avoiding a direct conversation.',
    wrongOptions: [
      { text: 'She has forgotten which room the key opens.', trap: 'mistaking a meaningful label for confusion', explanation: 'the brass tag recalls a labeling practice but does not show she forgot the key’s use.' },
      { text: 'She intends to keep the neighbor’s key permanently.', trap: 'reversing the action', explanation: 'she returns the key in the envelope.' },
      { text: 'She wants the neighbor to move back into the house immediately.', trap: 'turning a memory into a demand', explanation: 'the passage shows a symbolic gesture, not a request or timeline.' },
    ],
    solution: 'Leva returns the key but wraps it with a tag tied to the neighbor’s past labeling habit. The gesture communicates memory indirectly, while the choice not to hand it over avoids face-to-face exchange; the text does not establish a specific demand.',
    strategy: 'Combine the concrete delivery choice with the object’s remembered meaning, without inventing a future plan.',
    difficultyEvidence: ['The inference depends on both the indirect return and the tag’s shared history.', 'The correct answer captures a communicative act but does not claim a specific requested outcome.', 'Several alternatives turn the symbolic detail into an unsupported practical motive.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'science', skill: 'notes-synthesis', difficulty: 'hard', key: 'B',
    passage: 'Fictional study notes: a paper hinge was folded from one sheet; a second fold doubled its thickness near the pin; the hinge held a flap open for longer than a single-layer hinge; the student wants a project title that highlights the design change and result.',
    stem: 'Which choice best accomplishes the student’s goal?',
    answer: 'A doubled fold helps a paper hinge hold a flap open longer.',
    wrongOptions: [
      { text: 'A paper hinge can be made from a sheet.', trap: 'omitting the tested change and result', explanation: 'the notes ask for a title that highlights both the doubled fold and longer hold.' },
      { text: 'The pin was the only part that changed between the two hinges.', trap: 'inventing a changed feature', explanation: 'the notes identify an added fold, not a pin change.' },
      { text: 'A single-layer hinge held the flap open longer than every other design.', trap: 'reversing the result and overgeneralizing', explanation: 'the doubled fold outlasted a single-layer hinge in the described comparison.' },
    ],
    solution: 'The title names the doubled fold and the longer hold, the two details required by the goal. The remaining choices omit the design change, invent a pin change, or reverse the comparison.',
    strategy: 'Match the title to both requested components: the design change and the observed result.',
    difficultyEvidence: ['The goal requires a concise synthesis of method and outcome.', 'The notes describe a comparison, not a universal claim about every design.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'science', skill: 'revise-for-precision', difficulty: 'very-hard', key: 'C',
    passage: 'A fictional sensor trial found fewer missed readings after a technician changed the sampling interval. The trial used one sensor model in a quiet room. The team’s draft conclusion says the new interval “solves missed readings,” though the notes list outdoor vibration as an untested condition.',
    stem: 'Which revision best makes the conclusion precise and consistent with the notes?',
    answer: 'In the quiet-room trial, the new interval reduced missed readings for the tested sensor model.',
    wrongOptions: [
      { text: 'The new interval solves missed readings for all sensor models in every setting.', trap: 'broadening an overclaim', explanation: 'the trial used one model in a quiet room and did not test vibration.' },
      { text: 'The trial could not determine whether any readings were missed.', trap: 'discarding the measured result', explanation: 'the notes report fewer missed readings after the interval changed.' },
      { text: 'Outdoor vibration caused the missed readings in the quiet-room trial.', trap: 'treating an untested condition as an observed cause', explanation: 'outdoor vibration is explicitly listed as untested.' },
    ],
    solution: 'The revision retains the observed reduction while naming the quiet-room condition and tested model. It removes the unsupported universal claim and does not turn the untested outdoor condition into a cause.',
    strategy: 'Preserve the measured direction of the result and state the limits of the test.',
    difficultyEvidence: ['The revision must retain a positive result while narrowing its scope.', 'The reader must keep an untested condition separate from observed evidence.', 'The original wording overclaims, while one distractor wrongly erases the result.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'humanities', skill: 'logical-transition', difficulty: 'hard', key: 'B',
    passage: 'A fictional print studio tested a pale ink on both smooth and rough paper. The ink remained readable on the smooth sheets. ____ on rough sheets, the texture broke several letters into disconnected marks.',
    stem: 'Which choice completes the text with the most logical transition?',
    answer: 'By contrast,',
    wrongOptions: [
      { text: 'As a result,', trap: 'asserting an unsupported causal sequence', explanation: 'the sentence compares outcomes across surfaces rather than describing one outcome causing another.' },
      { text: 'For instance,', trap: 'using an example marker for a contrast', explanation: 'the rough-paper result differs from the smooth-paper result.' },
      { text: 'Likewise,', trap: 'claiming similarity between opposite outcomes', explanation: 'readability on smooth paper contrasts with broken marks on rough paper.' },
    ],
    solution: 'The second sentence contrasts with the readable result on smooth paper, so “By contrast” accurately signals the difference on rough sheets.',
    strategy: 'Name the relationship between the two surfaces’ outcomes before choosing the transition.',
    difficultyEvidence: ['The reader must distinguish contrast from example, consequence, and similarity.', 'The two outcomes are opposite in readability.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'literature', skill: 'sentence-placement', difficulty: 'very-hard', key: 'A',
    passage: 'In a fictional novel, a child leaves one mitten on the windowsill each winter. Her father returns the mitten to a drawer, and she places it back by morning. ____ The narrator never says whether the child expects a visitor or simply prefers the view from the sill.',
    stem: 'Which sentence best completes the text?',
    answer: 'The repeated exchange makes the window a place where waiting can remain unexplained.',
    wrongOptions: [
      { text: 'The father eventually discovers a second mitten under the floorboards.', trap: 'adding an unmentioned object and plot event', explanation: 'the passage mentions one mitten and gives no discovery.' },
      { text: 'The child stops using the windowsill after the first winter.', trap: 'contradicting the repeated action', explanation: 'the mitten is returned to the sill each morning, continuing the pattern.' },
      { text: 'The father tells the child exactly who will arrive and when.', trap: 'resolving an explicit uncertainty', explanation: 'the final sentence says the narrator never explains the child’s expectation.' },
    ],
    solution: 'The missing sentence interprets the repeated return-and-replace pattern while leaving the child’s motive uncertain, as the final sentence requires.',
    strategy: 'Bridge the repeated action to the final statement about unresolved motive.',
    difficultyEvidence: ['The sentence must interpret a repeated pattern rather than add a new event.', 'It must preserve the uncertainty explicitly stated afterward.', 'The strongest distractors would resolve or contradict that uncertainty.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'history-social-studies', skill: 'precise-summary', difficulty: 'hard', key: 'A',
    passage: 'A fictional market’s first rule required stalls to clear the north lane by sunset. After complaints from cart owners, the committee allowed handcarts to remain if they were parked against the wall, but the rule still kept the central path open.',
    stem: 'Which choice best summarizes the committee’s revision?',
    answer: 'It allowed a limited exception for handcarts while preserving the open central path.',
    wrongOptions: [
      { text: 'It removed every restriction on carts after sunset.', trap: 'expanding a narrow exception', explanation: 'handcarts may remain only if parked against the wall.' },
      { text: 'It required all stalls to move into the central path.', trap: 'reversing the protected space', explanation: 'the stated purpose was to keep the central path open.' },
      { text: 'It ignored cart owners and kept the rule unchanged.', trap: 'omitting the revision', explanation: 'the committee changed the rule by allowing handcarts under a condition.' },
    ],
    solution: 'The committee permitted handcarts to remain against the wall but retained the open central path. The summary must include both the exception and the constraint.',
    strategy: 'Capture the change and the part of the original goal that remains.',
    difficultyEvidence: ['The summary must preserve both a new exception and a continuing restriction.', 'The passage frames the revision as a response, but does not eliminate the original access goal.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'literature', skill: 'logical-completion', difficulty: 'hard', key: 'C',
    passage: 'In a fictional scene, the baker writes tomorrow’s menu on a paper bag before closing. Her apprentice copies the list into a notebook, then leaves the bag on the counter. At dawn, the baker reads the faded ink and changes only the item the rain touched.',
    stem: 'Which choice best completes the text by emphasizing the apprentice’s role?',
    answer: 'The notebook preserves the plan, while the bag remains a working draft exposed to the shop’s conditions.',
    wrongOptions: [
      { text: 'The apprentice decides to discard every menu before the baker returns.', trap: 'inventing an action', explanation: 'the apprentice copies the menu and leaves the bag for the baker.' },
      { text: 'The baker refuses to change the menu under any circumstances.', trap: 'contradicting the dawn revision', explanation: 'she changes the item affected by rain.' },
      { text: 'The rain rewrites the entire menu before anyone can read it.', trap: 'expanding a limited effect', explanation: 'only one item’s ink is touched, and the baker reads the list.' },
    ],
    solution: 'The apprentice’s notebook records the plan, while the paper bag stays exposed and can be revised when rain affects one item. This distinction captures the apprentice’s preservation role without claiming the draft is discarded or wholly altered.',
    strategy: 'Connect the apprentice’s copying action to the difference between a record and the working list.',
    difficultyEvidence: ['The answer synthesizes the apprentice’s action with the later revision.', 'It must preserve the limited effect of the rain rather than exaggerate it.'],
  },
  {
    domain: 'information-and-ideas', subject: 'science', skill: 'scope-of-observation', difficulty: 'very-hard', key: 'B',
    passage: 'A fictional sound lab arranged speakers along three routes. Volunteers chose where to pause while hearing the same recording at the same volume. The technician changed only the route between speakers; logs show stop counts shifted, but no preference survey was collected.',
    stem: 'Which conclusion is best supported by the observations?',
    answer: 'The route arrangement corresponded with different stop counts, but the logs do not reveal whether volunteers preferred a route.',
    wrongOptions: [
      { text: 'Changing the speaker route altered the recording volume for every volunteer.', trap: 'contradicting a controlled feature', explanation: 'the passage says the same recording played at the same volume.' },
      { text: 'Every volunteer preferred the route with the greatest number of stops.', trap: 'claiming an unmeasured preference', explanation: 'the logs count stops, but the team collected no preference survey.' },
      { text: 'The route with more stops was the only route used by the group.', trap: 'turning a comparison into an exclusive choice', explanation: 'volunteers used three routes, and the text gives no single-route result.' },
    ],
    solution: 'Only the route changed; the recording and volume stayed the same, and the logs show that stop counts shifted. Because the team did not ask for preferences, the observations support a relationship between route and stopping pattern but not a preference claim.',
    strategy: 'Separate the measured behavior from the unmeasured preference, and preserve the controlled features.',
    difficultyEvidence: ['The answer combines the changed route with a held-constant recording and volume.', 'The reported outcome is stop count, while preference is explicitly unmeasured.', 'The inference must avoid converting an observed difference into an individual preference or universal cause.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'history-social-studies', skill: 'comma-before-coordinating-conjunction', difficulty: 'hard', key: 'A',
    passage: 'A fictional neighborhood survey asked residents how a narrow alley appeared on maps. The register keeps all three spellings beside the version approved by the council. The archive notes that only the form from the oldest tax map matched every household petition.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “The survey recorded three spellings for the alley ____ but only the form on the oldest tax map matched every petition.”',
    answer: ',',
    wrongOptions: [
      { text: ';', trap: 'using a semicolon before a coordinating conjunction', explanation: 'a semicolon does not replace the comma that precedes the coordinating conjunction “but” in this compound sentence.' },
      { text: ':', trap: 'using a colon before a coordinating conjunction', explanation: 'the second independent clause is joined to the first with “but”; it is not a colon-introduced explanation.' },
      { text: '.', trap: 'ending the sentence before a lowercase conjunction', explanation: 'a period would strand the lowercase “but” clause instead of joining the two independent clauses.' },
    ],
    solution: 'The blank joins two independent clauses with the coordinating conjunction “but.” Standard punctuation places a comma before “but”; the semicolon, colon, and period choices do not work with the lowercase conjunction in this sentence.',
    strategy: 'Check whether both sides of the conjunction are independent clauses, then place the comma before “but.”',
    difficultyEvidence: ['The reader must distinguish a compound sentence from a list of alley spellings.', 'The lowercase conjunction rules out a sentence break, while the other punctuation choices do not correctly join the clauses.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'humanities', skill: 'parallel-structure', difficulty: 'very-hard', key: 'D',
    passage: 'At a fictional sound exhibit, visitors may approach a doorway speaker, stand beside a curtain, or walk toward the back wall. The guide says the echo changes with distance, but following the route is optional.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “The guide asks visitors to listen at the doorway, to pause beside the curtain, and ____ the changing echo.”',
    answer: 'to note',
    wrongOptions: [
      { text: 'noting', trap: 'mixing gerund and infinitive forms', explanation: 'the first two actions are introduced by “to,” so the third should match.' },
      { text: 'they note', trap: 'adding a clause to a verb series', explanation: 'the sentence calls for a third verb phrase parallel to the first two.' },
      { text: 'the note of', trap: 'substituting a noun phrase for an action', explanation: 'the series lists actions visitors are asked to perform.' },
    ],
    solution: 'The series uses infinitives—“to listen” and “to pause”—so “to note” completes the parallel structure. The optional nature of the route does not change its grammar.',
    strategy: 'Match the form of the third coordinated action to the first two.',
    difficultyEvidence: ['The reader must track a three-part infinitive series.', 'The sentence’s optional-route detail could distract from the local grammatical pattern.', 'The options test form, clause, and part-of-speech errors.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'literature', skill: 'pronoun-reference', difficulty: 'hard', key: 'D',
    passage: 'In a fictional story, the twins exchange notebooks before each winter journey. One notebook contains a list of places to stop; the other contains blank pages. At the station, both sisters choose the blank notebook because ____ want to record what they see.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English?',
    answer: 'they',
    wrongOptions: [
      { text: 'it', trap: 'using a pronoun for the notebook', explanation: 'the subject of “want” is the two sisters, not the singular notebook.' },
      { text: 'she', trap: 'using a singular pronoun for a plural subject', explanation: 'both sisters choose the notebook and act together.' },
      { text: 'their', trap: 'using a possessive determiner as a subject', explanation: 'the blank needs a subject pronoun before “want.”' },
    ],
    solution: '“Both sisters” is plural and performs the action “want,” so the subject pronoun is “they.” “Their” is possessive and cannot serve as the subject in this sentence.',
    strategy: 'Identify who wants to record what they see, then choose a pronoun with matching number and grammatical role.',
    difficultyEvidence: ['The reader must follow reference past the nearby singular noun “notebook.”', 'The choices test number and pronoun case.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'science', skill: 'agreement-with-interrupting-phrase', difficulty: 'hard', key: 'A',
    passage: 'In a fictional lab, a sensor trace is compared after each trial. The narrow band of readings, despite two temporary spikes during calibration, remained within the range the team set before the run, according to the final log.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “The band of readings, despite two temporary spikes during calibration, ____ within the preselected range during the completed run.”',
    answer: 'remained',
    wrongOptions: [
      { text: 'remain', trap: 'using the base form for a completed past event', explanation: 'the sentence states that the run has ended, so the verb must be past tense.' },
      { text: 'remains', trap: 'shifting into present tense', explanation: 'the completed run is a past event, not a current general condition.' },
      { text: 'have remained', trap: 'using plural agreement and present perfect', explanation: 'the head subject “band” is singular, and the completed-run marker calls for simple past.' },
    ],
    solution: 'The head subject is singular “band”; the nearby plural “readings” is inside an of-phrase, and “despite two temporary spikes” is interrupting. “During the completed run” fixes the sentence in the past, so “remained” is the only matching choice.',
    strategy: 'Ignore the modifiers, identify the head subject, and use the completed-time marker.',
    difficultyEvidence: ['The singular head subject is separated from the blank by plural nouns and an interrupting phrase.', 'The completed-run marker excludes present and present-perfect forms.', 'The distractors target number and tense separately.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'humanities', skill: 'agreement-with-concession-clause', difficulty: 'very-hard', key: 'A',
    passage: 'An invented conservator’s catalog distinguishes the original frame from a later painted border. It compares two panels under the same lamp, then records the conservator’s conclusion separately from the curator’s estimate of age.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “During the completed catalog review, the two painted borders, although each had a different edge pattern, ____ classified as separate additions.”',
    answer: 'were',
    wrongOptions: [
      { text: 'was', trap: 'using singular agreement with a plural subject', explanation: 'the head subject “borders” is plural; nearby “each” belongs to the concession clause.' },
      { text: 'are', trap: 'shifting from the completed review to present tense', explanation: '“During the completed catalog review” fixes the classification in the past.' },
      { text: 'is', trap: 'using singular agreement and present tense', explanation: 'the subject is plural, and the completed review calls for past tense.' },
    ],
    solution: 'The main-clause subject “borders” is plural; “each” is the singular subject inside the concession clause and does not control the blank. Because the review is explicitly completed, the plural past-tense verb “were” is required.',
    strategy: 'Set aside the concession clause, find the plural head subject, and match the completed-time cue.',
    difficultyEvidence: ['The plural main subject is separated from the blank by a clause whose subject is singular “each.”', 'The completed-review cue distinguishes past forms from present forms.', 'The four one-word choices balance number and tense rather than making the key the only plural form.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'literature', skill: 'modifier-placement', difficulty: 'hard', key: 'D',
    passage: 'In a fictional fable, the fox carries a cracked bell through the orchard. At each dip, the bell rings; the household is asleep, and the fox is choosing a route with no dips. The bell cannot be muffled, so any dip would wake the household.',
    stem: 'Which choice completes the sentence so that it conforms to Standard English and is consistent with the fable? “____ the fox chooses the level path around the sleeping household.”',
    answer: 'Hoping to avoid waking the household,',
    wrongOptions: [
      { text: 'The sleeping house,', trap: 'dangling opening noun phrase', explanation: 'the following subject is the fox, not the house that might be woken.' },
      { text: 'Because the bell had fallen silent,', trap: 'contradicting the bell’s stated behavior', explanation: 'the passage says the bell rings at every dip and cannot be muffled.' },
      { text: 'After the household had awakened,', trap: 'reversing the stated timing', explanation: 'the household is asleep while the fox chooses the route.' },
    ],
    solution: 'The purpose phrase modifies the fox, the subject that follows, and matches the explicit facts that the household is asleep and every dip makes the bell ring. “The sleeping house” dangles; the other clauses contradict the bell’s behavior or the household’s state.',
    strategy: 'Attach the modifier to the actor and test each causal or time clause against the passage.',
    difficultyEvidence: ['The opening phrase must modify the fox rather than the nearest noun.', 'Two grammatical subordinate-clause alternatives contradict explicit facts about the bell and household.', 'The inference must connect the route choice to the stated risk of waking the household.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'literature', skill: 'tense-consistency', difficulty: 'hard', key: 'A',
    passage: 'In a fictional diary entry, Nila describes finding a note beneath the floorboard. She says the paper ____ there for years, since its edges had yellowed before she lifted it, though she cannot tell who wrote it.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English?',
    answer: 'had been hidden',
    wrongOptions: [
      { text: 'is hiding', trap: 'using an active present verb for a passive past event', explanation: 'the paper receives the action and the diary describes a discovery in the past.' },
      { text: 'will be hidden', trap: 'shifting the event into the future', explanation: 'Nila already found the paper and its edges had yellowed.' },
      { text: 'has hide', trap: 'using an incorrect participle form', explanation: 'the perfect construction requires “hidden,” not “hide.”' },
    ],
    solution: 'The paper was hidden before Nila found it, so past perfect passive “had been hidden” marks the earlier event and the paper’s role as receiver of the action.',
    strategy: 'Order the hiding and discovery events, then check whether the subject performs or receives the action.',
    difficultyEvidence: ['The reader must order two past events and choose a passive construction.', 'The nearby “had yellowed” signals a past timeline but does not itself supply the needed verb form.'],
  },
];

export const EXAM_11_RW_MODULE_2: readonly ReadingWritingMultipleChoiceQuestion[] = Object.freeze(
  MODULE_2_DRAFTS.map((draft, index) => item(index + 1, draft)),
);
