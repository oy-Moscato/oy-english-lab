import { and, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { dailyNotes } from "../../../db/schema";
import { apiErrorResponse, unauthorizedResponse } from "../../lib/api-errors";
import { getRequestContext } from "../../lib/request-context";

export async function GET(request: Request) {
  const context = await getRequestContext(request);
  if (!context) return unauthorizedResponse();

  try {
    const db = await getDb();
    const [note] = await db
      .select()
      .from(dailyNotes)
      .where(
        and(
          eq(dailyNotes.userKey, context.userKey),
          eq(dailyNotes.noteDate, context.today),
        ),
      )
      .limit(1);
    return Response.json({ note: note ?? null });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PUT(request: Request) {
  const context = await getRequestContext(request);
  if (!context) return unauthorizedResponse();

  try {
    const payload = (await request.json()) as { content?: string };
    if (typeof payload.content !== "string") {
      return Response.json({ error: "content is required" }, { status: 400 });
    }

    const db = await getDb();
    const now = new Date().toISOString();
    const [existing] = await db
      .select()
      .from(dailyNotes)
      .where(
        and(
          eq(dailyNotes.userKey, context.userKey),
          eq(dailyNotes.noteDate, context.today),
        ),
      )
      .limit(1);

    const note = existing
      ? (
          await db
            .update(dailyNotes)
            .set({ content: payload.content.slice(0, 4000), updatedAt: now })
            .where(eq(dailyNotes.id, existing.id))
            .returning()
        )[0]
      : (
          await db
            .insert(dailyNotes)
            .values({
              id: crypto.randomUUID(),
              userKey: context.userKey,
              noteDate: context.today,
              content: payload.content.slice(0, 4000),
              updatedAt: now,
            })
            .returning()
        )[0];

    return Response.json({ note });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
