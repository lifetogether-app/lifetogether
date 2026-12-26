import { appInvites, type Db, users } from "@lifetogether/db"
import { startTestDatabase } from "@lifetogether/db/testing"
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest"
import { cookiesFrom, createTestApp, type TestApp } from "./test/app.ts"

let db: Db
let app: TestApp
let stop: (() => Promise<void>) | undefined

beforeAll(async () => {
  const database = await startTestDatabase()
  db = database.db
  stop = database.stop
  app = createTestApp(db)
}, 120_000)

afterAll(() => stop?.())

afterEach(async () => {
  vi.unstubAllGlobals()
  await db.delete(users)
})

const signIn = async () =>
  cookiesFrom(
    await app.signIn({
      sub: "joshua",
      name: "Joshua",
      email: "joshua@example.com",
    }),
  )

async function inviteCode(cookie: string) {
  const res = await app.post("/api/invites", {}, cookie)
  expect(res.status).toBe(201)
  return ((await res.json()) as { code: string }).code
}

it("says who it is from, even to someone signed out", async () => {
  const code = await inviteCode(await signIn())

  const res = await app.get(`/api/invites/${code}`)

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ invitedBy: "Joshua", planName: null })
})

it("stops working once it has expired", async () => {
  const code = await inviteCode(await signIn())
  await db.update(appInvites).set({ expiresAt: new Date(Date.now() - 1000) })

  expect((await app.get(`/api/invites/${code}`)).status).toBe(404)
})

it("has no plan to join", async () => {
  const cookie = await signIn()
  const code = await inviteCode(cookie)

  const res = await app.post(`/api/invites/${code}/accept`, {}, cookie)

  expect(res.status).toBe(404)
})

it("can only be made by someone signed in", async () => {
  expect((await app.post("/api/invites", {})).status).toBe(401)
})
