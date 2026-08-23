import { eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { userPreferences } from "../../../db/schema";
import {
  ensureUserWorkspace,
  getCurrentUser,
  scaffoldModes,
  speechLocales,
  unauthorizedResponse,
} from "../_lib/learning";

export const dynamic = "force-dynamic";

export async function GET() {
  const current = await getCurrentUser();
  if (!current) return unauthorizedResponse();
  try {
    await ensureUserWorkspace(current.userKey);
    const db = getDb();
    const [preferences] = await db.select().from(userPreferences).where(eq(userPreferences.userKey, current.userKey)).limit(1);
    return Response.json({ scaffoldMode: preferences?.scaffoldMode ?? "bilingual", speechLocale: preferences?.speechLocale ?? "en-US" });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to load preferences" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const current = await getCurrentUser();
  if (!current) return unauthorizedResponse();
  try {
    const payload = (await request.json()) as Record<string, unknown>;
    const scaffoldMode = payload.scaffoldMode;
    const speechLocale = payload.speechLocale;
    if (scaffoldMode !== undefined && !scaffoldModes.includes(scaffoldMode as (typeof scaffoldModes)[number])) {
      return Response.json({ error: "scaffoldMode 无效。" }, { status: 400 });
    }
    if (speechLocale !== undefined && !speechLocales.includes(speechLocale as (typeof speechLocales)[number])) {
      return Response.json({ error: "speechLocale 无效。" }, { status: 400 });
    }

    await ensureUserWorkspace(current.userKey);
    const db = getDb();
    const updates = {
      ...(scaffoldMode === undefined ? {} : { scaffoldMode: scaffoldMode as string }),
      ...(speechLocale === undefined ? {} : { speechLocale: speechLocale as string }),
      updatedAt: new Date().toISOString(),
    };
    const [preferences] = await db.update(userPreferences).set(updates).where(eq(userPreferences.userKey, current.userKey)).returning();
    return Response.json({ scaffoldMode: preferences.scaffoldMode, speechLocale: preferences.speechLocale });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to save preferences" }, { status: 500 });
  }
}
