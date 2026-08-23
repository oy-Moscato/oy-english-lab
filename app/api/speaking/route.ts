import { and, desc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { speakingSessions } from "../../../db/schema";
import { getDailySpeakingPrompt, speakingPrompts } from "../../content/speaking-prompts";
import {
  ensureUserWorkspace,
  getCurrentUser,
  todayKey,
  unauthorizedResponse,
} from "../_lib/learning";

export const dynamic = "force-dynamic";

export async function GET() {
  const current = await getCurrentUser();
  const prompt = getDailySpeakingPrompt();
  if (!current) {
    return Response.json({ authenticated: false, prompt, prompts: speakingPrompts });
  }
  try {
    await ensureUserWorkspace(current.userKey);
    const db = getDb();
    const [session] = await db.select().from(speakingSessions).where(and(eq(speakingSessions.userKey, current.userKey), eq(speakingSessions.promptId, prompt.id))).orderBy(desc(speakingSessions.completedAt)).limit(1);
    return Response.json({ authenticated: true, prompt, prompts: speakingPrompts, completedToday: Boolean(session?.completedAt.startsWith(todayKey())) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to load speaking prompt" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const current = await getCurrentUser();
  if (!current) return unauthorizedResponse();
  try {
    const payload = (await request.json()) as Record<string, unknown>;
    const promptId = typeof payload.promptId === "string" ? payload.promptId : "";
    const prompt = speakingPrompts.find((item) => item.id === promptId);
    const attempt = typeof payload.attempt === "string" ? payload.attempt.trim().slice(0, 2000) : "";
    const reflection = typeof payload.reflection === "string" ? payload.reflection.trim().slice(0, 1200) : "";
    const selfRating = Number(payload.selfRating);
    if (!prompt || !attempt || !Number.isInteger(selfRating) || selfRating < 1 || selfRating > 5) {
      return Response.json({ error: "promptId、attempt 和 1–5 的 selfRating 都是必填项。" }, { status: 400 });
    }

    await ensureUserWorkspace(current.userKey);
    const db = getDb();
    const completedAt = new Date().toISOString();
    const [session] = await db.insert(speakingSessions).values({
      id: crypto.randomUUID(),
      userKey: current.userKey,
      promptId,
      attempt,
      reflection,
      selfRating,
      completedAt,
    }).returning();
    return Response.json({ session: { ...session, completedDate: todayKey(new Date(completedAt)) } }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to save speaking session" }, { status: 500 });
  }
}
