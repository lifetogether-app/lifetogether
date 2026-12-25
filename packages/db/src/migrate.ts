import { resolve } from "node:path"
import { drizzle } from "drizzle-orm/postgres-js"
import { migrate } from "drizzle-orm/postgres-js/migrator"

const migrationsFolder = resolve(import.meta.dirname, "../migrations")

/** Brings the database at `url` up to date with the migrations folder. */
export async function runMigrations(url: string) {
  // Postgres sends a notice about each table that already exists. Ignore them.
  const db = drizzle({ connection: { url, onnotice: () => {} } })
  try {
    await migrate(db, { migrationsFolder })
  } finally {
    await db.$client.end()
  }
}
