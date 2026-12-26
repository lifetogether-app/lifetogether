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
import { cookiesFrom, createTestApp, type TestApp } from "../test/app.ts"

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
    {
      date: "2027-01-05",
      body: "Lord, teach me to repent.",
      visibility: "private",
      ...change,
    },
    cookie,
  )

const addAndGetId = async () =>
  ((await (await add()).json()) as { id: string }).id

async function reflectionOn(date: string, cookie = joshua) {
  const res = await app.get(
    `/api/plan-runs/${runId}/reading?today=${date}`,
    cookie,
  )
  return ((await res.json()) as { reflection: object | null }).reflection
}

it("come with the reading they were written about", async () => {
  expect((await add({ body: "  First\n\nMore  " })).status).toBe(201)

  expect(await reflectionOn("2027-01-05")).toEqual({
    id: expect.any(String),
    body: "First\n\nMore",
    visibility: "private",
  })
  expect(await reflectionOn("2027-01-06")).toBeNull()
})

const finish = (date: string, cookie: string) =>
  app.post(`/api/plan-runs/${runId}/finish`, { date }, cookie)

const sharedOn = (date: string, cookie: string) =>
  app.get(`/api/plan-runs/${runId}/shared-reflections?date=${date}`, cookie)

const notesSharedOn = async (date: string, cookie: string) =>
  ((await (await sharedOn(date, cookie)).json()) as { reflections: object[] })
    .reflections

it("are only seen by others in the run once shared", async () => {
  await finish("2027-01-05", grace)
  await finish("2027-01-06", grace)
  await finish("2027-01-05", joshua)
  const id = await addAndGetId()
  expect(await notesSharedOn("2027-01-05", grace)).toEqual([])

  await app.post(
    `/api/reflections/${id}`,
    { body: "Shared", visibility: "shared" },
    joshua,
  )

  expect(await reflectionOn("2027-01-05", grace)).toBeNull()
  expect(await notesSharedOn("2027-01-05", grace)).toEqual([
    { id: expect.any(String), author: "Joshua", body: "Shared" },
  ])
  expect(await notesSharedOn("2027-01-06", grace)).toEqual([])
  expect(await notesSharedOn("2027-01-05", joshua)).toEqual([])
})

it("are not shown to someone who has not finished the reading", async () => {
  await add({ visibility: "shared" })

  expect((await sharedOn("2027-01-05", grace)).status).toBe(404)
  await finish("2027-01-05", grace)
  expect(await (await sharedOn("2027-01-05", grace)).json()).toMatchObject({
    references: ["Matthew 3"],
    reflections: [{ author: "Joshua" }],
  })
})

it("are hidden again when made private", async () => {
  await finish("2027-01-05", grace)
  const res = await add({ visibility: "shared" })
  const { id } = (await res.json()) as { id: string }
  await app.post(
    `/api/reflections/${id}`,
    { body: "Changed", visibility: "private" },
    joshua,
  )

  expect(await notesSharedOn("2027-01-05", grace)).toEqual([])
})

it("are not shown to anyone outside the run", async () => {
  await finish("2027-01-05", grace)
  await add({ visibility: "shared" })

  const mei = await signInAs("Mei")
  expect((await sharedOn("2027-01-05", mei)).status).toBe(404)
  expect((await sharedOn("2027-01-05", "")).status).toBe(401)
  expect((await sharedOn("soon", grace)).status).toBe(400)
  await app.post(`/api/plan-runs/${runId}/end`, {}, grace)
  expect((await sharedOn("2027-01-05", grace)).status).toBe(404)
})

it("stay shared after their author leaves", async () => {
  await finish("2027-01-05", grace)
  await add({ visibility: "shared" })
  await app.post(`/api/plan-runs/${runId}/end`, {}, joshua)

  expect(await notesSharedOn("2027-01-05", grace)).toHaveLength(1)
})

it("come with whether anyone else is reading", async () => {
  const hasOthers = async () => {
    const path = `/api/plan-runs/${runId}/reading?today=2027-01-05`
    const res = await app.get(path, joshua)
    return ((await res.json()) as { hasOthers: boolean }).hasOthers
  }

  expect(await hasOthers()).toBe(true)
  await app.post(`/api/plan-runs/${runId}/end`, {}, grace)
  expect(await hasOthers()).toBe(false)
})

it("stay with their reading when its date changes", async () => {
  await add()
  await app.post(
    `/api/plan-runs/${runId}/dates`,
    { today: "2027-01-05", startDate: "2027-01-11", weekdays: [1] },
    joshua,
  )

  expect(await reflectionOn("2027-01-11")).not.toBeNull()
})

it("can be edited by their author", async () => {
  const id = await addAndGetId()

  const res = await app.post(
    `/api/reflections/${id}`,
    { body: "Changed", visibility: "shared" },
    joshua,
  )

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({
    id,
    body: "Changed",
    visibility: "shared",
  })
  expect(await db.select().from(reflections)).toMatchObject([
    { body: "Changed", editedAt: expect.any(Date) },
  ])
})

it("are kept to one for each person and day", async () => {
  await add({ body: "First" })

  expect((await add({ body: "Second" })).status).toBe(409)
  expect(await reflectionOn("2027-01-05")).toMatchObject({ body: "First" })
  expect((await add({ date: "2027-01-06" })).status).toBe(201)
  expect((await add({}, grace)).status).toBe(201)
})

it("can be deleted by their author, who can then write another", async () => {
  const id = await addAndGetId()

  const res = await app.post(`/api/reflections/${id}/delete`, {}, joshua)

  expect(res.status).toBe(200)
  expect(await reflectionOn("2027-01-05")).toBeNull()
  expect((await add({ body: "Another" })).status).toBe(201)
})

it("cannot be changed by anyone else", async () => {
  const id = await addAndGetId()
  const statusOf = async (path: string, cookie: string) =>
    (await app.post(path, { body: "Changed", visibility: "private" }, cookie))
      .status

  expect(await statusOf(`/api/reflections/${id}`, grace)).toBe(404)
  expect(await statusOf(`/api/reflections/${id}/delete`, grace)).toBe(404)
  expect(await statusOf(`/api/reflections/${id}`, "")).toBe(401)
  expect(await statusOf("/api/reflections/nonsense", joshua)).toBe(404)
  expect(await reflectionOn("2027-01-05")).toMatchObject({
    body: "Lord, teach me to repent.",
  })
})

it.each([
  ["nothing but spaces", { body: "  \n " }, 400],
  ["too much text", { body: "a".repeat(10_001) }, 400],
  ["an unknown visibility", { visibility: "public" }, 400],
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

  const res = await app.post(
    `/api/reflections/${id}`,
    { body: " ", visibility: "private" },
    joshua,
  )

  expect(res.status).toBe(400)
  expect(await reflectionOn("2027-01-05")).not.toBeNull()
})
