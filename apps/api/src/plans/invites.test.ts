import {
  type Db,
  planRunInvites,
  planRunParticipants,
  planRuns,
  plans,
  users,
} from "@lifetogether/db"
import { startTestDatabase } from "@lifetogether/db/testing"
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

beforeEach(async () => {
  joshua = await signInAs("Joshua")
  const [plan] = await db.select().from(plans)
  const res = await app.post(
    "/api/plan-runs",
    { planId: plan?.id, startDate: "2027-01-01", weekdays: [1, 2, 3, 4, 5] },
    joshua,
  )
  runId = ((await res.json()) as { id: string }).id
})

afterEach(async () => {
  vi.unstubAllGlobals()
  await db.delete(planRuns)
  await db.delete(users)
})

const invite = (cookie = joshua, id = runId) =>
  app.post(`/api/plan-runs/${id}/invites`, {}, cookie)

const inviteCode = async () =>
  ((await (await invite()).json()) as { code: string }).code

const accept = async (code: string, cookie: string) =>
  (await app.post(`/api/invites/${code}/accept`, {}, cookie)).status

const plansOn = async (today: string, cookie: string) =>
  (await app.get(`/api/plan-runs?today=${today}`, cookie)).json()

it("says who it is from and to what, even to someone signed out", async () => {
  const res = await app.get(`/api/invites/${await inviteCode()}`)

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({
    invitedBy: "Joshua",
    planName: "New Testament",
  })
})

it("lets several people join, on the same dates", async () => {
  const code = await inviteCode()
  const grace = await signInAs("Grace")
  const mei = await signInAs("Mei")

  expect(await accept(code, grace)).toBe(200)
  expect(await accept(code, mei)).toBe(200)

  expect(await plansOn("2027-01-05", mei)).toEqual([
    {
      id: runId,
      planName: "New Testament",
      others: ["Joshua", "Grace"],
      hasStarted: true,
      next: { date: "2027-01-05", references: ["Matthew 3"] },
      finishedToday: null,
    },
  ])
})

it("lasts for 7 days", async () => {
  const code = await inviteCode()
  const [saved] = await db.select().from(planRunInvites)
  const days =
    ((saved?.expiresAt.getTime() ?? 0) - Date.now()) / (24 * 60 * 60 * 1000)
  expect(days).toBeCloseTo(7, 2)

  await db
    .update(planRunInvites)
    .set({ expiresAt: new Date(Date.now() - 1000) })
  const grace = await signInAs("Grace")
  expect((await app.get(`/api/invites/${code}`)).status).toBe(404)
  expect(await accept(code, grace)).toBe(404)
  expect(await plansOn("2027-01-05", grace)).toEqual([])
})

it("changes nothing for someone already reading", async () => {
  const code = await inviteCode()
  const before = await db.select().from(planRunParticipants)

  expect(await accept(code, joshua)).toBe(200)

  expect(await db.select().from(planRunParticipants)).toEqual(before)
})

it("brings back someone who has left, with what they had finished", async () => {
  const code = await inviteCode()
  const grace = await signInAs("Grace")
  await accept(code, grace)
  await app.post(
    `/api/plan-runs/${runId}/finish`,
    { date: "2027-01-05" },
    grace,
  )
  await app.post(`/api/plan-runs/${runId}/end`, {}, grace)
  expect(await plansOn("2027-01-05", grace)).toEqual([])

  expect(await accept(code, grace)).toBe(200)

  expect(await plansOn("2027-01-05", grace)).toMatchObject([
    { id: runId, finishedToday: ["Matthew 3"] },
  ])
  expect(await plansOn("2027-01-05", joshua)).toMatchObject([
    { others: ["Grace"] },
  ])
})

it("can be made by anyone reading the plan, and nobody else", async () => {
  const grace = await signInAs("Grace")
  expect((await invite(grace)).status).toBe(404)
  expect((await invite(joshua, "nonsense")).status).toBe(404)
  expect((await invite("")).status).toBe(401)

  await accept(await inviteCode(), grace)
  expect((await invite(grace)).status).toBe(201)
})

it("needs a real code, and someone signed in to accept it", async () => {
  expect((await app.get("/api/invites/nonsense")).status).toBe(404)
  expect(await accept("nonsense", joshua)).toBe(404)
  expect(await accept(await inviteCode(), "")).toBe(401)
})
