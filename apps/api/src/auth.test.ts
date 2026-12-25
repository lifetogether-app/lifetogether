import { type Db, sessions, users } from "@lifetogether/db"
import { startTestDatabase } from "@lifetogether/db/testing"
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest"
import { createApp } from "./app.ts"
import { APP_URL, createTestAuth } from "./test/auth.ts"
import { stubGoogle } from "./test/fake-google.ts"

let db: Db
let app: ReturnType<typeof createApp>
let stop: (() => Promise<void>) | undefined

beforeAll(async () => {
  const database = await startTestDatabase()
  db = database.db
  stop = database.stop
  app = createApp({ db, auth: createTestAuth(db) })
}, 120_000)

afterAll(() => stop?.())

afterEach(async () => {
  vi.unstubAllGlobals()
  await db.delete(users)
})

const joshua = {
  sub: "google-joshua",
  name: "Joshua",
  email: "joshua@example.com",
}

/** The Cookie header a browser would send after receiving `res`. */
const cookiesFrom = (res: Response) =>
  res.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ")

function post(path: string, body: object, cookie = "") {
  return app.request(`${APP_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: APP_URL, cookie },
    body: JSON.stringify(body),
  })
}

async function startSignIn() {
  const res = await post("/api/auth/sign-in/social", {
    provider: "google",
    callbackURL: "/",
  })
  const { url } = (await res.json()) as { url: string }
  return { googleUrl: new URL(url), cookie: cookiesFrom(res) }
}

function returnFromGoogle(query: Record<string, string>, cookie: string) {
  const params = new URLSearchParams(query)
  return app.request(`${APP_URL}/api/auth/callback/google?${params}`, {
    headers: { cookie },
  })
}

async function signIn(person: typeof joshua) {
  stubGoogle(person)
  const { googleUrl, cookie } = await startSignIn()
  const state = googleUrl.searchParams.get("state") ?? ""
  return returnFromGoogle({ code: "test-code", state }, cookie)
}

async function getSession(cookie: string) {
  const res = await app.request(`${APP_URL}/api/auth/get-session`, {
    headers: { cookie },
  })
  return res.json()
}

describe("signing in with Google", () => {
  it("sends people to Google and asks it to return them to the app", async () => {
    const { googleUrl } = await startSignIn()

    expect(googleUrl.origin).toBe("https://accounts.google.com")
    expect(googleUrl.searchParams.get("redirect_uri")).toBe(
      `${APP_URL}/api/auth/callback/google`,
    )
  })

  it("creates the user and signs them in", async () => {
    const res = await signIn(joshua)

    expect(res.status).toBe(302)
    expect(res.headers.get("location")).toBe("/")
    expect(await getSession(cookiesFrom(res))).toMatchObject({
      user: { name: "Joshua", email: "joshua@example.com" },
    })
  })

  it("recognises someone who has signed in before", async () => {
    await signIn(joshua)
    await signIn(joshua)

    expect(await db.$count(users)).toBe(1)
    expect(await db.$count(sessions)).toBe(2)
  })

  it("returns to the app with an error when Google access is refused", async () => {
    const { googleUrl, cookie } = await startSignIn()
    const state = googleUrl.searchParams.get("state") ?? ""

    const res = await returnFromGoogle(
      { error: "access_denied", state },
      cookie,
    )

    const location = new URL(res.headers.get("location") ?? "", APP_URL)
    expect(location.origin).toBe(APP_URL)
    expect(location.searchParams.get("error")).toBe("access_denied")
    expect(await db.$count(users)).toBe(0)
  })

  it("rejects a return from Google that this browser did not start", async () => {
    stubGoogle(joshua)
    const { googleUrl } = await startSignIn()
    const state = googleUrl.searchParams.get("state") ?? ""

    await returnFromGoogle({ code: "test-code", state }, "")

    expect(await db.$count(users)).toBe(0)
  })
})

describe("signing out", () => {
  it("ends the session on the server", async () => {
    const cookie = cookiesFrom(await signIn(joshua))

    const res = await post("/api/auth/sign-out", {}, cookie)

    expect(res.status).toBe(200)
    expect(await getSession(cookie)).toBeNull()
    expect(await db.$count(sessions)).toBe(0)
  })
})
