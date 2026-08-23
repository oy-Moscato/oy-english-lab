import { and, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { vocabularyItems } from "../../../db/schema";
import {
  ensureUserWorkspace,
  getCurrentUser,
  getUserItems,
  serializeVocabularyItem,
  unauthorizedResponse,
} from "../_lib/learning";

export const dynamic = "force-dynamic";

const maxLengths = {
  word: 180,
  meaningZh: 600,
  definitionEn: 600,
  example: 600,
  exampleZh: 600,
  usageNoteZh: 800,
  notes: 1200,
};

function clean(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function parseCollocations(value: unknown) {
  if (!Array.isArray(value)) return [] as string[];
  return value.filter((item): item is string => typeof item === "string").map((item) => item.trim().slice(0, 120)).filter(Boolean).slice(0, 12);
}

export async function GET() {
  const current = await getCurrentUser();
  if (!current) return unauthorizedResponse();
  try {
    const items = await getUserItems(current.userKey);
    return Response.json({ items: items.map(serializeVocabularyItem) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to load vocabulary" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const current = await getCurrentUser();
  if (!current) return unauthorizedResponse();
  try {
    const payload = (await request.json()) as Record<string, unknown>;
    const word = clean(payload.word, maxLengths.word);
    const meaningZh = clean(payload.meaningZh, maxLengths.meaningZh);
    const definitionEn = clean(payload.definitionEn, maxLengths.definitionEn);
    if (!word || !meaningZh || !definitionEn) {
      return Response.json({ error: "word、meaningZh 和 definitionEn 都不能为空。" }, { status: 400 });
    }

    const now = new Date().toISOString();
    const item = {
      id: crypto.randomUUID(),
      userKey: current.userKey,
      itemType: payload.itemType === "phrase" ? "phrase" : "word",
      word,
      phonetic: clean(payload.phonetic, 120),
      meaning: null,
      meaningZh,
      definitionEn,
      example: clean(payload.example, maxLengths.example),
      exampleZh: clean(payload.exampleZh, maxLengths.exampleZh),
      partOfSpeech: clean(payload.partOfSpeech, 80),
      usageNoteZh: clean(payload.usageNoteZh, maxLengths.usageNoteZh),
      cnPitfallZh: clean(payload.cnPitfallZh, 800) || null,
      pronunciationTipZh: clean(payload.pronunciationTipZh, 500) || null,
      collocationsJson: JSON.stringify(parseCollocations(payload.collocations)),
      notes: clean(payload.notes, maxLengths.notes),
      reviewStage: 0,
      nextReviewAt: now,
      recognitionStage: 0,
      recognitionNextReviewAt: now,
      productionStage: 0,
      productionNextReviewAt: now,
      createdAt: now,
      updatedAt: now,
    };
    await ensureUserWorkspace(current.userKey);
    const db = getDb();
    const [created] = await db.insert(vocabularyItems).values(item).returning();
    return Response.json({ item: serializeVocabularyItem(created) }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to create vocabulary" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const current = await getCurrentUser();
  if (!current) return unauthorizedResponse();
  const url = new URL(request.url);
  const itemId = url.searchParams.get("id") ?? "";
  if (!itemId) return Response.json({ error: "id is required" }, { status: 400 });
  try {
    const payload = (await request.json()) as Record<string, unknown>;
    const updates: Record<string, unknown> = { updatedAt: new Date().toISOString() };
    const stringFields: Array<[string, keyof typeof maxLengths]> = [
      ["word", "word"],
      ["meaningZh", "meaningZh"],
      ["definitionEn", "definitionEn"],
      ["example", "example"],
      ["exampleZh", "exampleZh"],
      ["usageNoteZh", "usageNoteZh"],
      ["notes", "notes"],
    ];
    for (const [field, maxField] of stringFields) {
      if (field in payload) updates[field] = clean(payload[field], maxLengths[maxField]);
    }
    if ("collocations" in payload) updates.collocationsJson = JSON.stringify(parseCollocations(payload.collocations));
    if ("itemType" in payload) updates.itemType = payload.itemType === "phrase" ? "phrase" : "word";
    if ("phonetic" in payload) updates.phonetic = clean(payload.phonetic, 120);
    if ("partOfSpeech" in payload) updates.partOfSpeech = clean(payload.partOfSpeech, 80);
    if ("cnPitfallZh" in payload) updates.cnPitfallZh = clean(payload.cnPitfallZh, 800) || null;
    if ("pronunciationTipZh" in payload) updates.pronunciationTipZh = clean(payload.pronunciationTipZh, 500) || null;

    await ensureUserWorkspace(current.userKey);
    const db = getDb();
    const [updated] = await db.update(vocabularyItems).set(updates).where(and(eq(vocabularyItems.id, itemId), eq(vocabularyItems.userKey, current.userKey))).returning();
    if (!updated) return Response.json({ error: "item not found" }, { status: 404 });
    return Response.json({ item: serializeVocabularyItem(updated) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to update vocabulary" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const current = await getCurrentUser();
  if (!current) return unauthorizedResponse();
  const itemId = new URL(request.url).searchParams.get("id") ?? "";
  if (!itemId) return Response.json({ error: "id is required" }, { status: 400 });
  try {
    await ensureUserWorkspace(current.userKey);
    const db = getDb();
    const deleted = await db.delete(vocabularyItems).where(and(eq(vocabularyItems.id, itemId), eq(vocabularyItems.userKey, current.userKey))).returning({ id: vocabularyItems.id });
    if (deleted.length === 0) return Response.json({ error: "item not found" }, { status: 404 });
    return Response.json({ ok: true, id: itemId });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to delete vocabulary" }, { status: 500 });
  }
}
