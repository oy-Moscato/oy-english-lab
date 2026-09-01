export type ExamSnapshotEvidence = {
  examType: string;
  totalScore: number;
  listeningScore: number;
  readingScore: number;
  writingTranslationScore: number;
  examDate: string | null;
  createdAt: string;
};

export type ReadingEvidence = {
  mainIdeaCorrect: boolean;
  evidenceCorrect: boolean;
  sentenceAnalysisCorrect: boolean;
  secondPassCorrect: boolean;
  durationMs: number;
  hintCount: number;
  errorTags: string[];
  completedAt: string;
};

export const defaultCet4Prior: ExamSnapshotEvidence = {
  examType: "cet4",
  totalScore: 398,
  listeningScore: 163,
  readingScore: 96,
  writingTranslationScore: 139,
  examDate: null,
  createdAt: "",
};

export function computeLearningFocus(
  snapshot: ExamSnapshotEvidence | null,
  evidence: ReadingEvidence[],
) {
  const prior = snapshot ?? defaultCet4Prior;
  const readingRate = prior.readingScore / 248.5;
  const listeningRate = prior.listeningScore / 248.5;
  const writingRate = prior.writingTranslationScore / 213;
  const gap = Math.min(listeningRate, writingRate) - readingRate;
  const recent = [...evidence]
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    .slice(0, 8);
  const sampleCount = recent.length;
  const rate = (key: "mainIdeaCorrect" | "evidenceCorrect" | "sentenceAnalysisCorrect") =>
    sampleCount === 0 ? 0 : recent.filter((item) => item[key]).length / sampleCount;
  const tagCount = (tag: string) => recent.filter((item) => item.errorTags.includes(tag)).length;
  const averageHints = sampleCount === 0
    ? 0
    : recent.reduce((sum, item) => sum + item.hintCount, 0) / sampleCount;
  const chronological = [...recent].reverse();
  const midpoint = Math.max(1, Math.floor(chronological.length / 2));
  const firstHalf = chronological.slice(0, midpoint);
  const secondHalf = chronological.slice(midpoint);
  const averageDuration = (items: ReadingEvidence[]) =>
    items.length === 0 ? 0 : items.reduce((sum, item) => sum + item.durationMs, 0) / items.length;
  const durationImproving = secondHalf.length > 0 && averageDuration(secondHalf) <= averageDuration(firstHalf) * 0.9;
  const syntaxDominant = sampleCount >= 3 && tagCount("syntax_parsing") >= Math.ceil(sampleCount / 2);
  const evidenceDominant = sampleCount >= 3 && tagCount("evidence_location") >= Math.ceil(sampleCount / 2);
  const stableReading = sampleCount >= 4
    && rate("mainIdeaCorrect") >= 0.8
    && rate("evidenceCorrect") >= 0.8
    && rate("sentenceAnalysisCorrect") >= 0.75
    && averageHints <= 0.75
    && durationImproving;

  let title = "阅读理解";
  let readingStatus = "重点提升";
  let reason = gap >= 0.15
    ? "最近一次 CET-4 中，阅读表现明显低于听力和写译，因此系统暂时增加阅读训练权重。接下来会通过短阅读任务进一步判断具体瓶颈。"
    : "当前分项差距不大，系统先用短阅读任务继续收集可比较的理解证据。";
  let nextAction = "完成 1 个 Reading Micro-loop：主旨 → 证据 → 句子拆解。";

  if (syntaxDominant) {
    title = "长句结构";
    reason = "最近几次阅读错误主要集中在长句结构，因此接下来优先安排句子解析类阅读任务。";
    nextAction = "完成 1 个包含主干或从句判断的短阅读。";
  } else if (evidenceDominant) {
    title = "证据定位";
    reason = "最近几次阅读中，主旨与原文证据的连接还不稳定，因此接下来优先练信息定位。";
    nextAction = "完成 1 个需要点击原文证据句的短阅读。";
  } else if (stableReading) {
    readingStatus = "逐步降低权重";
    reason = "最近短阅读的主旨、证据和句子解析较稳定，且耗时正在下降。阅读仍会复测，但优先级可以逐步回落。";
    nextAction = "完成 1 个阅读复测，再处理到期的理解与输出复习。";
  } else if (sampleCount > 0) {
    reason = `CET-4 先验仍把阅读放在前面；目前只有 ${sampleCount} 次短阅读证据，还不足以推翻这个判断。`;
  }

  return {
    domain: "reading" as const,
    title,
    reason,
    nextAction,
    statuses: {
      reading: readingStatus,
      listening: "保持",
      writingTranslation: "保持",
    },
    evidenceSummary: {
      sampleCount,
      mainIdeaCorrect: recent.filter((item) => item.mainIdeaCorrect).length,
      evidenceCorrect: recent.filter((item) => item.evidenceCorrect).length,
      sentenceCorrect: recent.filter((item) => item.sentenceAnalysisCorrect).length,
      medianDurationMs: sampleCount === 0
        ? null
        : [...recent.map((item) => item.durationMs)].sort((a, b) => a - b)[Math.floor(sampleCount / 2)],
      insufficient: sampleCount < 4,
    },
    prior: {
      source: snapshot ? "saved_snapshot" as const : "provided_initial_prior" as const,
      examType: prior.examType,
      listeningRate,
      readingRate,
      writingTranslationRate: writingRate,
    },
  };
}
