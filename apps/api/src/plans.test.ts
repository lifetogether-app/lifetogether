import { startTestDatabase } from "@lifetogether/db/testing"
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest"
import { cookiesFrom, createTestApp, type TestApp } from "./test/app.ts"

let get: TestApp["get"]
let signIn: TestApp["signIn"]
let stop: (() => Promise<void>) | undefined

beforeAll(async () => {
  const database = await startTestDatabase()
  stop = database.stop
  ;({ get, signIn } = createTestApp(database.db))
}, 120_000)

afterAll(() => stop?.())
afterEach(() => vi.unstubAllGlobals())

it("lists the plans for someone signed in", async () => {
  const joshua = cookiesFrom(
    await signIn({
      sub: "google-joshua",
      name: "Joshua",
      email: "joshua@example.com",
    }),
  )

  const res = await get("/api/plans", joshua)

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual([
    { id: expect.any(String), name: "New Testament", days: 260 },
  ])
})

it("turns away someone signed out", async () => {
  const res = await get("/api/plans")

  expect(res.status).toBe(401)
})
