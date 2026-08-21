import { and, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { speakingSessions } from "../../../db/schema";
import { apiErrorResponse, unauthorizedResponse } from "../../lib/api-errors";
import { getRequestContext } from "../../lib/request-context";

export async function GET(request: Request) {
  const context = await getRequestContext(request);
  if (!context) return unauthorizedResponse();

  try {
    const db = await getDb();
    const [session] = await db
      .select()
      .from(speakingSessions)
      .where(
        and(
          eq(speakingSessions.userKey, context.userKey),
          eq(speakingSessions.sessionDate, context.today),
        ),
      )
      .limit(1);
    return Response.json({ session: session ?? null });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  const context = await getRequestContext(request);
  if (!context) return unauthorizedResponse();

  try {
    const payload = (await request.json()) as {
      prompt?: string;
      reflection?: string;
    };
    const prompt = payload.prompt?.trim().slice(0, 600) ?? "";
    const reflection = payload.reflection?.trim().slice(0, 800) ?? "";
    if (!prompt) return Response.json({ error: "prompt is required" }, { status: 400 });

    const db = await getDb();
    const now = new Date().toISOString();
    const [existing] = await db
      .select()
      .from(speakingSessions)
      .where(
        and(
          eq(speakingSessions.userKey, context.userKey),
          eq(speakingSessions.sessionDate, context.today),
        ),
      )
      .limit(1);

    const session = existing
      ? (
          await db
            .update(speakingSessions)
            .set({ prompt, reflection, completedAt: existing.completedAt ?? now, updatedAt: now })
            .where(eq(speakingSessions.id, existing.id))
            .returning()
        )[0]
      : (
          await db
            .insert(speakingSessions)
            .values({
              id: crypto.randomUUID(),
              userKey: context.userKey,
              sessionDate: context.today,
              prompt,
              reflection,
              completedAt: now,
              createdAt: now,
              updatedAt: now,
            })
            .returning()
        )[0];

    return Response.json({ session });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
