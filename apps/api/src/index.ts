import { serve } from "@hono/node-server"
import { createDb } from "@lifetogether/db"
import { createApp } from "./app.ts"
import { createAuth } from "./auth.ts"
import { createEsvClient } from "./bible/esv.ts"
import { cachePassages } from "./bible/esv-cache.ts"
import { parseEnv } from "./env.ts"

const env = parseEnv(process.env)
const db = createDb(env.DATABASE_URL)
const auth = createAuth(db, {
  appUrl: env.APP_URL,
  secret: env.BETTER_AUTH_SECRET,
  google: {
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
  },
  signUps: {
    open: env.SIGN_UPS === "open",
    approvedEmails: env.APPROVED_EMAILS,
  },
})
const app = createApp({
  db,
  auth,
  esv: cachePassages(createEsvClient(env.ESV_API_KEY)),
})

serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`LifeTogether API listening on port ${info.port}`)
})
