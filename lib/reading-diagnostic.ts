import {
  readingErrorTags,
  readingErrorTagLabels,
  type ReadingErrorTag,
  type ReadingTask,
} from "../app/content/reading-passages";

export type ReadingAttemptInput = {
  mainIdeaOptionId: string;
  evidenceSentenceId: string;
  sentenceOptionId: string;
  secondPassOptionId: string;
  durationMs: number;
  mainIdeaDurationMs: number;
  evidenceDurationMs: number;
  sentenceDurationMs: number;
  hintUsage: { mainIdea: boolean; evidence: boolean; sentence: boolean };
  selfErrorTags: string[];
  vocabularySelected: string[];
};

export function clampDuration(value: unknown, maximum = 30 * 60 * 1000) {
  const parsed = typeof value === "number" && Number.isFinite(value) ? Math.round(value) : 0;
  return Math.max(0, Math.min(parsed, maximum));
}

export function normalizeErrorTags(value: unknown): ReadingErrorTag[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((tag): tag is ReadingErrorTag =>
    typeof tag === "string" && readingErrorTags.includes(tag as ReadingErrorTag),
  ))].slice(0, 4);
}

export function scoreReadingAttempt(task: ReadingTask, input: ReadingAttemptInput) {
  const mainIdeaCorrect = input.mainIdeaOptionId === task.mainIdea.correctId;
  const evidenceCorrect = input.evidenceSentenceId === task.evidence.correctSentenceId;
  const sentenceAnalysisCorrect = input.sentenceOptionId === task.sentence.correctId;
  const secondPassCorrect = input.secondPassOptionId === task.mainIdea.correctId;
  const suggested = new Set<ReadingErrorTag>();

  if (!mainIdeaCorrect) suggested.add("inference");
  if (!evidenceCorrect) suggested.add("evidence_location");
  if (!sentenceAnalysisCorrect) suggested.add(task.sentence.errorTag);
  if (input.evidenceDurationMs > 75_000) suggested.add("evidence_location");
  if (input.durationMs > 8 * 60_000) suggested.add("reading_speed");
  if (input.hintUsage.mainIdea && !mainIdeaCorrect) suggested.add("discourse_logic");

  const selfTags = normalizeErrorTags(input.selfErrorTags);
  const errorTags = [...new Set([...suggested, ...selfTags])].slice(0, 5);
  const dominantTag = errorTags[0] ?? null;

  let summary = "这次主旨、证据和句子拆解都完成了。";
  let interpretation = "本次证据更倾向于说明整体理解已经建立，可以继续观察速度与稳定性。";

  if (mainIdeaCorrect && evidenceCorrect && !sentenceAnalysisCorrect) {
    summary = "这次主旨判断和证据定位正确，但困难句拆解没有抓准关系。";
    interpretation = `本次证据更倾向于“${readingErrorTagLabels[task.sentence.errorTag]}”，而不是简单增加背单词数量。`;
  } else if (mainIdeaCorrect && !evidenceCorrect) {
    summary = "这次主旨判断正确，但支撑答案的英文证据没有定位准确。";
    interpretation = "本次证据更倾向于继续观察证据定位，而不是判断你完全没有理解文章。";
  } else if (!mainIdeaCorrect && evidenceCorrect) {
    summary = "你找到了关键英文证据，但主旨判断仍偏离了作者的核心意思。";
    interpretation = "本次证据更倾向于继续观察篇章逻辑与有限推断。";
  } else if (!mainIdeaCorrect) {
    summary = "这次主旨和证据之间还没有建立稳定连接。";
    interpretation = dominantTag
      ? `本次证据更倾向于先观察“${readingErrorTagLabels[dominantTag]}”，还不足以下绝对结论。`
      : "本次样本还不足以判断唯一原因，下一次会继续收集证据。";
  } else if (input.evidenceDurationMs > 75_000) {
    summary = "这次主旨和证据都答对了，但找到证据花了比较长时间。";
    interpretation = "本次证据更倾向于“证据定位速度”问题，而不是完全没有理解文章。";
  }

  const nextAction = !sentenceAnalysisCorrect
    ? `下一次优先安排“${task.sentence.focus}”类句子拆解。`
    : !evidenceCorrect
      ? "下一次继续练“先判断问题要找什么，再回原文定位结果句”。"
      : "下一次换一篇短文复测，观察正确率能否保持、耗时能否下降。";

  return {
    correctness: {
      mainIdea: mainIdeaCorrect,
      evidence: evidenceCorrect,
      sentenceAnalysis: sentenceAnalysisCorrect,
      secondPass: secondPassCorrect,
    },
    suggestedErrorTags: [...suggested],
    errorTags,
    feedback: {
      summary,
      interpretation,
      nextAction,
      sentenceExplanationZh: task.sentence.explanationZh,
      sentenceNaturalZh: task.sentence.naturalZh,
    },
  };
}
