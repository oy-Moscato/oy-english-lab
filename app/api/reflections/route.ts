import { and, desc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { reflections } from "../../../db/schema";
import {
  ensureUserWorkspace,
  getCurrentUser,
  todayKey,
  unauthorizedResponse,
} from "../_lib/learning";

export const dynamic = "force-dynamic";

export async function GET() {
  const current = await getCurrentUser();
  if (!current) return unauthorizedResponse();
  try {
    await ensureUserWorkspace(current.userKey);
    const db = getDb();
    const rows = await db.select().from(reflections).where(eq(reflections.userKey, current.userKey)).orderBy(desc(reflections.updatedAt)).limit(20);
    return Response.json({ reflections: rows });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to load reflections" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const current = await getCurrentUser();
  if (!current) return unauthorizedResponse();
  try {
    const payload = (await request.json()) as Record<string, unknown>;
    const content = typeof payload.content === "string" ? payload.content.trim().slice(0, 2000) : "";
    if (!content) return Response.json({ error: "content is required" }, { status: 400 });
    await ensureUserWorkspace(current.userKey);
    const db = getDb();
    const now = new Date().toISOString();
    const dateKey = todayKey();
    const existing = await db.select({ id: reflections.id }).from(reflections).where(and(eq(reflections.userKey, current.userKey), eq(reflections.dateKey, dateKey))).limit(1);
    let reflection;
    if (existing[0]) {
      [reflection] = await db.update(reflections).set({ content, updatedAt: now }).where(and(eq(reflections.id, existing[0].id), eq(reflections.userKey, current.userKey))).returning();
    } else {
      [reflection] = await db.insert(reflections).values({ id: crypto.randomUUID(), userKey: current.userKey, dateKey, content, createdAt: now, updatedAt: now }).returning();
    }
    return Response.json({ reflection });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to save reflection" }, { status: 500 });
  }
}
