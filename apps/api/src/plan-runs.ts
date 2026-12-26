import {
  bibleBooks,
  type Db,
  planPassages,
  planRunDays,
  planRunParticipants,
  planRuns,
  plans,
} from "@lifetogether/db"
import { and, asc, desc, eq, gte, isNull } from "drizzle-orm"
import { readingDates } from "./reading-dates.ts"
import { formatReference } from "./reference.ts"

type NewPlanRun = {
  userId: string
  planId: string
  startDate: string
  /** The days of the week to read on. 0 is Sunday. */
  weekdays: number[]
}

/** Starts a plan for one person. Returns null if there is no such plan. */
export function startPlanRun(db: Db, run: NewPlanRun) {
  return db.transaction(async (tx) => {
    const days = await tx
      .selectDistinct({ day: planPassages.day })
      .from(planPassages)
      .where(eq(planPassages.planId, run.planId))
      .orderBy(asc(planPassages.day))
    if (days.length === 0) return null

    const [created] = await tx
      .insert(planRuns)
      .values({ planId: run.planId })
      .returning({ id: planRuns.id })
    if (!created) throw new Error("The plan run was not created")
    const planRunId = created.id

    const dates = readingDates(run.startDate, run.weekdays, days.length)
    await tx.insert(planRunDays).values(
      dates.map((date, index) => ({
        planRunId,
        day: days[index]?.day ?? index + 1,
        date,
      })),
    )
    await tx
      .insert(planRunParticipants)
      .values({ planRunId, userId: run.userId })
    return created
  })
}

/** One plan this person is following, or null if they are not. */
export async function findPlanRun(
  db: Db,
  run: { id: string; userId: string; today: string },
) {
  const [found] = await db
    .select({ planId: plans.id, planName: plans.name })
    .from(planRunParticipants)
    .innerJoin(planRuns, eq(planRuns.id, planRunParticipants.planRunId))
    .innerJoin(plans, eq(plans.id, planRuns.planId))
    .where(
      and(eq(planRunParticipants.planRunId, run.id), isFollowing(run.userId)),
    )
  if (!found) return null

  const left = await findDaysLeft(db, run.id, run.today)
  const [next] = left
  return {
    id: run.id,
    planName: found.planName,
    hasStarted: hasStarted(next, run.today),
    next: next
      ? {
          date: next.date,
          references: await findReferences(db, found.planId, next.day),
        }
      : null,
    readingsLeft: left.length,
    weekdays: [
      ...new Set(left.map(({ date }) => new Date(date).getUTCDay())),
    ].sort(),
  }
}

/**
 * Gives the readings from `today` on new dates, keeping the earlier ones as
 * they were. Returns false if the person is not following the run or it has no
 * readings left.
 */
export function changePlanRunDates(
  db: Db,
  run: {
    id: string
    userId: string
    today: string
    startDate: string
    weekdays: number[]
  },
) {
  return db.transaction(async (tx) => {
    // The lock makes two changes at once happen one after the other.
    const [following] = await tx
      .select({ id: planRuns.id })
      .from(planRuns)
      .innerJoin(
        planRunParticipants,
        eq(planRunParticipants.planRunId, planRuns.id),
      )
      .where(and(eq(planRuns.id, run.id), isFollowing(run.userId)))
      .for("update")
    if (!following) return false

    const left = await findDaysLeft(tx, run.id, run.today)
    if (left.length === 0) return false

    const dates = readingDates(run.startDate, run.weekdays, left.length)
    await tx
      .delete(planRunDays)
      .where(
        and(
          eq(planRunDays.planRunId, run.id),
          gte(planRunDays.date, run.today),
        ),
      )
    await tx.insert(planRunDays).values(
      dates.map((date, index) => ({
        planRunId: run.id,
        day: left[index]?.day ?? 0,
        date,
      })),
    )
    return true
  })
}

/** The days of a run from `today` on, soonest first. */
function findDaysLeft(
  db: Pick<Db, "select">,
  planRunId: string,
  today: string,
) {
  return db
    .select({ day: planRunDays.day, date: planRunDays.date })
    .from(planRunDays)
    .where(
      and(eq(planRunDays.planRunId, planRunId), gte(planRunDays.date, today)),
    )
    .orderBy(asc(planRunDays.date))
}

/** Whether a run has begun, given its next day. */
const hasStarted = (
  next: { day: number; date: string } | undefined,
  today: string,
) => !next || next.day > 1 || next.date === today

/** Matches the runs this person is in and has not ended. */
const isFollowing = (userId: string) =>
  and(
    eq(planRunParticipants.userId, userId),
    isNull(planRunParticipants.endedAt),
  )

/**
 * Ends a run for one person, keeping its record. Returns false if they are not
 * following it.
 */
export async function endPlanRun(db: Db, run: { id: string; userId: string }) {
  const ended = await db
    .update(planRunParticipants)
    .set({ endedAt: new Date() })
    .where(
      and(eq(planRunParticipants.planRunId, run.id), isFollowing(run.userId)),
    )
    .returning({ id: planRunParticipants.planRunId })
  return ended.length > 0
}

/**
 * The plans this person is following, newest first. Each comes with its reading
 * for `today`, or else the next one.
 */
export async function listPlanRuns(db: Db, userId: string, today: string) {
  const runs = await db
    .select({ id: planRuns.id, planId: plans.id, planName: plans.name })
    .from(planRunParticipants)
    .innerJoin(planRuns, eq(planRuns.id, planRunParticipants.planRunId))
    .innerJoin(plans, eq(plans.id, planRuns.planId))
    .where(isFollowing(userId))
    .orderBy(desc(planRunParticipants.joinedAt))

  return Promise.all(
    runs.map(async ({ id, planId, planName }) => {
      const [next] = await findDaysLeft(db, id, today).limit(1)
      return {
        id,
        planName,
        hasStarted: hasStarted(next, today),
        /** Null once the plan is over. */
        next: next
          ? {
              date: next.date,
              references: await findReferences(db, planId, next.day),
            }
          : null,
      }
    }),
  )
}

/**
 * What this person reads in one run on `today`. Returns null if there is no
 * reading that day or the run is not theirs.
 */
export async function findReferencesForDate(
  db: Db,
  run: { id: string; userId: string; today: string },
) {
  const [found] = await db
    .select({ planId: planRuns.planId, day: planRunDays.day })
    .from(planRunDays)
    .innerJoin(planRuns, eq(planRuns.id, planRunDays.planRunId))
    .innerJoin(
      planRunParticipants,
      eq(planRunParticipants.planRunId, planRunDays.planRunId),
    )
    .where(
      and(
        eq(planRunDays.planRunId, run.id),
        eq(planRunDays.date, run.today),
        isFollowing(run.userId),
      ),
    )
  return found ? findReferences(db, found.planId, found.day) : null
}

async function findReferences(db: Db, planId: string, day: number) {
  const passages = await db
    .select({
      book: bibleBooks.name,
      bookChapters: bibleBooks.chapters,
      startChapter: planPassages.startChapter,
      startVerse: planPassages.startVerse,
      endChapter: planPassages.endChapter,
      endVerse: planPassages.endVerse,
    })
    .from(planPassages)
    .innerJoin(bibleBooks, eq(bibleBooks.code, planPassages.book))
    .where(and(eq(planPassages.planId, planId), eq(planPassages.day, day)))
    .orderBy(asc(planPassages.orderInDay))
  return passages.map(formatReference)
}
