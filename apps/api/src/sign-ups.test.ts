import {
  appInvites,
  type Db,
  planRunInvites,
  planRuns,
  plans,
  sessions,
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
import { cookiesFrom, createTestApp, type TestApp } from "./test/app.ts"
import { APP_URL } from "./test/auth.ts"

let db: Db
let app: TestApp
let stop: (() => Promise<void>) | undefined
let joshuasCookie: string

const joshua = { sub: "j", name: "Joshua", email: "joshua@example.com" }
const mei = { sub: "m", name: "Mei", email: "mei@example.com" }

beforeAll(async () => {
  const database = await startTestDatabase()
  db = database.db
  stop = database.stop
  app = createTestApp(db, undefined, {
    open: false,
    approvedEmails: ["joshua@example.com"],
  })
}, 120_000)

afterAll(() => stop?.())

beforeEach(async () => {
  joshuasCookie = cookiesFrom(await app.signIn(joshua))
})

afterEach(async () => {
  vi.unstubAllGlobals()
  await db.delete(planRuns)
  await db.delete(users)
})

async function post(path: string, body: object) {
  const res = await app.post(path, body, joshuasCookie)
  return (await res.json()) as { id: string; code: string }
}

const appInvite = async () => (await post("/api/invites", {})).code

async function planInvite() {
  const [plan] = await db.select().from(plans)
  const run = await post("/api/plan-runs", {
    planId: plan?.id,
    startDate: "2027-01-01",
    weekdays: [1],
  })
  return (await post(`/api/plan-runs/${run.id}/invites`, {})).code
}

const names = async () =>
  (await db.select({ name: users.name }).from(users)).map(({ name }) => name)

async function expectRefused(res: Response) {
  const location = new URL(res.headers.get("location") ?? "", APP_URL)
  expect(location.origin).toBe(APP_URL)
  expect(location.searchParams.get("error")).toBe("invite_only")
  expect(await names()).toEqual(["Joshua"])
  // Only Joshua's own.
  expect(await db.$count(sessions)).toBe(1)
}

it("lets in someone on the approved list", async () => {
  expect(await names()).toEqual(["Joshua"])
})

it("refuses someone without an invite", async () => {
  await expectRefused(await app.signIn(mei))
})

it("refuses a made-up invite", async () => {
  await expectRefused(await app.signIn(mei, "made-up"))
})

it.each([
  ["the app", appInvite],
  ["a plan", planInvite],
])("lets in someone invited to %s", async (_, invite) => {
  await app.signIn(mei, await invite())

  expect((await names()).sort()).toEqual(["Joshua", "Mei"])
})

it.each([
  ["the app", appInvite],
  ["a plan", planInvite],
])("refuses an expired invite to %s", async (_, invite) => {
  const code = await invite()
  const expiresAt = new Date(Date.now() - 1000)
  await db.update(appInvites).set({ expiresAt })
  await db.update(planRunInvites).set({ expiresAt })

  await expectRefused(await app.signIn(mei, code))
})

it("lets someone who already has an account back in without an invite", async () => {
  await app.signIn(mei, await appInvite())

  const res = await app.signIn(mei)

  expect(res.headers.get("location")).toBe("/")
  expect(await db.$count(sessions)).toBe(3)
})

it("refuses an approved email that Google has not verified", async () => {
  await db.delete(users)

  await app.signIn({ ...joshua, email_verified: false })

  expect(await names()).toEqual([])
})

it("lets anyone in once sign-ups are open", async () => {
  const open = createTestApp(db, undefined, { open: true, approvedEmails: [] })

  await open.signIn(mei)

  expect((await names()).sort()).toEqual(["Joshua", "Mei"])
})
