import type { Db } from "@lifetogether/db"
import { Hono } from "hono"
import { validator } from "hono/validator"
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

/** Answers 400 with `error` unless this part of the request fits the schema. */
const valid = <T extends "json" | "query", S extends z.ZodType>(
  target: T,
  schema: S,
  error: string,
) =>
  validator(target, (value, c) => {
    const result = schema.safeParse(value)
    return result.success ? result.data : c.json({ error }, 400)
  })

export function createApp({ db, auth, esv }: Dependencies) {
  // One chain, because the web app gets its types from what this returns.
  return (
    new Hono<{ Variables: { userId: string } }>()

      .get("/health", async (c) => {
        try {
          await db.execute("select 1")
          return c.json({ status: "ok" })
        } catch (error) {
          console.error("Health check could not reach the database", error)
          return c.json({ status: "unavailable" }, 503)
        }
      })

      // Vercel, which forwards these requests, may otherwise keep the answers.
      .use("/api/*", async (c, next) => {
        await next()
        c.header("Cache-Control", "private, no-store")
      })

      .on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw))

      // Someone invited sees what to before they sign in.
      .get("/api/invites/:code", async (c) => {
        const code = c.req.param("code")
        const invite =
          (await findInvite(db, code)) ?? (await findAppInvite(db, code))
        return invite
          ? c.json(invite)
          : c.json({ error: "No such invite" }, 404)
      })

      // Everything under /api from here on needs someone to be signed in.
      .use("/api/*", async (c, next) => {
        const session = await auth.api.getSession({
          headers: c.req.raw.headers,
        })
        if (!session) return c.json({ error: "Not signed in" }, 401)
        c.set("userId", session.user.id)
        return next()
      })

      .get("/api/plans", async (c) => c.json(await listPlans(db)))

      .get("/api/plans/:id", async (c) => {
        // Postgres reports an error when asked for an ID that is not a UUID.
        const id = z.uuid().safeParse(c.req.param("id"))
        const plan = id.success ? await findPlan(db, id.data) : null
        return plan ? c.json(plan) : c.json({ error: "No such plan" }, 404)
      })

      // "Today" is the reader's own date, which only their device knows.
      .get(
        "/api/plan-runs",
        valid("query", z.object({ today: calendarDate }), "Invalid date"),
        async (c) =>
          c.json(
            await listPlanRuns(db, c.get("userId"), c.req.valid("query").today),
          ),
      )

      .get(
        "/api/plan-runs/:id",
        valid("query", z.object({ today: calendarDate }), "Invalid date"),
        async (c) => {
          const id = z.uuid().safeParse(c.req.param("id"))
          const run =
            id.success &&
            (await findPlanRun(db, {
              id: id.data,
              userId: c.get("userId"),
              today: c.req.valid("query").today,
            }))
          return run ? c.json(run) : c.json({ error: "No such plan run" }, 404)
        },
      )

      // For the person's own calendar, so it never says what others have read.
      .get("/api/plan-runs/:id/days", async (c) => {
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
      .get(
        "/api/plan-runs/:id/reading",
        valid(
          "query",
          z.object({ date: calendarDate }),
          "Invalid plan run or date",
        ),
        async (c) => {
          const id = z.uuid().safeParse(c.req.param("id"))
          if (!id.success) {
            return c.json({ error: "Invalid plan run or date" }, 400)
          }

          const reading = await findReading(db, {
            id: id.data,
            userId: c.get("userId"),
            date: c.req.valid("query").date,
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
        },
      )

      .post(
        "/api/plan-runs/:id/finish",
        valid("json", finishedReading, "Invalid date"),
        async (c) => {
          const id = z.uuid().safeParse(c.req.param("id"))
          const finished =
            id.success &&
            (await finishReading(db, {
              ...c.req.valid("json"),
              id: id.data,
              userId: c.get("userId"),
            }))
          return finished
            ? c.json({})
            : c.json({ error: "No such reading" }, 404)
        },
      )

      .post(
        "/api/plan-runs/:id/undo-finish",
        valid("json", finishedReading, "Invalid date"),
        async (c) => {
          const id = z.uuid().safeParse(c.req.param("id"))
          const undone =
            id.success &&
            (await undoFinishReading(db, {
              ...c.req.valid("json"),
              id: id.data,
              userId: c.get("userId"),
            }))
          return undone ? c.json({}) : c.json({ error: "No such reading" }, 404)
        },
      )

      .post(
        "/api/plan-runs",
        valid("json", newPlanRun, "Invalid plan run"),
        async (c) => {
          const run = await startPlanRun(db, {
            ...c.req.valid("json"),
            userId: c.get("userId"),
          })
          return run ? c.json(run, 201) : c.json({ error: "No such plan" }, 404)
        },
      )

      .post(
        "/api/plan-runs/:id/dates",
        valid("json", newDates, "Invalid dates"),
        async (c) => {
          const id = z.uuid().safeParse(c.req.param("id"))
          const changed =
            id.success &&
            (await changePlanRunDates(db, {
              ...c.req.valid("json"),
              id: id.data,
              userId: c.get("userId"),
            }))
          return changed
            ? c.json({})
            : c.json({ error: "No readings to reschedule to those dates" }, 404)
        },
      )

      .post("/api/plan-runs/:id/end", async (c) => {
        const id = z.uuid().safeParse(c.req.param("id"))
        const ended =
          id.success &&
          (await endPlanRun(db, { id: id.data, userId: c.get("userId") }))
        return ended ? c.json({}) : c.json({ error: "No such plan run" }, 404)
      })

      .post("/api/plan-runs/:id/invites", async (c) => {
        const id = z.uuid().safeParse(c.req.param("id"))
        const invite =
          id.success &&
          (await createInvite(db, { id: id.data, userId: c.get("userId") }))
        return invite
          ? c.json(invite, 201)
          : c.json({ error: "No such plan run" }, 404)
      })

      .post("/api/invites", async (c) =>
        c.json(await createAppInvite(db, c.get("userId")), 201),
      )

      .post("/api/invites/:code/accept", async (c) => {
        const joined = await acceptInvite(db, {
          code: c.req.param("code"),
          userId: c.get("userId"),
        })
        return joined ? c.json({}) : c.json({ error: "No such invite" }, 404)
      })

      /** What others have shared about one day's reading. */
      .get(
        "/api/plan-runs/:id/shared-reflections",
        valid("query", z.object({ date: calendarDate }), "Invalid date"),
        async (c) => {
          const id = z.uuid().safeParse(c.req.param("id"))
          const shared =
            id.success &&
            (await listSharedReflections(db, {
              id: id.data,
              userId: c.get("userId"),
              date: c.req.valid("query").date,
            }))
          return shared
            ? c.json(shared)
            : c.json({ error: "No such reading" }, 404)
        },
      )

      .post(
        "/api/plan-runs/:id/reflections",
        valid("json", newReflection, "Invalid reflection"),
        async (c) => {
          const id = z.uuid().safeParse(c.req.param("id"))
          const added =
            id.success &&
            (await addReflection(db, {
              ...c.req.valid("json"),
              id: id.data,
              userId: c.get("userId"),
            }))
          if (added === "taken")
            return c.json({ error: "Already written" }, 409)
          return added
            ? c.json(added, 201)
            : c.json({ error: "No such reading" }, 404)
        },
      )

      .post(
        "/api/reflections/:id",
        valid("json", reflection, "Invalid reflection"),
        async (c) => {
          const id = z.uuid().safeParse(c.req.param("id"))
          const edited =
            id.success &&
            (await editReflection(db, {
              ...c.req.valid("json"),
              id: id.data,
              userId: c.get("userId"),
            }))
          return edited
            ? c.json(edited)
            : c.json({ error: "No such reflection" }, 404)
        },
      )

      .post("/api/reflections/:id/delete", async (c) => {
        const id = z.uuid().safeParse(c.req.param("id"))
        const deleted =
          id.success &&
          (await deleteReflection(db, { id: id.data, userId: c.get("userId") }))
        return deleted
          ? c.json({})
          : c.json({ error: "No such reflection" }, 404)
      })
  )
}

export type App = ReturnType<typeof createApp>
