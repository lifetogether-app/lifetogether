import type { Db } from "@lifetogether/db"
import { createApp } from "../app.ts"
import type { EsvClient } from "../bible/esv.ts"
import { APP_URL, createTestAuth } from "./auth.ts"
import { stubGoogle } from "./fake-google.ts"

/** The Cookie header a browser would send after receiving `res`. */
export const cookiesFrom = (res: Response) =>
  res.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ")

/** The app, with the requests a browser would make to it. */
export function createTestApp(
  db: Db,
  esv: EsvClient = { getPassageText: async () => null },
) {
  const app = createApp({ db, auth: createTestAuth(db), esv })

  const get = (path: string, cookie = "") =>
    app.request(`${APP_URL}${path}`, { headers: { cookie } })

  const post = (path: string, body: object, cookie = "") =>
    app.request(`${APP_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: APP_URL, cookie },
      body: JSON.stringify(body),
    })

  async function startSignIn() {
    const res = await post("/api/auth/sign-in/social", {
      provider: "google",
      callbackURL: "/",
    })
    const { url } = (await res.json()) as { url: string }
    return { googleUrl: new URL(url), cookie: cookiesFrom(res) }
  }

  const returnFromGoogle = (query: Record<string, string>, cookie: string) =>
    get(`/api/auth/callback/google?${new URLSearchParams(query)}`, cookie)

  /** Signs in through a stand-in Google. Undo with vi.unstubAllGlobals(). */
  async function signIn(person: Parameters<typeof stubGoogle>[0]) {
    stubGoogle(person)
    const { googleUrl, cookie } = await startSignIn()
    const state = googleUrl.searchParams.get("state") ?? ""
    return returnFromGoogle({ code: "test-code", state }, cookie)
  }

  return { app, get, post, startSignIn, returnFromGoogle, signIn }
}

export type TestApp = ReturnType<typeof createTestApp>
