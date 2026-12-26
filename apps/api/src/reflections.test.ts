import {
  type Db,
  planRunParticipants,
  planRuns,
  plans,
  reflections,
  users,
} from "@lifetogether/db"
import { startTestDatabase } from "@lifetogether/db/testing"
import { eq } from "drizzle-orm"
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
let app: TestApp
let stop: (() => Promise<void>) | undefined
let joshua: string
let grace: string
let runId: string

beforeAll(async () => {
  const database = await startTestDatabase()
  db = database.db
  stop = database.stop
  app = createTestApp(db)
}, 120_000)

afterAll(() => stop?.())

const signInAs = async (name: string) =>
  cookiesFrom(
    await app.signIn({
      sub: name,
      name,
      email: `${name.toLowerCase()}@example.com`,
    }),
  )

// Joshua and Grace follow the same run.
beforeEach(async () => {
  joshua = await signInAs("Joshua")
  grace = await signInAs("Grace")
  const [plan] = await db.select().from(plans)
  const res = await app.post(
    "/api/plan-runs",
    { planId: plan?.id, startDate: "2027-01-01", weekdays: [1, 2, 3, 4, 5] },
    joshua,
  )
  runId = ((await res.json()) as { id: string }).id
  const [other] = await db.select().from(users).where(eq(users.name, "Grace"))
  await db
    .insert(planRunParticipants)
    .values({ planRunId: runId, userId: other?.id ?? "" })
})

afterEach(async () => {
  vi.unstubAllGlobals()
  await db.delete(planRuns)
  await db.delete(users)
})

const add = (change: object = {}, cookie = joshua, id = runId) =>
  app.post(
    `/api/plan-runs/${id}/reflections`,
    { date: "2027-01-05", body: "Lord, teach me to repent.", ...change },
    cookie,
  )

const addAndGetId = async () =>
  ((await (await add()).json()) as { id: string }).id

async function reflectionsOn(date: string, cookie = joshua) {
  const res = await app.get(
    `/api/plan-runs/${runId}/reading?today=${date}`,
    cookie,
  )
  return ((await res.json()) as { reflections: object[] }).reflections
}

it("come with the reading they were written about, oldest first", async () => {
  expect((await add({ body: "  First\n\nMore  " })).status).toBe(201)
  await add({ body: "Second" })

  expect(await reflectionsOn("2027-01-05")).toEqual([
    { id: expect.any(String), body: "First\n\nMore" },
    { id: expect.any(String), body: "Second" },
  ])
  expect(await reflectionsOn("2027-01-06")).toEqual([])
})

it("are private, even from others in the run", async () => {
  await add()

  expect(await reflectionsOn("2027-01-05", grace)).toEqual([])
})

it("stay with their reading when its date changes", async () => {
  await add()
  await app.post(
    `/api/plan-runs/${runId}/dates`,
    { today: "2027-01-05", startDate: "2027-01-11", weekdays: [1] },
    joshua,
  )

  expect(await reflectionsOn("2027-01-11")).toHaveLength(1)
})

it("can be edited by their author", async () => {
  const id = await addAndGetId()

  const res = await app.post(
    `/api/reflections/${id}`,
    { body: "Changed" },
    joshua,
  )

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ id, body: "Changed" })
  expect(await db.select().from(reflections)).toMatchObject([
    { body: "Changed", editedAt: expect.any(Date) },
  ])
})

it("can be deleted by their author", async () => {
  const id = await addAndGetId()
  await add({ body: "Another" })

  const res = await app.post(`/api/reflections/${id}/delete`, {}, joshua)

  expect(res.status).toBe(200)
  expect(await reflectionsOn("2027-01-05")).toMatchObject([{ body: "Another" }])
})

it("cannot be changed by anyone else", async () => {
  const id = await addAndGetId()
  const statusOf = async (path: string, cookie: string) =>
    (await app.post(path, { body: "Changed" }, cookie)).status

  expect(await statusOf(`/api/reflections/${id}`, grace)).toBe(404)
  expect(await statusOf(`/api/reflections/${id}/delete`, grace)).toBe(404)
  expect(await statusOf(`/api/reflections/${id}`, "")).toBe(401)
  expect(await statusOf("/api/reflections/nonsense", joshua)).toBe(404)
  expect(await reflectionsOn("2027-01-05")).toMatchObject([
    { body: "Lord, teach me to repent." },
  ])
})

it.each([
  ["nothing but spaces", { body: "  \n " }, 400],
  ["too much text", { body: "a".repeat(10_001) }, 400],
  ["a day that does not exist", { date: "soon" }, 400],
  ["a day without a reading", { date: "2027-01-02" }, 404],
])("cannot be saved with %s", async (_, change, status) => {
  expect((await add(change)).status).toBe(status)
  expect(await db.$count(reflections)).toBe(0)
})

it("can only be written by someone following the plan", async () => {
  expect((await add({}, await signInAs("Mei"))).status).toBe(404)
  expect((await add({}, joshua, "nonsense")).status).toBe(404)
  await app.post(`/api/plan-runs/${runId}/end`, {}, joshua)
  expect((await add()).status).toBe(404)
  expect(await db.$count(reflections)).toBe(0)
})

it("cannot be emptied by an edit", async () => {
  const id = await addAndGetId()

  const res = await app.post(`/api/reflections/${id}`, { body: " " }, joshua)

  expect(res.status).toBe(400)
  expect(await reflectionsOn("2027-01-05")).toHaveLength(1)
})
