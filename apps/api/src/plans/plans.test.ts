import { startTestDatabase } from "@lifetogether/db/testing"
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest"
import { cookiesFrom, createTestApp, type TestApp } from "../test/app.ts"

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

const signInAsJoshua = async () =>
  cookiesFrom(
    await signIn({
      sub: "google-joshua",
      name: "Joshua",
      email: "joshua@example.com",
    }),
  )

it("lists the plans for someone signed in", async () => {
  const res = await get("/api/plans", await signInAsJoshua())

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual([
    { id: expect.any(String), name: "New Testament", days: 260 },
  ])
})

it("describes one plan", async () => {
  const joshua = await signInAsJoshua()
  const [listed] = (await (await get("/api/plans", joshua)).json()) as [
    { id: string },
  ]

  const res = await get(`/api/plans/${listed.id}`, joshua)

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({
    id: listed.id,
    name: "New Testament",
    description: expect.stringMatching(/^Read the New Testament/),
    days: 260,
    sections: [
      { name: "The Gospels", chapters: 89 },
      { name: "Acts", chapters: 28 },
      { name: "Paul's letters", chapters: 87 },
      { name: "Hebrews to Jude", chapters: 34 },
      { name: "Revelation", chapters: 22 },
    ],
  })
})

it.each(["nonsense", "00000000-0000-4000-8000-000000000000"])(
  "has no plan with the ID %s",
  async (id) => {
    const res = await get(`/api/plans/${id}`, await signInAsJoshua())

    expect(res.status).toBe(404)
  },
)

it("turns away someone signed out", async () => {
  const res = await get("/api/plans")

  expect(res.status).toBe(401)
})
