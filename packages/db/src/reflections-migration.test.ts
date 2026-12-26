import { readFile } from "node:fs/promises"
import { asc, sql } from "drizzle-orm"
import { afterAll, beforeAll, expect, it } from "vitest"
import { type Db, planRuns, plans, reflections, users } from "./index.ts"
import { startTestDatabase } from "./testing.ts"

let db: Db
let stop: (() => Promise<void>) | undefined

beforeAll(async () => {
  const database = await startTestDatabase()
  db = database.db
  stop = database.stop
})

afterAll(() => stop?.())

it("joins what someone wrote on the same day, keeping private words private", async () => {
  // Puts the table back to how it was before the migration.
  await db.execute(sql`
    ALTER TABLE reflections
    DROP CONSTRAINT reflections_plan_run_id_day_author_id_unique
  `)
  await db.execute(sql`
    CREATE INDEX reflections_plan_run_id_day_index
    ON reflections (plan_run_id, day)
  `)
  await db.insert(users).values([
    { id: "joshua", name: "Joshua", email: "joshua@example.com" },
    { id: "grace", name: "Grace", email: "grace@example.com" },
  ])
  const [plan] = await db.select().from(plans)
  const [run] = await db
    .insert(planRuns)
    .values({ planId: plan?.id ?? "" })
    .returning()
  const write = (
    minute: number,
    authorId: string,
    day: number,
    body: string,
    visibility: "private" | "shared",
  ) => ({
    planRunId: run?.id ?? "",
    authorId,
    day,
    body,
    visibility,
    createdAt: new Date(Date.UTC(2027, 0, 1, 0, minute)),
  })
  await db
    .insert(reflections)
    .values([
      write(3, "joshua", 1, "Third", "shared"),
      write(1, "joshua", 1, "First", "shared"),
      write(2, "joshua", 1, "Second", "private"),
      write(4, "joshua", 2, "One", "shared"),
      write(5, "joshua", 2, "Two", "shared"),
      write(6, "joshua", 3, "Alone", "shared"),
      write(7, "grace", 1, "Hers", "shared"),
    ])

  const migration = await readFile(
    new URL("../migrations/0012_one_reflection_per_day.sql", import.meta.url),
    "utf8",
  )
  for (const statement of migration.split("--> statement-breakpoint")) {
    await db.execute(sql.raw(statement))
  }

  const left = await db
    .select()
    .from(reflections)
    .orderBy(asc(reflections.createdAt))
  expect(
    left.map(({ authorId, day, body, visibility }) => [
      authorId,
      day,
      body,
      visibility,
    ]),
  ).toEqual([
    ["joshua", 1, "First\n\nSecond\n\nThird", "private"],
    ["joshua", 2, "One\n\nTwo", "shared"],
    ["joshua", 3, "Alone", "shared"],
    ["grace", 1, "Hers", "shared"],
  ])
})
