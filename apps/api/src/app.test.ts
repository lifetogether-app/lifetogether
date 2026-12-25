import { createDb } from "@lifetogether/db"
import { startTestDatabase } from "@lifetogether/db/testing"
import { describe, expect, it, onTestFinished, vi } from "vitest"
import { createApp } from "./app.ts"
import { createTestAuth } from "./test/auth.ts"

describe("GET /health", () => {
  it("is ok when the database answers", async () => {
    const { db, stop } = await startTestDatabase()
    onTestFinished(stop)

    const res = await createApp({ db, auth: createTestAuth(db) }).request(
      "/health",
    )

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ status: "ok" })
  }, 120_000)

  it("is unavailable when the database cannot be reached", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {})
    onTestFinished(() => logged.mockRestore())
    // Nothing listens on port 1, so the connection is refused.
    const db = createDb("postgres://localhost:1/none")
    onTestFinished(() => db.$client.end())

    const res = await createApp({ db, auth: createTestAuth(db) }).request(
      "/health",
    )

    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ status: "unavailable" })
    expect(logged).toHaveBeenCalledOnce()
  })
})
