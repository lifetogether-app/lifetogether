import { serve } from "@hono/node-server"
import { createDb } from "@lifetogether/db"
import { createApp } from "./app.ts"
import { createAuth } from "./auth.ts"
import { parseEnv } from "./env.ts"
import { createEsvClient } from "./esv.ts"
import { cachePassages } from "./esv-cache.ts"

const env = parseEnv(process.env)
const db = createDb(env.DATABASE_URL)
const auth = createAuth(db, {
  appUrl: env.APP_URL,
  secret: env.BETTER_AUTH_SECRET,
  google: {
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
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
