import { type Db, reflections, users } from "@lifetogether/db"
import { and, asc, eq, ne } from "drizzle-orm"
import { findDay, findReading } from "../plans/plan-runs.ts"

type Content = { body: string; visibility: "private" | "shared" }

const shown = {
  id: reflections.id,
  body: reflections.body,
  visibility: reflections.visibility,
}

/** What this person wrote about one day of a run, or null. */
export async function findOwnReflection(
  db: Db,
  {
    planRunId,
    day,
    userId,
  }: { planRunId: string; day: number; userId: string },
) {
  const [found] = await db
    .select(shown)
    .from(reflections)
    .where(
      and(
        eq(reflections.planRunId, planRunId),
        eq(reflections.day, day),
        eq(reflections.authorId, userId),
      ),
    )
  return found ?? null
}

/**
 * The reading on `date` and what others have shared about it, oldest first.
 * Returns null if this person has no such reading, or has not finished it.
 */
export async function listSharedReflections(
  db: Db,
  run: { id: string; userId: string; date: string },
) {
  const reading = await findReading(db, run)
  if (!reading?.finished) return null
  const shared = await db
    .select({
      id: reflections.id,
      author: users.name,
      body: reflections.body,
    })
    .from(reflections)
    .innerJoin(users, eq(users.id, reflections.authorId))
    .where(
      and(
        eq(reflections.planRunId, run.id),
        eq(reflections.day, reading.day),
        ne(reflections.authorId, run.userId),
        eq(reflections.visibility, "shared"),
      ),
    )
    .orderBy(asc(reflections.createdAt))
  return { references: reading.references, reflections: shared }
}

/**
 * Saves what this person wrote about the reading on `date`. Returns null if
 * there is no such reading, and "taken" if they have already written about it.
 */
export async function addReflection(
  db: Db,
  run: Content & { id: string; userId: string; date: string },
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
      visibility: run.visibility,
    })
    .onConflictDoNothing()
    .returning(shown)
  return added ?? "taken"
}

/** Returns null if this person has no such reflection. */
export async function editReflection(
  db: Db,
  { id, userId, body, visibility }: Content & { id: string; userId: string },
) {
  const [edited] = await db
    .update(reflections)
    .set({ body, visibility, editedAt: new Date() })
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
