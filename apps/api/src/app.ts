import type { Db } from "@lifetogether/db"
import { Hono } from "hono"

export function createApp({ db }: { db: Db }) {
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

  return app
}
