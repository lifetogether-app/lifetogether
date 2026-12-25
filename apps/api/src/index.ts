import { serve } from "@hono/node-server"
import { createDb } from "@lifetogether/db"
import { createApp } from "./app.ts"
import { parseEnv } from "./env.ts"

const env = parseEnv(process.env)
const app = createApp({ db: createDb(env.DATABASE_URL) })

serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`LifeTogether API listening on port ${info.port}`)
})
