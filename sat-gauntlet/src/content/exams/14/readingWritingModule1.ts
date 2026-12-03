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
  label: 'Original hypothetical passage written for this exam; all people, institutions, and events are invented.',
});

function buildItem(index: number, draft: ItemDraft): ReadingWritingMultipleChoiceQuestion {
  const choices = {} as Record<ChoiceLetter, string>;
  const distractorRationales: Partial<Record<ChoiceLetter, string>> = {};
  let wrongIndex = 0;

  for (const letter of ['A', 'B', 'C', 'D'] as const) {
    if (letter === draft.key) choices[letter] = draft.answer;
    else {
      const wrong = draft.wrongOptions[wrongIndex++]!;
      choices[letter] = wrong.text;
      distractorRationales[letter] = 'Trap: ' + wrong.trap + ' — ' + wrong.explanation;
    }
  }

  const { key, answer: _answer, wrongOptions: _wrongOptions, ...content } = draft;
  const question = buildMcQuestion({
    ...content,
    id: 'sat14-rw-m1-' + String(index).padStart(2, '0'),
    examId: 14,
    section: 'reading-writing',
    module: 1,
    source: SOURCE,
    choices,
    correctAnswer: key,
    distractorRationales,
  });
  if (question.section !== 'reading-writing') throw new Error('Exam 14 RW builder returned a non-RW question.');
  return question;
}

const DRAFTS: readonly ItemDraft[] = [
  {
    domain: 'craft-and-structure', subject: 'science', skill: 'word-in-context', difficulty: 'hard', key: 'C',
    passage: 'In a fictional study of a moth-borne parasite, biologists call the moth a vector. The parasite develops inside the moth, which transfers it when feeding; the moth is not the organism in which the parasite causes its most damaging effects.',
    stem: 'As used in the text, “vector” most nearly means',
    answer: 'an organism carrying a parasite between hosts',
    wrongOptions: [
      { text: 'the parasite’s primary host, where it causes the most harm', trap: 'confusing transmission with the site of greatest impact', explanation: 'the passage explicitly distinguishes the moth from the host where the parasite has its most damaging effects.' },
      { text: 'a trait that makes the parasite more harmful', trap: 'treating a carrier as a biological characteristic', explanation: 'the moth transfers the parasite; the text does not describe a trait or change in its harmfulness.' },
      { text: 'a barrier that prevents the parasite from spreading', trap: 'reversing the carrier’s role', explanation: 'the moth transfers the parasite while feeding, so it enables movement rather than blocking it.' },
    ],
    solution: 'The moth carries the parasite and transfers it while feeding, but the parasite’s worst effects occur in another host. Here, “vector” names the organism that moves a pathogen between hosts.',
    strategy: 'Separate the organism that transmits a pathogen from the organism in which it causes disease.',
    difficultyEvidence: ['The reader must distinguish a carrier from the host where the parasite develops its most damaging effects.', 'The passage gives both the transfer mechanism and an explicit limit on what the moth is, preventing a broad “host” definition.'],
  },
  {
    domain: 'craft-and-structure', subject: 'history-social-studies', skill: 'rhetorical-purpose', difficulty: 'hard', key: 'B',
    passage: 'A fictional historian compares a railway company’s published timetable with a conductor’s pocket copy. The conductor has penciled a later departure beside one stop, but the historian notes that the copy is undated and may record a temporary delay rather than a permanent schedule change.',
    stem: 'Why does the historian mention that the pocket copy is undated?',
    answer: 'To limit what the penciled departure can establish about the company’s schedule',
    wrongOptions: [
      { text: 'To show that the published timetable was copied from the conductor’s notes', trap: 'reversing the direction of evidence', explanation: 'the historian compares two documents but does not say that one was copied from the other.' },
      { text: 'To establish that the conductor lacked authority to record delays', trap: 'inferring a rule about the conductor’s job', explanation: 'nothing in the passage addresses the conductor’s authority to make notes.' },
      { text: 'To prove that the railway permanently changed its departure time', trap: 'turning an undated notation into a lasting policy', explanation: 'the historian explicitly says the notation may describe a temporary delay.' },
    ],
    solution: 'Without a date, the penciled time cannot be securely tied to the company’s regular schedule. It may record a one-time delay, so the historian treats it as limited evidence rather than proof of a permanent change.',
    strategy: 'Connect the document’s missing date to the specific historical claim it can or cannot support.',
    difficultyEvidence: ['The reader must distinguish an individual notation from an official schedule.', 'The passage offers two explanations—permanent change and temporary delay—and the absent date prevents choosing the broader one.'],
  },
  {
    domain: 'craft-and-structure', subject: 'humanities', skill: 'compare-author-claims', difficulty: 'very-hard', key: 'D',
    passage: 'Two fictional film scholars assess a director’s jump cuts. Maren argues that the abrupt edits make the viewer notice the act of selection, since each cut removes time that a continuous shot would preserve. Olan agrees that the cuts are conspicuous but says their main effect is to make routine actions feel compressed.',
    stem: 'How does Olan’s claim differ from Maren’s?',
    answer: 'Olan emphasizes compressed duration, while Maren emphasizes the edits’ visibility as editorial choices.',
    wrongOptions: [
      { text: 'He calls the edits inconspicuous, whereas Maren says they interrupt viewers’ sense of continuous time.', trap: 'mistaking a difference in emphasis for a disagreement about conspicuousness', explanation: 'Olan agrees the cuts attract attention; the scholars differ over the effect of that attention.' },
      { text: 'He claims continuous shots compress routine actions more than jump cuts do, reversing Maren’s comparison.', trap: 'reversing the comparison', explanation: 'Maren says continuous shots would preserve time; Olan describes jump cuts as compressing routine actions.' },
      { text: 'He treats the cuts as accidental, whereas Maren says the director planned them deliberately in advance.', trap: 'inventing a claim about intention', explanation: 'neither scholar questions whether the edits were intentional.' },
    ],
    solution: 'Maren focuses on how an abrupt edit exposes the editor’s selection by making omitted time noticeable. Olan shifts attention to the experience of duration: routine actions feel compressed. Both agree the edits attract attention.',
    strategy: 'Hold the scholars’ shared observation constant, then compare the effect each says it produces.',
    difficultyEvidence: ['The reader must preserve the scholars’ agreement that the edits are conspicuous while identifying their different explanations of the effect.', 'One claim concerns awareness of selection; the other concerns experienced duration, a distinction the distractors collapse or reverse.', 'The passage gives no basis for claims about accident, continuous-shot length, or every scene.'],
  },
  {
    domain: 'craft-and-structure', subject: 'literature', skill: 'function-of-sentence', difficulty: 'very-hard', key: 'A',
    passage: 'In a fictional novel, apprentice glassmaker Teren says he will leave the workshop after the winter orders are filled. When the furnace falters, he is the first to notice its changed pitch; later, he asks the master to teach him how to judge a batch before it cools. He still does not withdraw his earlier statement.',
    stem: 'What role does the final sentence play in the passage?',
    answer: 'It limits the implication of Teren’s request by leaving his decision to stay or leave unresolved.',
    wrongOptions: [
      { text: 'It confirms that Teren has chosen to remain at the workshop after the winter orders are filled.', trap: 'turning interest in the craft into a settled plan', explanation: 'The final sentence says Teren has not withdrawn his earlier statement about leaving.' },
      { text: 'It explains that Teren noticed the furnace because the master had asked him to take over its care.', trap: 'adding a cause for Teren’s observation', explanation: 'The passage gives no instruction from the master before Teren notices the change.' },
      { text: 'It shifts the account to a later period when Teren has already left the workshop.', trap: 'mistaking a qualification for a time jump', explanation: 'The final sentence returns to Teren’s earlier statement and supplies no later event.' },
    ],
    solution: 'Teren’s attention to the furnace and request for instruction suggest growing engagement. The final sentence checks the reader from treating those actions as a final choice: his earlier plan to leave remains in place, so the outcome is unresolved.',
    strategy: 'Relate the final sentence to the two actions immediately before it, then identify what conclusion it limits.',
    difficultyEvidence: ['The reader must connect Teren’s attention to a subtle sound and his request for instruction before interpreting the final qualification.', 'The final sentence changes how those actions can be read without erasing them or supplying a new decision.', 'The passage’s ending preserves tension between evidence of interest and an unretracted plan to leave.'],
  },
  {
    domain: 'craft-and-structure', subject: 'science', skill: 'text-structure', difficulty: 'hard', key: 'D',
    passage: 'A fictional astronomer’s article begins with two explanations for a star’s dimming: one large orbiting body should produce a single long dip, while a belt of smaller bodies could produce several brief dips. The observations show three short dips at regular intervals. The final paragraph rejects the single-body explanation for this event but says the data do not reveal what the smaller bodies are made of.',
    stem: 'What is the role of the final paragraph?',
    answer: 'It uses the timing pattern to weaken one explanation while limiting what the data establish about the alternative.',
    wrongOptions: [
      { text: 'It confirms that the smaller bodies share the large body’s composition because their dips repeat at regular intervals.', trap: 'treating timing evidence as a measurement of composition', explanation: 'the final paragraph explicitly says the observations do not reveal what the smaller bodies are made of.' },
      { text: 'It replaces both orbiting-body explanations with the claim that a change inside the star produced the regular dips.', trap: 'introducing an explanation absent from the article', explanation: 'the article compares orbiting bodies; it does not describe a change inside the star.' },
      { text: 'It shows that regular intervals alone prove a permanent belt rather than another arrangement of smaller bodies.', trap: 'turning support for one pattern into proof of its structure', explanation: 'the observations weaken the single-body account, but the passage withholds a definitive description of the alternative.' },
    ],
    solution: 'Three regularly spaced dips fit the prediction for several smaller orbiting bodies better than a single long dip. The observations therefore weaken one proposed explanation, but timing alone does not establish the smaller bodies’ composition or structure.',
    strategy: 'Match the observed pattern to each prediction, then keep the conclusion within what that pattern measures.',
    difficultyEvidence: ['The reader must compare two predictions with the timing pattern rather than simply identify the reported observation.', 'The evidence weakens one explanation but leaves the composition and structure of the alternative unresolved.'],
  },
  {
    domain: 'craft-and-structure', subject: 'history-social-studies', skill: 'text-structure', difficulty: 'very-hard', key: 'A',
    passage: 'A fictional essay opens with a debate over whether a mountain pass was used for seasonal exchange. It next describes two families’ accounts of crossing it, then compares the different goods named in each account. Only in the conclusion does the author explain that the families traveled in different centuries.',
    stem: 'How does the essay’s organization shape its discussion?',
    answer: 'It first invites a comparison of the accounts, then reveals a chronological difference that limits that comparison.',
    wrongOptions: [
      { text: 'It establishes that both accounts describe the same season before comparing the different goods each family named.', trap: 'adding a shared date and order absent from the essay', explanation: 'the accounts come from different centuries, and no common season is stated.' },
      { text: 'It argues that the families’ different goods establish separate seasonal exchanges, then treats the date reveal as confirmation of that distinction.', trap: 'treating a chronological difference as proof of the opening claim', explanation: 'The later dates limit a direct comparison but do not resolve whether the pass supported seasonal exchange.' },
      { text: 'It gives the chronological qualification before the family accounts appear, framing the comparison from the start.', trap: 'reversing the essay’s sequence', explanation: 'the chronological difference appears only in the conclusion.' },
    ],
    solution: 'The essay initially invites the reader to compare the two accounts, including their goods. Its concluding date information then shows that the accounts are not contemporaneous, limiting what their differences can establish about one exchange system.',
    strategy: 'Track when the chronological qualification appears and how it changes the earlier comparison.',
    difficultyEvidence: ['The reader must separate the order of presentation from the dates of the events described.', 'The differing goods invite comparison, but the centuries-long gap prevents a direct same-period comparison.', 'The final qualification narrows the opening debate without resolving it outright.'],
  },
  {
    domain: 'craft-and-structure', subject: 'humanities', skill: 'word-in-context', difficulty: 'hard', key: 'C',
    passage: 'A fictional critic calls a documentary’s narration “oblique.” In one scene, a family moves its evening meal to a neighbor’s kitchen after a new curfew begins; no one names the rule or explains who issued it. The critic says viewers can infer the policy’s reach from the changes in routine.',
    stem: 'As used in the text, “oblique” most nearly means',
    answer: 'indirect',
    wrongOptions: [
      { text: 'openly hostile', trap: 'substituting a judgment of tone for a description of approach', explanation: 'the passage says the narration withholds a name, not that it attacks the policy.' },
      { text: 'technically detailed', trap: 'confusing specificity of detail with directness', explanation: 'the narration describes consequences but does not name the policy itself.' },
      { text: 'unrelated to the topic', trap: 'overstating indirectness as irrelevance', explanation: 'the daily routines show the policy’s reach, so the narration remains connected to the topic.' },
    ],
    solution: 'The scene shows a family responding to a curfew but never names the rule or its source. “Oblique” therefore describes a slanting or indirect way of presenting the subject, not a hostile or unrelated one.',
    strategy: 'Use what the scene reveals and what it leaves unstated to infer the critic’s word choice.',
    difficultyEvidence: ['The reader must infer the critic’s description from an example that presents consequences without naming the policy.', 'The scene remains relevant to the curfew, ruling out an interpretation of “oblique” as unrelated.'],
  },
  {
    domain: 'craft-and-structure', subject: 'literature', skill: 'function-of-sentence', difficulty: 'very-hard', key: 'D',
    passage: 'In a fictional novel, Mara has told her brother she will sell their late mother’s piano to help pay the rent. At an auction house, she corrects the catalog’s date and asks the appraiser how the keys are repaired. The appraiser offers to delay the sale, but Mara says notice has already been sent. As she leaves, she slips a tuning receipt dated a week before the notice into the piano bench.',
    stem: 'What does the dated receipt most strongly contribute to the passage?',
    answer: 'It places Mara’s attention to the piano before the sale notice, complicating a simple reading of her decision without showing that she has reversed it.',
    wrongOptions: [
      { text: 'It shows that Mara arranged the tuning to prepare the piano for auction, making her repair question part of a sale she had planned for some time.', trap: 'treating an earlier repair as proof of its later purpose', explanation: 'The receipt predates the sale notice, but the passage does not say why Mara arranged the tuning.' },
      { text: 'It suggests the appraiser’s offer is what first makes Mara reconsider selling the piano.', trap: 'assigning a change of mind to the wrong point in the timeline', explanation: 'The receipt predates the appraiser’s offer, and Mara says the notice has already been sent.' },
      { text: 'It implies Mara kept the piano in working order chiefly to preserve its resale value.', trap: 'turning a maintenance record into a motive', explanation: 'The receipt establishes that the piano was tuned, but not why Mara arranged the work.' },
    ],
    solution: 'The receipt is dated before Mara sent notice of the sale, while the passage also shows her correcting the catalog and asking about repairs. Those details complicate a reading of her as already detached from the piano, but her statement that notice has been sent does not show that she has withdrawn the sale.',
    strategy: 'Place the receipt in the timeline, then compare what it suggests with Mara’s stated plan and later actions.',
    difficultyEvidence: ['The reader must combine Mara’s stated intention to sell, her attention to the instrument, and the receipt’s date relative to the notice.', 'The receipt complicates a single interpretation of her actions but does not establish that she changed her decision.', 'The alternatives distinguish timeline evidence from unsupported claims about the receipt’s purpose or Mara’s motive.'],
  },
  {
    domain: 'information-and-ideas', subject: 'science', skill: 'interpret-results', difficulty: 'very-hard', key: 'D',
    passage: 'In a fictional six-week trial, 36 of 42 scheduled doses were taken by patients using a new reminder, compared with 30 of 40 doses among patients using a printed calendar. Participants chose their own method, and the review did not record whether anyone switched methods during the trial.',
    stem: 'Which conclusion is best supported by the trial?',
    answer: 'The reminder group took a larger share of its scheduled doses, but the design does not isolate the reminder as the cause.',
    wrongOptions: [
      { text: 'The reminder caused every participant to take a higher share of doses, as the two group totals demonstrate.', trap: 'turning an aggregate comparison into an individual causal result', explanation: 'The totals compare groups, participants chose their method, and no individual-level causal effect is given.' },
      { text: 'The printed calendar produced lower adherence for every patient who used it.', trap: 'extending group rates to every individual', explanation: 'The passage reports group totals, not each patient’s dose record.' },
      { text: 'Patients who used the reminder changed methods less often during the trial.', trap: 'inferring an unrecorded switching rate', explanation: 'The review did not record whether or how often participants changed methods.' },
    ],
    solution: 'The reminder group took 36 of 42 doses, while the calendar group took 30 of 40, so the first group’s adherence rate was higher. Because patients selected their method and switches were not recorded, the comparison does not establish that the reminder caused the difference or how each individual behaved.',
    strategy: 'Compare each group’s dose rate using its own denominator, then separate that result from any causal claim.',
    difficultyEvidence: ['The reader must compare 36/42 with 30/40 rather than compare raw dose counts alone.', 'Self-selection limits causal attribution even though the group rates differ.', 'The unrecorded switches separately limit claims about adherence to the originally selected method.'],
  },
  {
    domain: 'information-and-ideas', subject: 'history-social-studies', skill: 'chronology-and-source-scope', difficulty: 'hard', key: 'C',
    passage: 'A fictional historian compares council minutes dated 12 May, which record that North Bridge was closed during the day, with a stationmaster’s letter from that date saying a passenger train crossed it before noon. The minutes give no hour for the closure, and the letter records no later crossings.',
    stem: 'Which conclusion best accounts for both sources?',
    answer: 'The train may have crossed before a later closure that day.',
    wrongOptions: [
      { text: 'The stationmaster’s letter disproves the minutes because the train crossed on 12 May, the same date the closure was recorded.', trap: 'treating two records from one day as reports of the same hour', explanation: 'the minutes say the bridge closed during the day but give no time; the train crossed before noon.' },
      { text: 'The council reopened North Bridge later that day, allowing the passenger train to cross after the closure.', trap: 'adding an unreported reopening to the timeline', explanation: 'The train crossed before noon, and neither account describes a reopening.' },
      { text: 'The stationmaster may have used North Bridge to refer to a nearby temporary crossing, while the minutes describe the permanent structure.', trap: 'proposing a second referent without evidence', explanation: 'Both records use the name North Bridge, and neither distinguishes a temporary crossing.' },
    ],
    solution: 'The minutes do not specify when the bridge closed, while the letter only says a train crossed before noon. The train could therefore have passed before a later closure, so the two dated accounts are not necessarily inconsistent.',
    strategy: 'Compare the time each source actually specifies before treating same-day records as contradictory.',
    difficultyEvidence: ['The reader must distinguish a day-level closure notice from a time-specific account of one crossing.', 'The sources can be reconciled without assuming a reopening or a second bridge.'],
  },
  {
    domain: 'information-and-ideas', subject: 'humanities', skill: 'inference-from-claims', difficulty: 'very-hard', key: 'A',
    passage: 'A fictional musicologist says a composer’s early scores leave the cadence unresolved because the final measure omits the expected bass note. Another scholar points out that the note appears in a rehearsal copy, although its placement is uncertain; the published score includes no such note.',
    stem: 'Which inference is best supported by the scholars’ exchange?',
    answer: 'The published ending is unresolved, but the rehearsal copy complicates claims about the composer’s intent.',
    wrongOptions: [
      { text: 'The composer deliberately removed the note from every version of the score.', trap: 'treating one published version as evidence of every version', explanation: 'a rehearsal copy contains a possible note, and its placement is uncertain.' },
      { text: 'The rehearsal copy may reflect a temporary performance change rather than a correction intended for the published score.', trap: 'assigning a purpose to the rehearsal notation without evidence', explanation: 'The copy’s status does not establish whether the note was temporary or intended for publication.' },
      { text: 'Both scholars agree the published cadence resolves, though neither explains why the rehearsal copy differs.', trap: 'reversing the first scholar’s stated reading', explanation: 'the first scholar describes the published cadence as unresolved.' },
    ],
    solution: 'The published score lacks the expected bass note, supporting the description of an unresolved ending. A rehearsal copy may show that the composer considered a note, but uncertain placement prevents a firm conclusion about intention or error.',
    strategy: 'Separate what the published score shows from what the ambiguous rehearsal copy may suggest.',
    difficultyEvidence: ['The reader must distinguish the observable published score from an uncertain rehearsal notation.', 'A possible note complicates intention without proving either a final correction or a printing error.', 'The scholars’ claims are not identical: one describes the cadence, while the other qualifies the historical inference.'],
  },
  {
    domain: 'information-and-ideas', subject: 'literature', skill: 'scope-of-evidence', difficulty: 'hard', key: 'C',
    passage: 'A fictional publisher surveyed 120 readers who returned a questionnaire about a novel set in a harbor district. Seventy-two said they recognized the district from the book, 38 said the novel prompted them to visit it, and 29 selected both responses. The survey did not ask whether those 38 readers had visited before; readers who did not return the form were not counted.',
    stem: 'Which conclusion is best supported by the survey?',
    answer: 'Among respondents, 38 reported visiting the district after reading; the survey cannot establish that these were first visits or that nonrespondents shared the pattern.',
    wrongOptions: [
      { text: 'Most of the surveyed readers made a first visit to the district after reading the novel.', trap: 'turning a reported count into a majority and first-visit claim', explanation: 'Only 38 of 120 respondents selected the visit response, and prior visits were not recorded.' },
      { text: 'The book caused exactly 38 readers to discover a district they had never visited before.', trap: 'treating self-reported prompting as verified first-time causation', explanation: 'The survey did not ask whether those readers had visited before or independently establish the cause of a visit.' },
      { text: 'Every respondent who recognized the district also reported visiting it after reading.', trap: 'treating overlapping responses as identical groups', explanation: 'Only 29 respondents selected both responses, fewer than the 72 who reported recognition.' },
    ],
    solution: 'Thirty-eight respondents said the novel prompted them to visit, but the survey did not establish whether those visits were new or prove the book caused them. The result describes the people who returned the questionnaire and cannot be extended to nonrespondents.',
    strategy: 'Keep the reported response, the unknown prior-visit history, and the surveyed population separate.',
    difficultyEvidence: ['The reader must distinguish a self-reported prompt from a verified first visit or causal effect.', 'The overlap between recognition and visiting is only 29 respondents, so the two response groups cannot be treated as identical.', 'The survey covers respondents, not every reader of the novel.'],
  },
  {
    domain: 'information-and-ideas', subject: 'science', skill: 'inference-from-data', difficulty: 'hard', key: 'A',
    passage: 'A fictional enzyme study compared two mixtures at three temperatures. At the middle temperature, mixture P produced more product than mixture Q, and P reached its own highest output there. At the lowest temperature, Q produced slightly more than P; at the highest, both produced less than they had at the middle setting. The team did not test other concentrations.',
    stem: 'Which conclusion is best supported by the results?',
    answer: 'The leader changes with temperature: P exceeds Q at the middle setting, while Q slightly exceeds P at the lowest.',
    wrongOptions: [
      { text: 'P exceeds Q at every tested temperature, with the middle setting giving P its highest output.', trap: 'ignoring the low-temperature reversal', explanation: 'Q produced slightly more than P at the lowest temperature, so the ranking changes.' },
      { text: 'Either mixture would keep the same ranking across a wider range of concentrations, as the middle-temperature trial suggests.', trap: 'extending results to untested conditions', explanation: 'The team tested only one concentration, so the study cannot establish how rankings change across concentrations.' },
      { text: 'At the highest temperature, P produced the same amount as Q, even though both mixtures had lower output there than at the middle setting.', trap: 'inferring a tie from a shared decrease', explanation: 'The study reports that both mixtures produced less at the highest setting, but does not state that their outputs were equal.' },
    ],
    solution: 'P has the highest output at the middle temperature, but Q slightly exceeds P at the lowest one. The ranking therefore varies across the tested temperatures; the study does not support claims about other concentrations or zero output.',
    strategy: 'Compare the mixtures at each stated temperature and keep the conclusion within the tested range.',
    difficultyEvidence: ['The reader must notice the ranking reversal at the lowest temperature.', 'The results distinguish reduced output from no output and do not cover other concentrations.'],
  },
  {
    domain: 'information-and-ideas', subject: 'history-social-studies', skill: 'evaluate-claims', difficulty: 'very-hard', key: 'C',
    passage: 'A fictional historian argues that North Gate, an old harbor entrance, closed to ordinary traffic before winter 1884. A harbor master’s diary records two cargo boats using it in March, a maintenance ledger lists a new lock installed in October, and an undated insurance map labels the gate “service only.” None of the records gives the date when regular access ended.',
    stem: 'Which assessment of the historian’s claim is most accurate?',
    answer: 'The sources are consistent with a later restriction but do not establish when ordinary access ended.',
    wrongOptions: [
      { text: 'The March diary proves North Gate remained open for ordinary traffic through the winter after the boats used it.', trap: 'extending one early-year observation across the whole year', explanation: 'the diary records two boats in March but says nothing about access later in the year.' },
      { text: 'The October lock likely restricted ordinary access, marking a change in harbor policy.', trap: 'treating a maintenance entry as evidence of the lock’s effect', explanation: 'The ledger dates the installation but does not say whether it changed ordinary access.' },
      { text: 'The October lock confirms that ordinary traffic had ended by October 1884.', trap: 'assigning a specific closure date to a repair record', explanation: 'The ledger dates the lock installation, but it does not say when ordinary access ended or what effect the lock had.' },
    ],
    solution: 'The March boats show that some traffic used North Gate before the proposed closure period; the October lock and service-only map fit a later restriction. Because the map is undated and the ledger does not define the lock’s effect, the sources cannot establish exactly when regular access ended.',
    strategy: 'Compare what each record dates and describes before deciding whether the chronology proves the claim.',
    difficultyEvidence: ['The reader must reconcile a dated March use with an October repair record and an undated map label.', 'The records distinguish traffic from ordinary access but do not specify when that access changed.', 'The conclusion must retain the evidence compatible with restriction without assigning a date the sources omit.'],
  },
  {
    domain: 'information-and-ideas', subject: 'literature', skill: 'central-idea', difficulty: 'hard', key: 'D',
    passage: 'In a fictional story, amateur astronomer Vey keeps correcting the dates in a club’s star guide. At the observatory gathering, she lets a younger member present the corrected chart, though she answers every question about how it was made. When the club prints the guide, her name appears only in the notes.',
    stem: 'Which choice best states the central idea of the passage?',
    answer: 'Vey contributes expertise by correcting the guide and answering questions during the presentation, while a younger member presents the chart.',
    wrongOptions: [
      { text: 'Vey abandons the guide after the club rejects her corrections, and the younger member presents an unchanged chart.', trap: 'inventing rejection and withdrawal', explanation: 'The club prints a corrected guide, and Vey answers questions about how it was made.' },
      { text: 'The younger member creates the chart alone, while Vey answers questions about how it was made.', trap: 'overlooking Vey’s contribution', explanation: 'Vey repeatedly corrects the guide and explains how the chart was made.' },
      { text: 'Vey created the guide in full, while the younger member handled only its presentation.', trap: 'overstating the scope of Vey’s contribution', explanation: 'The passage credits Vey with correcting dates and answering questions, but does not establish that she created the entire guide or that the younger member had no other role.' },
    ],
    solution: 'Vey corrects dates and answers questions while the younger member presents the chart. The passage shows Vey’s expertise and the distribution of presentation roles, but does not describe her response to the way the printed guide credits her.',
    strategy: 'Combine the credited technical work with the stated presentation arrangement without adding a sequence or motive.',
    difficultyEvidence: ['The reader must integrate Vey’s corrections, her answers during the presentation, and the younger member’s public role.', 'The passage distinguishes technical contribution, presentation, and printed credit without stating Vey’s motives or reaction.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'literature', skill: 'notes-synthesis', difficulty: 'very-hard', key: 'C',
    passage: 'A student is describing an editor’s annotated edition of a fictional oral poem. Notes: the edition keeps the poem’s twelve-line sequence and stanza breaks; unfamiliar fishing terms appear in margin notes rather than replacing words in the poem; the repeated refrain remains at the end of each stanza; an introductory essay discusses whether the refrain was sung or spoken but does not decide. The student wants to explain how the edition guides readers while preserving the poem.',
    stem: 'Which choice best accomplishes the student’s goal?',
    answer: 'The edition preserves the poem’s line sequence, stanza breaks, and refrain while explaining unfamiliar terms in the margins; its essay leaves the refrain’s performance mode open.',
    wrongOptions: [
      { text: 'The edition modernizes the poem’s fishing terms and uses the repeated refrain to make its performance mode clear.', trap: 'confusing explanation in the margins with changes to the poem and its performance', explanation: 'The edition preserves the poem’s wording, and the essay leaves the refrain’s performance mode open.' },
      { text: 'The editor places a glossary before the twelve-line poem and concludes that the refrain was spoken.', trap: 'changing the stated layout and resolving an open question', explanation: 'The notes describe marginal explanations and an undecided performance mode.' },
      { text: 'The refrain’s position at each stanza’s end confirms that performers sang it throughout the poem.', trap: 'treating written placement as proof of performance', explanation: 'The essay discusses whether the refrain was sung or spoken but reaches no conclusion.' },
    ],
    solution: 'The answer combines the edition’s preserved structure, its separate explanations of unfamiliar terms, and the essay’s unresolved question about performance. The alternatives either alter the poem’s stated arrangement or convert an open question into a conclusion.',
    strategy: 'Synthesize the edition’s structural choices and annotations, then preserve the limit on what the introductory essay concludes.',
    difficultyEvidence: ['The reader must combine three preserved features with a separate explanatory device rather than describe a single editorial choice.', 'The poem’s wording and arrangement remain intact even as the margins clarify specialized vocabulary.', 'The answer must keep the refrain’s placement distinct from the unresolved question of how it was performed.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'science', skill: 'logical-transition', difficulty: 'hard', key: 'A',
    passage: 'A fictional team found that a biodegradable packing foam broke down more quickly in a warm compost pile than in a cool one. ____ the team’s outdoor trial lasted only one season, so it cannot show how the foam will behave through a full year of changing temperatures.',
    stem: 'Which choice completes the text with the most logical transition?',
    answer: 'Even so,',
    wrongOptions: [
      { text: 'For example,', trap: 'treating a limitation as an illustration of faster breakdown', explanation: 'the second sentence limits the finding rather than giving an example of it.' },
      { text: 'As a result,', trap: 'claiming the short trial was caused by the breakdown result', explanation: 'the passage does not say that the foam’s performance caused the trial to last one season.' },
      { text: 'Likewise,', trap: 'treating a qualification as a parallel finding', explanation: 'the second sentence narrows the first result instead of describing a similar outcome.' },
    ],
    solution: 'The first sentence reports a difference in warm and cool compost. The second adds a limitation that narrows confidence in applying that result across a full year, so a concessive transition is needed.',
    strategy: 'Determine whether the next sentence supports, explains, or limits the first result.',
    difficultyEvidence: ['The reader must distinguish a reported comparison from its seasonal generalizability.', 'The second sentence qualifies the implication of the first rather than supplying a cause, example, or parallel result.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'literature', skill: 'notes-synthesis', difficulty: 'very-hard', key: 'B',
    passage: 'A student is writing about a scene in a fictional novel. Notes: Amra cooks the soup without salt and leaves her own bowl plain. Her brother prefers salt and adds it to his bowl after serving; a salt cellar sits between them. A guest asks Amra to write down the recipe, and she records two entries in order: a no-salt base, then a direction to salt individual bowls after serving. The student wants to compare the written directions with the diners’ practices.',
    stem: 'Which choice best accomplishes the student’s goal?',
    answer: 'The first version pairs the no-salt base with Amra’s cooking and plain bowl; the second pairs after-serving individual-bowl salt with her brother’s practice.',
    wrongOptions: [
      { text: 'The first version pairs after-serving individual-bowl salt with her brother’s practice; the second pairs the no-salt base with Amra’s plain bowl.', trap: 'reversing the recipe versions while preserving which diner uses each method', explanation: 'The scene assigns after-serving salt to Amra’s brother and the plain bowl to Amra, but the recipe lists the no-salt base first and individual-bowl salt second.' },
      { text: 'The first version pairs the no-salt base with her brother’s plain bowl; the second pairs after-serving individual-bowl salt with Amra’s salted bowl.', trap: 'keeping the recipe order but reversing the diners’ practices', explanation: 'Amra leaves her own bowl plain, and her brother adds salt after serving.' },
      { text: 'The first version pairs the no-salt base with Amra’s plain bowl; the second pairs after-serving individual-bowl salt with Amra’s salted bowl.', trap: 'assigning both practices to Amra', explanation: 'The scene assigns the plain bowl to Amra and after-serving salt to her brother.' },
    ],
    solution: 'The recipe order gives the no-salt base first and individual-bowl seasoning after serving second. The scene assigns the plain bowl to Amra and after-serving salt to her brother, so both sources are needed to match the versions to the diners.',
    strategy: 'Compare the recipe’s ordered directions with who seasons each bowl and when.',
    difficultyEvidence: ['The reader must combine the ordered recipe directions with separate evidence about who uses each method in the scene.', 'The cellar between the bowls and Amra’s plain bowl distinguish the brother’s table-side seasoning from her unsalted preparation.', 'Some alternatives preserve the diners’ mapping while reversing the recipe order; others preserve that order while misassigning the diners.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'history-social-studies', skill: 'revise-for-precision', difficulty: 'hard', key: 'A',
    passage: 'A student is preparing a history of a fictional port town’s tidal notation. An exhibit label calls Venn the inventor of a set of marks used to predict tides; in a manual’s preface, Venn says she adapted marks from fishers’ tide tables. The tables do not identify their makers, and no source says how long the signs had been in use.',
    stem: 'Which revision is most precise given the evidence?',
    answer: 'Venn’s manual adapts tide marks used by local fishers, though the available sources do not identify who first devised them.',
    wrongOptions: [
      { text: 'Venn invented the tide marks before local fishers began using them.', trap: 'reversing the direction of adaptation', explanation: 'Venn’s preface says she adapted marks from fishers’ tide tables.' },
      { text: 'Every fisher in the port town used Venn’s symbols to plan trips at sea.', trap: 'turning one described source into a universal practice claim', explanation: 'The preface mentions tide tables but does not say every fisher used the marks or planned trips with them.' },
      { text: 'Venn copied the marks from one named fisher who created them in a specific year.', trap: 'adding a maker and date the sources do not provide', explanation: 'The tables do not name their makers or state when the signs first appeared.' },
    ],
    solution: 'Venn’s preface supports the claim that she adapted marks found in fishers’ tide tables. It does not establish who first created those signs or when they entered use, so the sentence should not call Venn their inventor.',
    strategy: 'Keep the documented adaptation separate from the unknown origin and date of the marks.',
    difficultyEvidence: ['The reader must distinguish adapting an existing notation from inventing it.', 'The exhibit label makes a stronger attribution than the manual’s preface supports.', 'The missing makers and date limit how precisely the marks’ origin can be described.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'science', skill: 'notes-synthesis', difficulty: 'very-hard', key: 'D',
    passage: 'A student is comparing two fictional methods for storing pollen. Notes: refrigerated vials preserved a higher proportion of viable grains after four weeks; sealed room-temperature envelopes cost less; each method’s sample size is not stated; the viability test used one plant species; the team did not test germination after storage. The student wants to compare cost and the measured outcome without naming an overall best method.',
    stem: 'Which choice best accomplishes the student’s goal?',
    answer: 'Refrigerated vials had the higher viable proportion after four weeks; envelopes cost less, and the one-species test did not assess germination.',
    wrongOptions: [
      { text: 'Refrigerated vials preserved a higher share of viable grains and may have yielded more seedlings, while envelopes cost less.', trap: 'inferring an unmeasured outcome from the viability result', explanation: 'The notes compare proportions and do not report germination after storage.' },
      { text: 'Room-temperature envelopes preserved a greater viable proportion because their lower price indicates better performance for the species tested.', trap: 'substituting cost for the measured viability result', explanation: 'the vials had the higher viable proportion; price does not determine that outcome.' },
      { text: 'Refrigerated vials should be preferred for all plant species because preserving viability is the most important storage goal.', trap: 'generalizing beyond the species tested and substituting a priority for the student’s neutral comparison', explanation: 'The test covers one species and the goal is to compare cost and measured viability without naming an overall best method.' },
    ],
    solution: 'The notes report a higher proportion of viable pollen in refrigerated vials and a lower price for envelopes. They do not report equal sample sizes, so the proportion does not establish a larger absolute number of viable grains; the one-species test also says nothing about later germination.',
    strategy: 'Synthesize the competing advantages and carry forward the scope limits on the measurement.',
    difficultyEvidence: ['The reader must integrate a viability advantage with a separate cost advantage.', 'The test covered only one species and measured viability rather than later germination.', 'The goal explicitly asks for comparison without selecting an overall winner.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'history-social-studies', skill: 'agreement-with-inverted-subject', difficulty: 'hard', key: 'B',
    passage: 'A fictional customs manuscript preserves an original duty table and several later amendments. The clerk’s note identifies five terms used for imported wool; the final line of the table appears on a separate sheet beside the amendments.',
    stem: 'Which choice completes the text so that it conforms to the conventions of Standard English? “Beside the two later amendments, on a separate line near the clerk’s initials, ____ five terms that specify the original wool duties.”',
    answer: 'appear',
    wrongOptions: [
      { text: 'appears', trap: 'matching the verb to the nearer singular noun', explanation: 'the subject follows the verb and is the plural noun phrase “five terms”; “line” is inside a prepositional phrase.' },
      { text: 'has appeared', trap: 'using a singular auxiliary with a plural postverbal subject', explanation: 'the postverbal subject “five terms” is plural, so the singular auxiliary “has” does not agree.' },
      { text: 'was appearing', trap: 'using a singular past-progressive form with a plural subject', explanation: 'the plural subject “five terms” requires a plural verb, and the sentence describes what the table contains.' },
    ],
    solution: 'The main verb comes before its subject. The postverbal subject is the plural noun phrase “five terms”; the nearby singular “line” belongs to a prepositional phrase and does not control the verb.',
    strategy: 'Locate the main subject even when it follows the verb, then ignore nouns inside prepositional phrases.',
    difficultyEvidence: ['The reader must locate the plural postverbal subject “five terms,” which follows the blank after two opening prepositional phrases.', 'The singular noun “line” belongs to a location phrase and does not control the verb; the verb must agree with “five terms.”'],
  },
  {
    domain: 'standard-english-conventions', subject: 'literature', skill: 'possessive-its-versus-contraction-its', difficulty: 'hard', key: 'A',
    passage: 'In a fictional play, a stage direction asks the actors to wait after the messenger exits. The playwright’s note calls the final silence unresolved, and the script gives no cue for the next entrance.',
    stem: 'Which choice completes the text so that it conforms to the conventions of Standard English? “___ closing direction leaves the messenger’s next action unclear, and the director has not decided whether ___ meant to hold the silence or begin the next scene.”',
    answer: 'Its / it’s',
    wrongOptions: [
      { text: 'It’s / its', trap: 'reversing possession and contraction', explanation: 'The first blank needs the possessive determiner for “direction,” while the second expands to “it is meant.”' },
      { text: 'Its / its', trap: 'using a possessive determiner where the second blank requires a verb', explanation: 'The second blank needs the contraction “it is” before “meant.”' },
      { text: 'It’s / it’s', trap: 'using a contraction before the noun and in the clause', explanation: 'The first blank modifies “closing direction” and must be possessive; only the second expands to “it is.”' },
    ],
    solution: 'The first blank modifies “closing direction,” so it needs the possessive determiner “its.” In the second blank, “it’s” means “it is,” which supplies the verb phrase in “whether it is meant to hold the silence.”',
    strategy: 'Check whether each form marks possession or can expand to “it is,” then match that role to its sentence position.',
    difficultyEvidence: ['The reader must distinguish a possessive determiner before “closing direction” from a contraction introducing the predicate “meant.”', 'Both forms are tested in one sentence but serve different grammatical roles, so the choice must be checked independently at each blank.', 'The distractors reverse or repeat the forms, exposing choices based on spelling alone rather than syntax.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'literature', skill: 'tense-consistency-with-time-clause', difficulty: 'hard', key: 'D',
    passage: 'In a fictional novel, an editor annotates a narrator’s childhood recollection. The narrator describes what she noticed during the ferry crossing and what she understood only after arriving at the island.',
    stem: 'Which choice completes the text so that it conforms to the conventions of Standard English? “While the ferry ____ the inlet, the narrator watched the shoreline recede; she recognized the island’s name only after the boat docked.”',
    answer: 'was crossing',
    wrongOptions: [
      { text: 'crosses', trap: 'shifting a past narrative into the present without a reason', explanation: 'the surrounding verbs frame a past event, so the present tense is inconsistent.' },
      { text: 'has crossed', trap: 'using a present-perfect form for an action concurrent with past watching', explanation: 'the crossing was in progress while the narrator watched, so the past progressive fits.' },
      { text: 'will cross', trap: 'shifting the event into the future', explanation: 'the sentence recounts an event that had already ended before the narrator recognized the name.' },
    ],
    solution: 'The narrator watched the shoreline while the ferry was in the process of crossing the inlet. The past progressive expresses that ongoing past action, consistent with the surrounding past-tense verbs.',
    strategy: 'Match the tense to the time frame and to whether the action was ongoing or completed.',
    difficultyEvidence: ['The reader must align the clause with a past narrative and distinguish an ongoing action from a completed one.', 'The semicolon clause adds a later recognition, clarifying the sequence of events.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'history-social-studies', skill: 'agreement-with-main-clause-subject', difficulty: 'very-hard', key: 'B',
    passage: 'A fictional economic historian compares two tax tables. One records mills that submitted output for both 1890 and 1900; the later table also lists mills that opened after 1890. The historian calls only the mills present in the earlier and later records the matched group.',
    stem: 'Which choice completes the text so that it conforms to the conventions of Standard English? “The historian’s comparison of entries from mills recorded in both ledgers, which the clerks who indexed the tax rolls had matched before the archive closed, ____ a shift in reported output; later openings appear in a separate column.”',
    answer: 'suggests',
    wrongOptions: [
      { text: 'suggest', trap: 'matching the verb to a nearby plural noun inside the relative clause', explanation: 'The subject of the main clause is the singular noun “comparison.”' },
      { text: 'are suggesting', trap: 'using a plural auxiliary with the singular main-clause subject', explanation: 'The main-clause subject is the singular noun “comparison,” so it cannot take the plural auxiliary “are.”' },
      { text: 'have suggested', trap: 'using a plural auxiliary with the singular main-clause subject', explanation: 'The head of the main-clause subject is “comparison,” so it takes a singular verb form.' },
    ],
    solution: 'The main-clause subject is “comparison,” not the plural nouns embedded in “of entries from mills” or the relative clauses. The relative clause contains its own subject “clerks” and past-perfect verb “had matched”; the main clause returns to singular “comparison,” so “suggests” is required.',
    strategy: 'Bracket the relative clauses and prepositional phrases, then match the main verb to the head noun of the main subject.',
    difficultyEvidence: ['The reader must distinguish the main-clause subject “comparison” from plural nouns inside a prepositional phrase and two nested relative clauses.', 'The embedded clauses contain their own subjects and verbs, but only the singular main-clause head controls the blank.', 'Each distractor makes a number error at the main verb, so the decision depends on tracking clause boundaries and subject agreement.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'humanities', skill: 'pronoun-reference-and-agreement', difficulty: 'hard', key: 'C',
    passage: 'A fictional curator prepared two commentaries for an exhibition on civic architecture. One commentary follows the building’s changing use, while the other explains how later additions altered its proportions.',
    stem: 'Which choice completes the text so that it conforms to the conventions of Standard English? “The commentary on the building’s changing use is shorter than ____ describing its later additions.”',
    answer: 'the one',
    wrongOptions: [
      { text: 'those', trap: 'using a plural pronoun for one commentary', explanation: 'the comparison is between two singular commentaries, not plural objects.' },
      { text: 'it is', trap: 'creating an unnecessary clause with an unclear referent', explanation: 'the sentence compares the first commentary with another commentary, so “the one” supplies the needed noun phrase.' },
      { text: 'it', trap: 'using a personal pronoun where the comparison needs a noun phrase', explanation: '“it describing” does not supply a grammatical noun phrase parallel to “the commentary.”' },
    ],
    solution: 'The sentence compares one singular commentary with another singular commentary. “The one” supplies that parallel noun phrase; plural “those” would mismatch the singular comparison.',
    strategy: 'Identify the two things being compared and make the replacement phrase match their number and role.',
    difficultyEvidence: ['The reader must track two separate commentaries rather than the building they describe.', 'The sentence’s comparison requires a singular noun phrase parallel to “the commentary.”'],
  },
  {
    domain: 'standard-english-conventions', subject: 'science', skill: 'agreement-with-relative-clause', difficulty: 'very-hard', key: 'A',
    passage: 'A fictional geology team mapped three basalt deposits from an island ridge. Their scans distinguish gas cavities formed during cooling from cracks introduced later, and a second instrument records the mineral content of each layer.',
    stem: 'Which choice completes the text so that it conforms to the conventions of Standard English? “The deposits that, although the ridge has undergone repeated erosion, ____ rounded gas cavities at several depths were mapped separately from the newer surface cracks.”',
    answer: 'contain',
    wrongOptions: [
      { text: 'contains', trap: 'matching the relative-clause verb to a singular noun rather than its plural antecedent', explanation: 'The relative pronoun “that” refers to the plural “deposits.”' },
      { text: 'does contain', trap: 'using a singular auxiliary with the plural relative-clause subject', explanation: 'The plural antecedent “deposits” would take “do contain” if the emphatic auxiliary were used, not “does contain.”' },
      { text: 'has contained', trap: 'using a singular auxiliary with the plural relative-clause subject', explanation: 'The relative-clause subject is the plural “that” referring to “deposits.”' },
    ],
    solution: 'Within the relative clause, “that” is the subject and refers to plural “deposits.” The concessive clause “although the ridge has undergone repeated erosion” interrupts the link between subject and verb. “Contain” agrees with that plural antecedent; the separate main-clause verb is “were mapped.”',
    strategy: 'Identify the relative pronoun’s antecedent, set aside the interrupting clause, and distinguish the relative verb from the main verb.',
    difficultyEvidence: ['The reader must keep the relative clause separate from the main clause and resolve “that” to the plural antecedent “deposits.”', 'An embedded concessive clause interrupts the relative subject and verb, while “were mapped” belongs to the main clause.', 'The answer depends on both clause boundaries and agreement; the distractors vary agreement and time frame.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'literature', skill: 'parallelism-with-correlative-conjunctions', difficulty: 'hard', key: 'C',
    passage: 'In a fictional novel, a stage manager studies a rehearsal in which two actors trade the same role. The production’s note explains that the casting experiment changes both how the audience hears the dialogue and what it notices about the pauses.',
    stem: 'Which choice completes the text so that it conforms to the conventions of Standard English? “The rehearsal asks the audience not only to hear the lines differently but also ____ the pauses between them.”',
    answer: 'to notice',
    wrongOptions: [
      { text: 'noticing', trap: 'breaking the infinitive parallelism', explanation: 'the first correlative phrase uses “to hear,” so the second should use the parallel infinitive “to notice.”' },
      { text: 'for noticing', trap: 'using a prepositional phrase instead of a parallel infinitive', explanation: '“for noticing” does not match the grammatical structure introduced by “to hear.”' },
      { text: 'they notice', trap: 'adding an independent clause after “but also”', explanation: 'the construction requires a verb phrase parallel to “to hear,” not a new clause with a subject.' },
    ],
    solution: 'The paired construction is “not only to hear … but also to notice.” Keeping both actions as infinitive phrases makes the two effects parallel.',
    strategy: 'Match the grammatical form after “but also” to the form after “not only.”',
    difficultyEvidence: ['The reader must maintain parallelism across the correlative construction.', 'The sentence includes an additional clause about what the production changes, but the paired infinitives remain the governing structure.'],
  },
];

export const EXAM_14_RW_MODULE_1: readonly ReadingWritingMultipleChoiceQuestion[] = Object.freeze(
  DRAFTS.map((draft, index) => buildItem(index + 1, draft)),
);
