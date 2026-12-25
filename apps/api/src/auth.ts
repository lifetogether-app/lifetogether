import {
  accounts,
  type Db,
  sessions,
  users,
  verifications,
} from "@lifetogether/db"
import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"

export type AuthConfig = {
  /** Where people open the app. The web app forwards /api to this server. */
  appUrl: string
  secret: string
  google: { clientId: string; clientSecret: string }
}

export function createAuth(db: Db, { appUrl, secret, google }: AuthConfig) {
  return betterAuth({
    baseURL: appUrl,
    secret,
    database: drizzleAdapter(db, {
      provider: "pg",
      usePlural: true,
      schema: { users, sessions, accounts, verifications },
    }),
    socialProviders: { google },
    // A failed sign-in returns to the app with ?error=<code> in the address.
    onAPIError: { errorURL: appUrl },
  })
}

export type Auth = ReturnType<typeof createAuth>
