import type { Db } from "@lifetogether/db"
import { Hono } from "hono"
import { z } from "zod"
import type { Auth } from "./auth.ts"
import { findPlan, listPlans } from "./plans.ts"

export function createApp({ db, auth }: { db: Db; auth: Auth }) {
  const app = new Hono()

  app.get("/health", async (c) => {
    try {
      await db.execute("select 1")
      return c.json({ status: "ok" })
    } catch (error) {
      console.error("Health check could not reach the database", error)
      return c.json({ status: "unavailable" }, 503)
    }
  })

  app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw))

  // Everything under /api from here on needs someone to be signed in.
  app.use("/api/*", async (c, next) => {
    const session = await auth.api.getSession({ headers: c.req.raw.headers })
    if (!session) return c.json({ error: "Not signed in" }, 401)
    return next()
  })

  app.get("/api/plans", async (c) => c.json(await listPlans(db)))

  app.get("/api/plans/:id", async (c) => {
    // Postgres reports an error when asked for an ID that is not a UUID.
    const id = z.uuid().safeParse(c.req.param("id"))
    const plan = id.success ? await findPlan(db, id.data) : null
    return plan ? c.json(plan) : c.json({ error: "No such plan" }, 404)
  })

  return app
}
