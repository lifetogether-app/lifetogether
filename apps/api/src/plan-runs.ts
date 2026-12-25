import {
  type Db,
  planPassages,
  planRunDays,
  planRunParticipants,
  planRuns,
} from "@lifetogether/db"
import { asc, eq } from "drizzle-orm"
import { readingDates } from "./reading-dates.ts"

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
