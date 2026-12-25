import { PostgreSqlContainer } from "@testcontainers/postgresql"
import { createDb } from "./index.ts"
import { runMigrations } from "./migrate.ts"

/** Starts a throwaway, fully migrated Postgres. Needs Docker. */
export async function startTestDatabase() {
  const container = await new PostgreSqlContainer("postgres:17-alpine").start()
  const url = container.getConnectionUri()
  await runMigrations(url)
  const db = createDb(url)

  return {
    db,
    stop: async () => {
      await db.$client.end()
      await container.stop()
    },
  }
}
