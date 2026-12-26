import type { Db } from "@lifetogether/db"
import { createAuth } from "../auth.ts"
import type { SignUps } from "../sign-ups.ts"

export const APP_URL = "http://localhost:5173"

/** Anyone can sign up unless told otherwise. */
export function createTestAuth(
  db: Db,
  signUps: SignUps = { open: true, approvedEmails: [] },
) {
  return createAuth(db, {
    appUrl: APP_URL,
    secret: "a-test-secret-that-is-long-enough",
    google: { clientId: "test-client", clientSecret: "test-client-secret" },
    signUps,
  })
}
