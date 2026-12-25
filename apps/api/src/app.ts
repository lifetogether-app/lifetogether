import type { Db } from "@lifetogether/db"
import { Hono } from "hono"
import type { Auth } from "./auth.ts"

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

  return app
}
