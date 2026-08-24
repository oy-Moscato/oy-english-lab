import { and, eq } from "drizzle-orm";
import { getDb } from "../../../../db";
import { readingSessions, vocabularyItems } from "../../../../db/schema";
import { getReadingTask } from "../../../content/reading-passages";
import {
  clampDuration,
  normalizeErrorTags,
  scoreReadingAttempt,
  type ReadingAttemptInput,
} from "../../../../lib/reading-diagnostic";
import { ensureUserWorkspace, getCurrentUser } from "../../_lib/learning";

export const dynamic = "force-dynamic";

function textField(value: unknown, maximum = 120) {
  return typeof value === "string" ? value.trim().slice(0, maximum) : "";
}

function booleanHints(value: unknown) {
  const hints = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return {
    mainIdea: hints.mainIdea === true,
    evidence: hints.evidence === true,
    sentence: hints.sentence === true,
  };
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as Record<string, unknown>;
    if ("userKey" in payload) {
      return Response.json({ error: "userKey 由服务器身份生成，客户端不能指定。" }, { status: 400 });
    }

    const task = getReadingTask(textField(payload.passageId));
    if (!task) return Response.json({ error: "Reading task not found" }, { status: 404 });

    const selectedIds = Array.isArray(payload.vocabularySelected)
      ? [...new Set(payload.vocabularySelected.filter((value): value is string => typeof value === "string"))].slice(0, 2)
      : [];
    const vocabularySelected = task.vocabulary.filter((item) => selectedIds.includes(item.id)).slice(0, 2);
    const hintUsage = booleanHints(payload.hintUsage);
    const input: ReadingAttemptInput = {
      mainIdeaOptionId: textField(payload.mainIdeaOptionId),
      evidenceSentenceId: textField(payload.evidenceSentenceId),
      sentenceOptionId: textField(payload.sentenceOptionId),
      secondPassOptionId: textField(payload.secondPassOptionId),
      durationMs: clampDuration(payload.durationMs),
      mainIdeaDurationMs: clampDuration(payload.mainIdeaDurationMs),
      evidenceDurationMs: clampDuration(payload.evidenceDurationMs),
      sentenceDurationMs: clampDuration(payload.sentenceDurationMs),
      hintUsage,
      selfErrorTags: normalizeErrorTags(payload.selfErrorTags),
      vocabularySelected: vocabularySelected.map((item) => item.id),
    };
    if (!input.mainIdeaOptionId || !input.evidenceSentenceId || !input.sentenceOptionId || !input.secondPassOptionId) {
      return Response.json({ error: "请完成主旨、证据、句子拆解与二次判断。" }, { status: 400 });
    }

    const result = scoreReadingAttempt(task, input);
    const current = await getCurrentUser();
    if (!current) {
      return Response.json({
        persisted: false,
        vocabularyAdded: [],
        ...result,
      });
    }

    await ensureUserWorkspace(current.userKey);
    const db = getDb();
    const vocabularyAdded: string[] = [];
    for (const item of vocabularySelected) {
      const [existing] = await db
        .select({ id: vocabularyItems.id })
        .from(vocabularyItems)
        .where(and(eq(vocabularyItems.userKey, current.userKey), eq(vocabularyItems.word, item.word)))
        .limit(1);
      if (existing) continue;
      const now = new Date().toISOString();
      await db.insert(vocabularyItems).values({
        id: crypto.randomUUID(),
        userKey: current.userKey,
        itemType: item.itemType,
        word: item.word,
        phonetic: "",
        meaning: null,
        meaningZh: item.meaningZh,
        definitionEn: item.definitionEn,
        example: item.example,
        exampleZh: item.exampleZh,
        partOfSpeech: item.itemType === "phrase" ? "phrase" : "",
        usageNoteZh: item.usageNoteZh,
        cnPitfallZh: null,
        pronunciationTipZh: null,
        collocationsJson: "[]",
        notes: `来自短阅读：${task.title}`,
        reviewStage: 0,
        nextReviewAt: now,
        recognitionStage: 0,
        recognitionNextReviewAt: now,
        productionStage: 0,
        productionNextReviewAt: now,
        createdAt: now,
        updatedAt: now,
      });
      vocabularyAdded.push(item.word);
    }

    const completedAt = new Date();
    const startedAt = new Date(completedAt.getTime() - input.durationMs);
    const hintCount = Object.values(hintUsage).filter(Boolean).length;
    await db.insert(readingSessions).values({
      id: crypto.randomUUID(),
      userKey: current.userKey,
      passageId: task.id,
      startedAt: startedAt.toISOString(),
      completedAt: completedAt.toISOString(),
      durationMs: input.durationMs,
      mainIdeaOptionId: input.mainIdeaOptionId,
      mainIdeaCorrect: result.correctness.mainIdea,
      mainIdeaDurationMs: input.mainIdeaDurationMs,
      evidenceSentenceId: input.evidenceSentenceId,
      evidenceCorrect: result.correctness.evidence,
      evidenceDurationMs: input.evidenceDurationMs,
      sentenceOptionId: input.sentenceOptionId,
      sentenceAnalysisCorrect: result.correctness.sentenceAnalysis,
      sentenceDurationMs: input.sentenceDurationMs,
      hintUsageJson: JSON.stringify(hintUsage),
      hintCount,
      errorTagsJson: JSON.stringify(result.errorTags),
      vocabularySelectedJson: JSON.stringify(vocabularySelected.map((item) => item.word)),
      secondPassOptionId: input.secondPassOptionId,
      secondPassCorrect: result.correctness.secondPass,
      createdAt: completedAt.toISOString(),
    });

    return Response.json({
      persisted: true,
      vocabularyAdded,
      ...result,
    }, { status: 201 });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Unable to save reading attempt" },
      { status: 500 },
    );
  }
}
