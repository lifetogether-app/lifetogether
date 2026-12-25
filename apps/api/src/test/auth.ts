import type { Db } from "@lifetogether/db"
import { createAuth } from "../auth.ts"

export const APP_URL = "http://localhost:5173"

export function createTestAuth(db: Db) {
  return createAuth(db, {
    appUrl: APP_URL,
    secret: "a-test-secret-that-is-long-enough",
    google: { clientId: "test-client", clientSecret: "test-client-secret" },
  })
}
