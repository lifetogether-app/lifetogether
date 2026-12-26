import { sql } from "drizzle-orm"
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core"

// Better Auth reads and writes the next four tables, so their fields follow its
// schema: https://www.better-auth.com/docs/concepts/database

const createdAt = timestamp("created_at", { withTimezone: true })
  .notNull()
  .defaultNow()
const updatedAt = timestamp("updated_at", { withTimezone: true })
  .notNull()
  .defaultNow()

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt,
  updatedAt,
})

/** A signed-in browser. */
export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt,
    updatedAt,
  },
  (t) => [index().on(t.userId)],
)

/** A way for a user to sign in, such as their Google account. */
export const accounts = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    providerId: text("provider_id").notNull(),
    accountId: text("account_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt,
    updatedAt,
  },
  (t) => [index().on(t.userId)],
)

/** Short-lived values that protect a sign-in while it is in progress. */
export const verifications = pgTable(
  "verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt,
    updatedAt,
  },
  (t) => [index().on(t.identifier)],
)

/** The 66 books of the Bible. Filled in by a migration and never changed. */
export const bibleBooks = pgTable("bible_books", {
  /** The book's standard USFM code, such as MAT or 1CO. */
  code: text("code").primaryKey(),
  /** Genesis is 1 and Revelation is 66. */
  position: integer("position").notNull().unique(),
  name: text("name").notNull().unique(),
  chapters: integer("chapters").notNull(),
})

/** What to read on day 1, day 2 and so on. A plan has no dates of its own. */
export const plans = pgTable("plans", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  createdAt,
})

/** A passage to read on one day of a plan. Holds the reference, not the text. */
export const planPassages = pgTable(
  "plan_passages",
  {
    planId: uuid("plan_id")
      .notNull()
      .references(() => plans.id, { onDelete: "cascade" }),
    /** Counts from 1. */
    day: integer("day").notNull(),
    /** Counts from 1, for days with more than one passage. */
    orderInDay: integer("order_in_day").notNull(),
    book: text("book")
      .notNull()
      .references(() => bibleBooks.code),
    startChapter: integer("start_chapter").notNull(),
    /** Empty means from the start of the chapter. */
    startVerse: integer("start_verse"),
    endChapter: integer("end_chapter").notNull(),
    /** Empty means to the end of the chapter. */
    endVerse: integer("end_verse"),
  },
  (t) => [
    primaryKey({ columns: [t.planId, t.day, t.orderInDay] }),
    check("plan_passages_day_check", sql`${t.day} >= 1`),
    check("plan_passages_order_in_day_check", sql`${t.orderInDay} >= 1`),
    check(
      "plan_passages_start_check",
      sql`${t.startChapter} >= 1 and ${t.startVerse} >= 1`,
    ),
    check(
      "plan_passages_end_check",
      sql`${t.endVerse} >= 1 and (${t.endChapter} > ${t.startChapter} or (${t.endChapter} = ${t.startChapter} and (${t.startVerse} is null or ${t.endVerse} is null or ${t.endVerse} >= ${t.startVerse})))`,
    ),
  ],
)

/** One time through a plan, by one person or several together. */
export const planRuns = pgTable("plan_runs", {
  id: uuid("id").primaryKey().defaultRandom(),
  planId: uuid("plan_id")
    .notNull()
    .references(() => plans.id),
  /** Empty once that person deletes their account. */
  createdBy: text("created_by").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt,
})

/** The date of each day of the plan in one run. */
export const planRunDays = pgTable(
  "plan_run_days",
  {
    planRunId: uuid("plan_run_id")
      .notNull()
      .references(() => planRuns.id, { onDelete: "cascade" }),
    /** Matches the day in plan_passages. */
    day: integer("day").notNull(),
    date: date("date", { mode: "string" }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.planRunId, t.day] }),
    unique("plan_run_days_date_unique").on(t.planRunId, t.date),
  ],
)

/** The people following a run. */
export const planRunParticipants = pgTable(
  "plan_run_participants",
  {
    planRunId: uuid("plan_run_id")
      .notNull()
      .references(() => planRuns.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    joinedAt: timestamp("joined_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
  },
  (t) => [
    primaryKey({ columns: [t.planRunId, t.userId] }),
    index().on(t.userId),
  ],
)

/** The days each person has finished reading. A missed day has no row. */
export const completedDays = pgTable(
  "completed_days",
  {
    planRunId: uuid("plan_run_id")
      .notNull()
      .references(() => planRuns.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Has no foreign key to plan_run_days, because changing a run's dates
    // replaces those rows.
    day: integer("day").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.planRunId, t.userId, t.day] }),
    index().on(t.userId),
  ],
)

/** Whether others in the run can see a reflection. */
export const visibility = pgEnum("visibility", ["private", "shared"])

/** What someone writes about a day's reading. The app calls these notes. */
export const reflections = pgTable(
  "reflections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    planRunId: uuid("plan_run_id")
      .notNull()
      .references(() => planRuns.id, { onDelete: "cascade" }),
    // Has no foreign key, for the same reason as in completed_days.
    day: integer("day").notNull(),
    authorId: text("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    visibility: visibility("visibility").notNull().default("private"),
    createdAt,
    editedAt: timestamp("edited_at", { withTimezone: true }),
  },
  (t) => [unique().on(t.planRunId, t.day, t.authorId), index().on(t.authorId)],
)

/** Links that let people into the app, without joining anyone's run. */
export const appInvites = pgTable(
  "app_invites",
  {
    code: text("code").primaryKey(),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt,
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index().on(t.createdBy)],
)

/** Links that let people join a run until they expire. */
export const planRunInvites = pgTable(
  "plan_run_invites",
  {
    code: text("code").primaryKey(),
    planRunId: uuid("plan_run_id")
      .notNull()
      .references(() => planRuns.id, { onDelete: "cascade" }),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt,
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index().on(t.planRunId), index().on(t.createdBy)],
)
