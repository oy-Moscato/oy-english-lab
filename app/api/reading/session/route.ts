import { desc, eq } from "drizzle-orm";
import { getDb } from "../../../../db";
import { readingSessions } from "../../../../db/schema";
import { readingTasks, serializeReadingTask } from "../../../content/reading-passages";
import { ensureUserWorkspace, getCurrentUser } from "../../_lib/learning";

export const dynamic = "force-dynamic";

export async function GET() {
  const current = await getCurrentUser();
  try {
    let taskIndex = 0;
    let completedCount = 0;
    if (current) {
      await ensureUserWorkspace(current.userKey);
      const history = await getDb()
        .select({ id: readingSessions.id })
        .from(readingSessions)
        .where(eq(readingSessions.userKey, current.userKey))
        .orderBy(desc(readingSessions.completedAt))
        .limit(24);
      completedCount = history.length;
      taskIndex = completedCount % readingTasks.length;
    }

    return Response.json({
      authenticated: Boolean(current),
      completedCount,
      task: serializeReadingTask(readingTasks[taskIndex]),
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Unable to load reading task" },
      { status: 500 },
    );
  }
}
