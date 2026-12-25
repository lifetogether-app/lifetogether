import { drizzle } from "drizzle-orm/postgres-js"

export function createDb(url: string) {
  return drizzle(url)
}

export type Db = ReturnType<typeof createDb>
