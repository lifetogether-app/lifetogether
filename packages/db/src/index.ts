import { drizzle } from "drizzle-orm/postgres-js"
import * as schema from "./schema.ts"

export function createDb(url: string) {
  return drizzle(url, { schema })
}

export type Db = ReturnType<typeof createDb>

export * from "./schema.ts"
