import {
  type Db,
  planRunDays,
  planRunParticipants,
  planRuns,
  plans,
  users,
} from "@lifetogether/db"
import { startTestDatabase } from "@lifetogether/db/testing"
import { asc } from "drizzle-orm"
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
} from "vitest"
import { cookiesFrom, createTestApp, type TestApp } from "./test/app.ts"

let db: Db
let post: TestApp["post"]
let signIn: TestApp["signIn"]
let stop: (() => Promise<void>) | undefined
let joshua: string

beforeAll(async () => {
  const database = await startTestDatabase()
  db = database.db
  stop = database.stop
  ;({ post, signIn } = createTestApp(db))
}, 120_000)

afterAll(() => stop?.())

beforeEach(async () => {
  joshua = cookiesFrom(
    await signIn({
      sub: "google-joshua",
      name: "Joshua",
      email: "joshua@example.com",
    }),
  )
})

afterEach(async () => {
  vi.unstubAllGlobals()
  await db.delete(planRuns)
  await db.delete(users)
})

async function startPlan(change: object = {}, cookie = joshua) {
  const [newTestament] = await db.select().from(plans)
  const run = {
    planId: newTestament?.id,
    startDate: "2027-01-01",
    weekdays: [1, 2, 3, 4, 5],
    ...change,
  }
  return post("/api/plan-runs", run, cookie)
}

it("gives every day of the plan a date", async () => {
  const res = await startPlan()

  expect(res.status).toBe(201)
  const { id } = (await res.json()) as { id: string }
  const days = await db.select().from(planRunDays).orderBy(asc(planRunDays.day))
  expect(days).toHaveLength(260)
  expect(days[0]).toEqual({ planRunId: id, day: 1, date: "2027-01-01" })
  expect(days[1]).toEqual({ planRunId: id, day: 2, date: "2027-01-04" })
  expect(days[259]).toEqual({ planRunId: id, day: 260, date: "2027-12-30" })
})

it("belongs to the person who started it", async () => {
  const res = await startPlan()

  const { id } = (await res.json()) as { id: string }
  const [person] = await db.select().from(users)
  expect(await db.select().from(planRunParticipants)).toEqual([
    { planRunId: id, userId: person?.id, joinedAt: expect.any(Date) },
  ])
})

it.each([
  ["no weekdays", { weekdays: [] }, 400],
  ["a weekday that does not exist", { weekdays: [7] }, 400],
  ["a date that does not exist", { startDate: "2027-02-30" }, 400],
  ["a date far in the future", { startDate: "9999-01-01" }, 400],
  [
    "a plan that does not exist",
    { planId: "00000000-0000-4000-8000-000000000000" },
    404,
  ],
])("cannot start with %s", async (_, change, status) => {
  expect((await startPlan(change)).status).toBe(status)
  expect(await db.$count(planRuns)).toBe(0)
})

it("cannot start for someone signed out", async () => {
  expect((await startPlan({}, "")).status).toBe(401)
  expect(await db.$count(planRuns)).toBe(0)
})
