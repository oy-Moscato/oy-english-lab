import { desc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { examSnapshots } from "../../../db/schema";
import { defaultCet4Prior } from "../../../lib/adaptive-priority";
import {
  ensureUserWorkspace,
  getCurrentUser,
  unauthorizedResponse,
} from "../_lib/learning";

export const dynamic = "force-dynamic";

const examTypes = ["cet4", "cet6", "toefl", "ielts", "custom"] as const;

function numberField(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : Number.NaN;
}

function validExamDate(value: unknown) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  return Number.isNaN(Date.parse(`${value}T00:00:00Z`)) ? undefined : value;
}

export async function GET() {
  const current = await getCurrentUser();
  if (!current) {
    return Response.json({
      authenticated: false,
      snapshots: [],
      initialPrior: defaultCet4Prior,
    });
  }

  try {
    await ensureUserWorkspace(current.userKey);
    const snapshots = await getDb()
      .select()
      .from(examSnapshots)
      .where(eq(examSnapshots.userKey, current.userKey))
      .orderBy(desc(examSnapshots.createdAt))
      .limit(20);
    return Response.json({ authenticated: true, snapshots, initialPrior: defaultCet4Prior });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Unable to load exam snapshots" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const current = await getCurrentUser();
  if (!current) return unauthorizedResponse();

  try {
    const payload = (await request.json()) as Record<string, unknown>;
    if ("userKey" in payload) {
      return Response.json({ error: "userKey 由服务器身份生成，客户端不能指定。" }, { status: 400 });
    }

    const examType = typeof payload.examType === "string" && examTypes.includes(payload.examType as typeof examTypes[number])
      ? payload.examType
      : "";
    const examDate = validExamDate(payload.examDate);
    const totalScore = numberField(payload.totalScore);
    const listeningScore = numberField(payload.listeningScore);
    const readingScore = numberField(payload.readingScore);
    const writingTranslationScore = numberField(payload.writingTranslationScore);
    const scores = [totalScore, listeningScore, readingScore, writingTranslationScore];

    if (!examType || examDate === undefined || scores.some((score) => !Number.isFinite(score) || score < 0)) {
      return Response.json({ error: "请检查考试类型、日期与各项分数。" }, { status: 400 });
    }
    if (examType === "cet4" && (
      totalScore > 710 || listeningScore > 248.5 || readingScore > 248.5 || writingTranslationScore > 213
    )) {
      return Response.json({ error: "CET-4 分数超过了对应分项上限。" }, { status: 400 });
    }

    await ensureUserWorkspace(current.userKey);
    const [snapshot] = await getDb().insert(examSnapshots).values({
      id: crypto.randomUUID(),
      userKey: current.userKey,
      examType,
      examDate,
      totalScore,
      listeningScore,
      readingScore,
      writingTranslationScore,
      sourceType: "manual",
      createdAt: new Date().toISOString(),
    }).returning();

    return Response.json({ snapshot }, { status: 201 });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Unable to save exam snapshot" },
      { status: 500 },
    );
  }
}
