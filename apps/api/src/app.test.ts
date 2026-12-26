import { createDb } from "@lifetogether/db"
import { startTestDatabase } from "@lifetogether/db/testing"
import { describe, expect, it, onTestFinished, vi } from "vitest"
import { createTestApp } from "./test/app.ts"

it("keeps answers out of shared caches", async () => {
  const { db, stop } = await startTestDatabase()
  onTestFinished(stop)
  const { get } = createTestApp(db)

  for (const path of ["/api/auth/get-session", "/api/plans"]) {
    const res = await get(path)
    expect(res.headers.get("cache-control")).toBe("private, no-store")
  }
}, 120_000)

describe("GET /health", () => {
  it("is ok when the database answers", async () => {
    const { db, stop } = await startTestDatabase()
    onTestFinished(stop)

    const res = await createTestApp(db).app.request("/health")

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ status: "ok" })
  }, 120_000)

  it("is unavailable when the database cannot be reached", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {})
    onTestFinished(() => logged.mockRestore())
    // Nothing listens on port 1, so the connection is refused.
    const db = createDb("postgres://localhost:1/none")
    onTestFinished(() => db.$client.end())

    const res = await createTestApp(db).app.request("/health")

    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ status: "unavailable" })
    expect(logged).toHaveBeenCalledOnce()
  })
})
