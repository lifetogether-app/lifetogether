import { PostgreSqlContainer } from "@testcontainers/postgresql"
import { createDb } from "./index.ts"

/** Starts a throwaway Postgres. Needs Docker. */
export async function startTestDatabase() {
  const container = await new PostgreSqlContainer("postgres:17-alpine").start()
  const db = createDb(container.getConnectionUri())

  return {
    db,
    stop: async () => {
      await db.$client.end()
      await container.stop()
    },
  }
}
