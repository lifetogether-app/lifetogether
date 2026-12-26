import type { Db } from "@lifetogether/db"
import { Hono } from "hono"
import { z } from "zod"
import { createAppInvite, findAppInvite } from "./app-invites.ts"
import type { Auth } from "./auth.ts"
import { type EsvClient, esvUrl } from "./bible/esv.ts"
import { acceptInvite, createInvite, findInvite } from "./plans/invites.ts"
import {
  changePlanRunDates,
  endPlanRun,
  findPlanRun,
  findReading,
  finishReading,
  listPlanRunDays,
  listPlanRuns,
  startPlanRun,
  undoFinishReading,
} from "./plans/plan-runs.ts"
import { findPlan, listPlans } from "./plans/plans.ts"
import {
  addReflection,
  deleteReflection,
  editReflection,
  findOwnReflection,
  listSharedReflections,
} from "./reading/reflections.ts"

type Dependencies = {
  db: Db
  auth: Auth
  esv: EsvClient
}

// The bounds only keep out nonsense, such as the year 9999.
const calendarDate = z.iso
  .date()
  .refine((date) => date >= "2000-01-01" && date <= "2100-01-01")

const schedule = z.object({
  startDate: calendarDate,
  /** 0 is Sunday. */
  weekdays: z.array(z.int().min(0).max(6)).min(1),
})

const newPlanRun = schedule.extend({ planId: z.uuid() })

// Starting before today could land on the dates of earlier readings.
const newDates = schedule
  .extend({ today: calendarDate })
  .refine(({ startDate, today }) => startDate >= today)

const finishedReading = z.object({ date: calendarDate })

const reflection = z.object({
  body: z.string().trim().min(1).max(10_000),
  visibility: z.enum(["private", "shared"]),
})

const newReflection = reflection.extend({ date: calendarDate })

export function createApp({ db, auth, esv }: Dependencies) {
  const app = new Hono<{ Variables: { userId: string } }>()

  app.get("/health", async (c) => {
    try {
      await db.execute("select 1")
      return c.json({ status: "ok" })
    } catch (error) {
      console.error("Health check could not reach the database", error)
      return c.json({ status: "unavailable" }, 503)
    }
  })

  // Vercel, which forwards these requests, may otherwise keep the answers.
  app.use("/api/*", async (c, next) => {
    await next()
    c.header("Cache-Control", "private, no-store")
  })

  app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw))

  // Someone invited sees what to before they sign in.
  app.get("/api/invites/:code", async (c) => {
    const code = c.req.param("code")
    const invite =
      (await findInvite(db, code)) ?? (await findAppInvite(db, code))
    return invite ? c.json(invite) : c.json({ error: "No such invite" }, 404)
  })

  // Everything under /api from here on needs someone to be signed in.
  app.use("/api/*", async (c, next) => {
    const session = await auth.api.getSession({ headers: c.req.raw.headers })
    if (!session) return c.json({ error: "Not signed in" }, 401)
    c.set("userId", session.user.id)
    return next()
  })

  app.get("/api/plans", async (c) => c.json(await listPlans(db)))

  app.get("/api/plans/:id", async (c) => {
    // Postgres reports an error when asked for an ID that is not a UUID.
    const id = z.uuid().safeParse(c.req.param("id"))
    const plan = id.success ? await findPlan(db, id.data) : null
    return plan ? c.json(plan) : c.json({ error: "No such plan" }, 404)
  })

  // "Today" is the reader's own date, which only their device knows.
  app.get("/api/plan-runs", async (c) => {
    const today = calendarDate.safeParse(c.req.query("today"))
    if (!today.success) return c.json({ error: "Invalid date" }, 400)
    return c.json(await listPlanRuns(db, c.get("userId"), today.data))
  })

  app.get("/api/plan-runs/:id", async (c) => {
    const id = z.uuid().safeParse(c.req.param("id"))
    const today = calendarDate.safeParse(c.req.query("today"))
    if (!today.success) return c.json({ error: "Invalid date" }, 400)

    const run =
      id.success &&
      (await findPlanRun(db, {
        id: id.data,
        userId: c.get("userId"),
        today: today.data,
      }))
    return run ? c.json(run) : c.json({ error: "No such plan run" }, 404)
  })

  // For the person's own calendar, so it never says what others have read.
  app.get("/api/plan-runs/:id/days", async (c) => {
    const id = z.uuid().safeParse(c.req.param("id"))
    const days =
      id.success &&
      (await listPlanRunDays(db, { id: id.data, userId: c.get("userId") }))
    return days ? c.json(days) : c.json({ error: "No such plan run" }, 404)
  })

  /**
   * One day's passages with their text, and what the person wrote about them.
   * Null on a day without a reading.
   */
  app.get("/api/plan-runs/:id/reading", async (c) => {
    const id = z.uuid().safeParse(c.req.param("id"))
    const date = calendarDate.safeParse(c.req.query("date"))
    if (!id.success || !date.success) {
      return c.json({ error: "Invalid plan run or date" }, 400)
    }

    const reading = await findReading(db, {
      id: id.data,
      userId: c.get("userId"),
      date: date.data,
    })
    if (!reading) return c.json(null)

    const passages = await Promise.all(
      reading.references.map(async (reference) => ({
        reference,
        url: esvUrl(reference),
        text: await esv.getPassageText(reference),
      })),
    )
    const reflection = await findOwnReflection(db, {
      planRunId: id.data,
      day: reading.day,
      userId: c.get("userId"),
    })
    const { finished, hasOthers } = reading
    return c.json({ passages, finished, hasOthers, reflection })
  })

  app.post("/api/plan-runs/:id/finish", async (c) => {
    const id = z.uuid().safeParse(c.req.param("id"))
    const body = finishedReading.safeParse(await c.req.json().catch(() => null))
    if (!body.success) return c.json({ error: "Invalid date" }, 400)

    const finished =
      id.success &&
      (await finishReading(db, {
        ...body.data,
        id: id.data,
        userId: c.get("userId"),
      }))
    return finished ? c.json({}) : c.json({ error: "No such reading" }, 404)
  })

  app.post("/api/plan-runs/:id/undo-finish", async (c) => {
    const id = z.uuid().safeParse(c.req.param("id"))
    const body = finishedReading.safeParse(await c.req.json().catch(() => null))
    if (!body.success) return c.json({ error: "Invalid date" }, 400)

    const undone =
      id.success &&
      (await undoFinishReading(db, {
        ...body.data,
        id: id.data,
        userId: c.get("userId"),
      }))
    return undone ? c.json({}) : c.json({ error: "No such reading" }, 404)
  })

  app.post("/api/plan-runs", async (c) => {
    const body = newPlanRun.safeParse(await c.req.json().catch(() => null))
    if (!body.success) return c.json({ error: "Invalid plan run" }, 400)

    const run = await startPlanRun(db, {
      ...body.data,
      userId: c.get("userId"),
    })
    return run ? c.json(run, 201) : c.json({ error: "No such plan" }, 404)
  })

  app.post("/api/plan-runs/:id/dates", async (c) => {
    const id = z.uuid().safeParse(c.req.param("id"))
    const body = newDates.safeParse(await c.req.json().catch(() => null))
    if (!body.success) return c.json({ error: "Invalid dates" }, 400)

    const changed =
      id.success &&
      (await changePlanRunDates(db, {
        ...body.data,
        id: id.data,
        userId: c.get("userId"),
      }))
    return changed
      ? c.json({})
      : c.json({ error: "No readings to reschedule to those dates" }, 404)
  })

  app.post("/api/plan-runs/:id/end", async (c) => {
    const id = z.uuid().safeParse(c.req.param("id"))
    const ended =
      id.success &&
      (await endPlanRun(db, { id: id.data, userId: c.get("userId") }))
    return ended ? c.json({}) : c.json({ error: "No such plan run" }, 404)
  })

  app.post("/api/plan-runs/:id/invites", async (c) => {
    const id = z.uuid().safeParse(c.req.param("id"))
    const invite =
      id.success &&
      (await createInvite(db, { id: id.data, userId: c.get("userId") }))
    return invite
      ? c.json(invite, 201)
      : c.json({ error: "No such plan run" }, 404)
  })

  app.post("/api/invites", async (c) =>
    c.json(await createAppInvite(db, c.get("userId")), 201),
  )

  app.post("/api/invites/:code/accept", async (c) => {
    const joined = await acceptInvite(db, {
      code: c.req.param("code"),
      userId: c.get("userId"),
    })
    return joined ? c.json({}) : c.json({ error: "No such invite" }, 404)
  })

  /** What others have shared about one day's reading. */
  app.get("/api/plan-runs/:id/shared-reflections", async (c) => {
    const id = z.uuid().safeParse(c.req.param("id"))
    const date = calendarDate.safeParse(c.req.query("date"))
    if (!date.success) return c.json({ error: "Invalid date" }, 400)

    const shared =
      id.success &&
      (await listSharedReflections(db, {
        id: id.data,
        userId: c.get("userId"),
        date: date.data,
      }))
    return shared ? c.json(shared) : c.json({ error: "No such reading" }, 404)
  })

  app.post("/api/plan-runs/:id/reflections", async (c) => {
    const id = z.uuid().safeParse(c.req.param("id"))
    const body = newReflection.safeParse(await c.req.json().catch(() => null))
    if (!body.success) return c.json({ error: "Invalid reflection" }, 400)

    const added =
      id.success &&
      (await addReflection(db, {
        ...body.data,
        id: id.data,
        userId: c.get("userId"),
      }))
    if (added === "taken") return c.json({ error: "Already written" }, 409)
    return added
      ? c.json(added, 201)
      : c.json({ error: "No such reading" }, 404)
  })

  app.post("/api/reflections/:id", async (c) => {
    const id = z.uuid().safeParse(c.req.param("id"))
    const body = reflection.safeParse(await c.req.json().catch(() => null))
    if (!body.success) return c.json({ error: "Invalid reflection" }, 400)

    const edited =
      id.success &&
      (await editReflection(db, {
        ...body.data,
        id: id.data,
        userId: c.get("userId"),
      }))
    return edited
      ? c.json(edited)
      : c.json({ error: "No such reflection" }, 404)
  })

  app.post("/api/reflections/:id/delete", async (c) => {
    const id = z.uuid().safeParse(c.req.param("id"))
    const deleted =
      id.success &&
      (await deleteReflection(db, { id: id.data, userId: c.get("userId") }))
    return deleted ? c.json({}) : c.json({ error: "No such reflection" }, 404)
  })

  return app
}
