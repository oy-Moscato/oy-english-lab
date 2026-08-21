import { and, asc, eq, isNull, like } from "drizzle-orm";
import { getDb } from "../../../db";
import { vocabularyItems } from "../../../db/schema";
import { apiErrorResponse, unauthorizedResponse } from "../../lib/api-errors";
import { getRequestContext } from "../../lib/request-context";

type EditableField =
  | "word"
  | "phonetic"
  | "meaning"
  | "example"
  | "partOfSpeech"
  | "notes";

function textField(
  payload: Record<string, unknown>,
  field: EditableField,
  maxLength: number,
): string | undefined {
  const value = payload[field];
  if (value === undefined) return undefined;
  if (typeof value !== "string") throw new Error(`${field} must be text`);
  return value.trim().slice(0, maxLength);
}

function editableValues(payload: Record<string, unknown>) {
  return {
    word: textField(payload, "word", 120),
    phonetic: textField(payload, "phonetic", 120),
    meaning: textField(payload, "meaning", 500),
    example: textField(payload, "example", 600),
    partOfSpeech: textField(payload, "partOfSpeech", 80),
    notes: textField(payload, "notes", 800),
  };
}

function hasValue(value: string | undefined): value is string {
  return value !== undefined;
}

export async function GET(request: Request) {
  const context = await getRequestContext(request);
  if (!context) return unauthorizedResponse();

  try {
    const search = new URL(request.url).searchParams.get("q")?.trim() ?? "";
    const db = await getDb();
    const filters = [
      eq(vocabularyItems.userKey, context.userKey),
      isNull(vocabularyItems.archivedAt),
    ];
    if (search) filters.push(like(vocabularyItems.word, `%${search}%`));

    const vocabulary = await db
      .select()
      .from(vocabularyItems)
      .where(and(...filters))
      .orderBy(asc(vocabularyItems.word));

    return Response.json({ vocabulary });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  const context = await getRequestContext(request);
  if (!context) return unauthorizedResponse();

  try {
    const payload = (await request.json()) as Record<string, unknown>;
    const values = editableValues(payload);
    if (!values.word || !values.meaning) {
      return Response.json(
        { error: "word and meaning are required" },
        { status: 400 },
      );
    }

    const db = await getDb();
    const now = new Date().toISOString();
    const [item] = await db
      .insert(vocabularyItems)
      .values({
        id: crypto.randomUUID(),
        userKey: context.userKey,
        word: values.word,
        phonetic: values.phonetic ?? "",
        meaning: values.meaning,
        example: values.example ?? "",
        partOfSpeech: values.partOfSpeech ?? "word",
        notes: values.notes ?? "",
        reviewStage: 0,
        nextReviewAt: now,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return Response.json({ item }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message.endsWith("must be text")) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    return apiErrorResponse(error);
  }
}

export async function PATCH(request: Request) {
  const context = await getRequestContext(request);
  if (!context) return unauthorizedResponse();

  try {
    const payload = (await request.json()) as Record<string, unknown>;
    const id = typeof payload.id === "string" ? payload.id : "";
    if (!id) return Response.json({ error: "id is required" }, { status: 400 });

    const values = editableValues(payload);
    if (values.word !== undefined && !values.word) {
      return Response.json({ error: "word cannot be empty" }, { status: 400 });
    }
    if (values.meaning !== undefined && !values.meaning) {
      return Response.json({ error: "meaning cannot be empty" }, { status: 400 });
    }

    const updates = Object.fromEntries(
      Object.entries(values).filter(([, value]) => hasValue(value)),
    ) as Partial<Record<EditableField, string>>;
    if (Object.keys(updates).length === 0) {
      return Response.json({ error: "no editable fields supplied" }, { status: 400 });
    }

    const db = await getDb();
    const [item] = await db
      .update(vocabularyItems)
      .set({ ...updates, updatedAt: new Date().toISOString() })
      .where(
        and(
          eq(vocabularyItems.id, id),
          eq(vocabularyItems.userKey, context.userKey),
          isNull(vocabularyItems.archivedAt),
        ),
      )
      .returning();

    if (!item) return Response.json({ error: "vocabulary item not found" }, { status: 404 });
    return Response.json({ item });
  } catch (error) {
    if (error instanceof Error && error.message.endsWith("must be text")) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    return apiErrorResponse(error);
  }
}

export async function DELETE(request: Request) {
  const context = await getRequestContext(request);
  if (!context) return unauthorizedResponse();

  try {
    const payload = (await request.json()) as { id?: string };
    if (!payload.id) return Response.json({ error: "id is required" }, { status: 400 });

    const db = await getDb();
    const [item] = await db
      .update(vocabularyItems)
      .set({ archivedAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
      .where(
        and(
          eq(vocabularyItems.id, payload.id),
          eq(vocabularyItems.userKey, context.userKey),
          isNull(vocabularyItems.archivedAt),
        ),
      )
      .returning({ id: vocabularyItems.id });

    if (!item) return Response.json({ error: "vocabulary item not found" }, { status: 404 });
    return Response.json({ ok: true });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
