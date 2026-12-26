import { type Db, reflections } from "@lifetogether/db"
import { and, asc, eq } from "drizzle-orm"
import { findDay } from "./plan-runs.ts"

const shown = { id: reflections.id, body: reflections.body }

/** What this person wrote about one day of a run, oldest first. */
export function listOwnReflections(
  db: Db,
  {
    planRunId,
    day,
    userId,
  }: { planRunId: string; day: number; userId: string },
) {
  return db
    .select(shown)
    .from(reflections)
    .where(
      and(
        eq(reflections.planRunId, planRunId),
        eq(reflections.day, day),
        eq(reflections.authorId, userId),
      ),
    )
    .orderBy(asc(reflections.createdAt))
}

/**
 * Saves what this person wrote about the reading on `date`. Returns null if
 * there is no such reading.
 */
export async function addReflection(
  db: Db,
  run: { id: string; userId: string; date: string; body: string },
) {
  const found = await findDay(db, run)
  if (!found) return null
  const [added] = await db
    .insert(reflections)
    .values({
      planRunId: run.id,
      day: found.day,
      authorId: run.userId,
      body: run.body,
    })
    .returning(shown)
  return added ?? null
}

/** Returns null if this person has no such reflection. */
export async function editReflection(
  db: Db,
  { id, userId, body }: { id: string; userId: string; body: string },
) {
  const [edited] = await db
    .update(reflections)
    .set({ body, editedAt: new Date() })
    .where(isOwn(id, userId))
    .returning(shown)
  return edited ?? null
}

/** Returns false if this person has no such reflection. */
export async function deleteReflection(
  db: Db,
  { id, userId }: { id: string; userId: string },
) {
  const deleted = await db
    .delete(reflections)
    .where(isOwn(id, userId))
    .returning({ id: reflections.id })
  return deleted.length > 0
}

const isOwn = (id: string, userId: string) =>
  and(eq(reflections.id, id), eq(reflections.authorId, userId))
