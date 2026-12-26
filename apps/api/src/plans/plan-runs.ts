import {
  bibleBooks,
  completedDays,
  type Db,
  planPassages,
  planRunDays,
  planRunParticipants,
  planRuns,
  plans,
  reflections,
  users,
} from "@lifetogether/db"
import { and, asc, desc, eq, gte, inArray, isNull, ne } from "drizzle-orm"
import { formatReference } from "../bible/reference.ts"
import { dayAfter, readingDates } from "./reading-dates.ts"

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
      .values({ planId: run.planId, createdBy: run.userId })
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

/** The plan of a run, if this person is following it. */
async function findPlanOf(db: Db, run: { id: string; userId: string }) {
  const [found] = await db
    .select({
      planId: plans.id,
      planName: plans.name,
      createdBy: planRuns.createdBy,
    })
    .from(planRunParticipants)
    .innerJoin(planRuns, eq(planRuns.id, planRunParticipants.planRunId))
    .innerJoin(plans, eq(plans.id, planRuns.planId))
    .where(
      and(eq(planRunParticipants.planRunId, run.id), isFollowing(run.userId)),
    )
  return found
}

/** One plan this person is following, or null if they are not. */
export async function findPlanRun(
  db: Db,
  run: { id: string; userId: string; today: string },
) {
  const found = await findPlanOf(db, run)
  if (!found) return null

  const { days, earliestDate } = await findDaysToReschedule(db, run)
  const [next] = days
  const others = await findOthers(db, run)
  return {
    id: run.id,
    planName: found.planName,
    others: others.map(({ name }) => name),
    canChangeDates: found.createdBy === run.userId,
    /** Who else can change the dates. Null if nobody else following it can. */
    startedBy: others.find(({ id }) => id === found.createdBy)?.name ?? null,
    hasStarted: hasStarted(next, run.today),
    next: next
      ? {
          date: next.date,
          references: await findReferences(db, found.planId, next.day),
        }
      : null,
    /** From the next unfinished one on, even if some later ones are finished. */
    readingsToReschedule: days.length,
    /** The soonest that they can be rescheduled to. */
    earliestDate,
    weekdays: [
      ...new Set(days.map(({ date }) => new Date(date).getUTCDay())),
    ].sort(),
  }
}

/**
 * Reschedules the readings from the next unfinished one on, keeping the
 * earlier ones as they were. Returns false if the person did not start the run
 * or is no longer following it, it has no readings left, or the new dates start
 * too early.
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
      .where(
        and(
          eq(planRuns.id, run.id),
          eq(planRuns.createdBy, run.userId),
          isFollowing(run.userId),
        ),
      )
      .for("update")
    if (!following) return false

    const { days, earliestDate } = await findDaysToReschedule(tx, run)
    if (days.length === 0 || run.startDate < earliestDate) return false

    const dates = readingDates(run.startDate, run.weekdays, days.length)
    await tx.delete(planRunDays).where(
      and(
        eq(planRunDays.planRunId, run.id),
        inArray(
          planRunDays.day,
          days.map(({ day }) => day),
        ),
      ),
    )
    await tx.insert(planRunDays).values(
      dates.map((date, index) => ({
        planRunId: run.id,
        day: days[index]?.day ?? 0,
        date,
      })),
    )
    return true
  })
}

/**
 * The days from this person's next unfinished one on, `today` or later. Days
 * finished ahead of time are among them, so that rescheduling them all keeps
 * the plan in order.
 */
async function findDaysToReschedule(
  db: Pick<Db, "select">,
  run: { id: string; userId: string; today: string },
) {
  const days = await db
    .select({
      day: planRunDays.day,
      date: planRunDays.date,
      completedAt: completedDays.completedAt,
    })
    .from(planRunDays)
    .leftJoin(completedDays, isCompletedBy(run.userId))
    .where(
      and(eq(planRunDays.planRunId, run.id), gte(planRunDays.date, run.today)),
    )
    .orderBy(asc(planRunDays.date))
  const firstLeft = days.findIndex(({ completedAt }) => !completedAt)
  const start = firstLeft === -1 ? days.length : firstLeft
  const finished = days[start - 1]
  return {
    days: days.slice(start),
    earliestDate: finished ? dayAfter(finished.date) : run.today,
  }
}

/** Joins a run's days to the ones this person has finished. */
const isCompletedBy = (userId: string) =>
  and(
    eq(completedDays.planRunId, planRunDays.planRunId),
    eq(completedDays.day, planRunDays.day),
    eq(completedDays.userId, userId),
  )

/** Everyone else following a run, in the order they joined. */
function findOthers(db: Db, run: { id: string; userId: string }) {
  return db
    .select({ id: users.id, name: users.name })
    .from(planRunParticipants)
    .innerJoin(users, eq(users.id, planRunParticipants.userId))
    .where(
      and(
        eq(planRunParticipants.planRunId, run.id),
        ne(planRunParticipants.userId, run.userId),
        isNull(planRunParticipants.endedAt),
      ),
    )
    .orderBy(asc(planRunParticipants.joinedAt))
}

/** Whether a run has begun, given its next day. */
const hasStarted = (
  next: { day: number; date: string } | undefined,
  today: string,
) => !next || next.day > 1 || next.date === today

/** Matches the runs this person is in and has not ended. */
export const isFollowing = (userId: string) =>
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
 * The plans this person is following, newest first. Each comes with its next
 * unfinished reading, from `today` on, and today's if it is finished.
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
      const { days } = await findDaysToReschedule(db, { id, userId, today })
      const [next] = days
      const todays = await findReading(db, { id, userId, date: today })
      const others = await findOthers(db, { id, userId })
      return {
        id,
        planName,
        others: others.map(({ name }) => name),
        hasStarted: hasStarted(next, today),
        /** Null once the plan is over. */
        next: next
          ? {
              date: next.date,
              references: await findReferences(db, planId, next.day),
            }
          : null,
        finishedToday: todays?.finished ? todays.references : null,
      }
    }),
  )
}

/**
 * What this person reads in one run on `date`, and whether they have finished
 * it. Returns null if there is no reading that day or the run is not theirs.
 */
export async function findReading(
  db: Db,
  run: { id: string; userId: string; date: string },
) {
  const found = await findDay(db, run)
  if (!found) return null
  return {
    day: found.day,
    references: await findReferences(db, found.planId, found.day),
    finished: found.completedAt !== null,
    hasOthers: (await findOthers(db, run)).length > 0,
  }
}

/**
 * Records that this person has finished the reading on `date`. Doing it again
 * changes nothing. Returns false if there is no such reading.
 */
export async function finishReading(
  db: Db,
  run: { id: string; userId: string; date: string },
) {
  const found = await findDay(db, run)
  if (!found) return false
  await db
    .insert(completedDays)
    .values({ planRunId: run.id, userId: run.userId, day: found.day })
    .onConflictDoNothing()
  return true
}

/**
 * Marks the reading on `date` as unfinished again. Notes about it are kept.
 * Returns false if there is no such reading.
 */
export async function undoFinishReading(
  db: Db,
  run: { id: string; userId: string; date: string },
) {
  const found = await findDay(db, run)
  if (!found) return false
  await db
    .delete(completedDays)
    .where(
      and(
        eq(completedDays.planRunId, run.id),
        eq(completedDays.userId, run.userId),
        eq(completedDays.day, found.day),
      ),
    )
  return true
}

/** The day of a run that falls on `date`, if this person is following it. */
export async function findDay(
  db: Db,
  run: { id: string; userId: string; date: string },
) {
  const [found] = await db
    .select({
      planId: planRuns.planId,
      day: planRunDays.day,
      completedAt: completedDays.completedAt,
    })
    .from(planRunDays)
    .innerJoin(planRuns, eq(planRuns.id, planRunDays.planRunId))
    .innerJoin(
      planRunParticipants,
      eq(planRunParticipants.planRunId, planRunDays.planRunId),
    )
    .leftJoin(completedDays, isCompletedBy(run.userId))
    .where(
      and(
        eq(planRunDays.planRunId, run.id),
        eq(planRunDays.date, run.date),
        isFollowing(run.userId),
      ),
    )
  return found
}

/**
 * Every day of a run, with whether this person has finished it and what they
 * wrote about it. Returns null if they are not following the run.
 */
export async function listPlanRunDays(
  db: Db,
  run: { id: string; userId: string },
) {
  const found = await findPlanOf(db, run)
  if (!found) return null

  const references = await findReferencesByDay(db, found.planId)
  const days = await db
    .select({
      day: planRunDays.day,
      date: planRunDays.date,
      completedAt: completedDays.completedAt,
      reflection: {
        id: reflections.id,
        body: reflections.body,
        visibility: reflections.visibility,
      },
    })
    .from(planRunDays)
    .leftJoin(completedDays, isCompletedBy(run.userId))
    .leftJoin(
      reflections,
      and(
        eq(reflections.planRunId, planRunDays.planRunId),
        eq(reflections.day, planRunDays.day),
        eq(reflections.authorId, run.userId),
      ),
    )
    .where(eq(planRunDays.planRunId, run.id))
    .orderBy(asc(planRunDays.date))
  return {
    planName: found.planName,
    days: days.map(({ day, date, completedAt, reflection }) => ({
      date,
      references: references.get(day) ?? [],
      finished: completedAt !== null,
      reflection,
    })),
  }
}

async function findReferences(db: Db, planId: string, day: number) {
  return (await findReferencesByDay(db, planId, day)).get(day) ?? []
}

/** The passages of every day of a plan, or of only one. */
async function findReferencesByDay(db: Db, planId: string, day?: number) {
  const passages = await db
    .select({
      day: planPassages.day,
      book: bibleBooks.name,
      bookChapters: bibleBooks.chapters,
      startChapter: planPassages.startChapter,
      startVerse: planPassages.startVerse,
      endChapter: planPassages.endChapter,
      endVerse: planPassages.endVerse,
    })
    .from(planPassages)
    .innerJoin(bibleBooks, eq(bibleBooks.code, planPassages.book))
    .where(
      and(
        eq(planPassages.planId, planId),
        day === undefined ? undefined : eq(planPassages.day, day),
      ),
    )
    .orderBy(asc(planPassages.orderInDay))

  const byDay = new Map<number, string[]>()
  for (const { day, ...passage } of passages) {
    const references = byDay.get(day) ?? []
    byDay.set(day, [...references, formatReference(passage)])
  }
  return byDay
}
