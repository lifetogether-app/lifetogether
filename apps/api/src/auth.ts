import {
  accounts,
  type Db,
  sessions,
  users,
  verifications,
} from "@lifetogether/db"
import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { getOAuthState } from "better-auth/api"
import { maySignUp, type SignUps } from "./sign-ups.ts"

export type AuthConfig = {
  /** Where people open the app. The web app forwards /api to this server. */
  appUrl: string
  secret: string
  google: { clientId: string; clientSecret: string }
  signUps: SignUps
}

export function createAuth(
  db: Db,
  { appUrl, secret, google, signUps }: AuthConfig,
) {
  return betterAuth({
    baseURL: appUrl,
    secret,
    database: drizzleAdapter(db, {
      provider: "pg",
      usePlural: true,
      schema: { users, sessions, accounts, verifications },
    }),
    socialProviders: { google },
    user: {
      // Better Auth refuses the sign-in if this throws.
      async validateUserInfo({ user, source }) {
        if (source.action !== "create-user") return
        const { email, emailVerified } = user
        // What the web app sent along when the sign-in began.
        const inviteCode = (await getOAuthState())?.invite
        if (await maySignUp(db, signUps, { email, emailVerified, inviteCode }))
          return
        return { error: "invite_only" }
      },
    },
    advanced: {
      ipAddress: {
        // Online, x-forwarded-for also names Vercel. Better Auth ignores it
        // then, and would count everyone's sign-in attempts together.
        ipAddressHeaders: ["x-vercel-forwarded-for", "x-forwarded-for"],
      },
    },
    // A failed sign-in returns to the app with ?error=<code> in the address.
    onAPIError: { errorURL: appUrl },
  })
}

export type Auth = ReturnType<typeof createAuth>
