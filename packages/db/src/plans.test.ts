import { asc, eq } from "drizzle-orm"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { bibleBooks, type Db, planPassages, plans } from "./index.ts"
import { startTestDatabase } from "./testing.ts"

let db: Db
let stop: (() => Promise<void>) | undefined

beforeAll(async () => {
  const database = await startTestDatabase()
  db = database.db
  stop = database.stop
})

afterAll(() => stop?.())

describe("the books of the Bible", () => {
  it("are all there, with every chapter", async () => {
    const books = await db
      .select()
      .from(bibleBooks)
      .orderBy(asc(bibleBooks.position))

    expect(books).toHaveLength(66)
    expect(books[0]).toMatchObject({ position: 1, name: "Genesis" })
    expect(books[65]).toMatchObject({ position: 66, name: "Revelation" })
    // The Old Testament has 929 chapters and the New Testament has 260.
    expect(books.reduce((sum, book) => sum + book.chapters, 0)).toBe(1189)
  })
})

describe("the New Testament plan", () => {
  const readPlan = () =>
    db
      .select()
      .from(planPassages)
      .innerJoin(plans, eq(plans.id, planPassages.planId))
      .where(eq(plans.name, "New Testament"))
      .orderBy(asc(planPassages.day), asc(planPassages.orderInDay))
      .then((rows) => rows.map((row) => row.plan_passages))

  it("has one whole chapter on each of 260 days", async () => {
    const passages = await readPlan()

    expect(passages.map((p) => p.day)).toEqual(
      Array.from({ length: 260 }, (_, index) => index + 1),
    )
    for (const passage of passages) {
      expect(passage).toMatchObject({
        orderInDay: 1,
        startVerse: null,
        endChapter: passage.startChapter,
        endVerse: null,
      })
    }
  })

  it("reads each book through, in the order of the Bible", async () => {
    const chaptersRead: [book: string, chapters: number][] = []
    for (const { book, startChapter } of await readPlan()) {
      const current = chaptersRead.at(-1)
      if (current?.[0] === book) current[1] += 1
      else chaptersRead.push([book, 1])
      expect(startChapter).toBe(chaptersRead.at(-1)?.[1])
    }

    // biome-ignore format: one line per group of books is easier to check
    expect(chaptersRead).toEqual([
      ["MAT", 28], ["MRK", 16], ["LUK", 24], ["JHN", 21], ["ACT", 28],
      ["ROM", 16], ["1CO", 16], ["2CO", 13], ["GAL", 6], ["EPH", 6],
      ["PHP", 4], ["COL", 4], ["1TH", 5], ["2TH", 3], ["1TI", 6],
      ["2TI", 4], ["TIT", 3], ["PHM", 1], ["HEB", 13], ["JAS", 5],
      ["1PE", 5], ["2PE", 3], ["1JN", 5], ["2JN", 1], ["3JN", 1],
      ["JUD", 1], ["REV", 22],
    ])
  })
})

describe("a passage", () => {
  async function addPassage(change: object) {
    const [plan] = await db
      .insert(plans)
      .values({ name: "Test", description: "A test plan" })
      .returning()
    if (!plan) throw new Error("Plan was not created")
    return db.insert(planPassages).values({
      planId: plan.id,
      day: 1,
      orderInDay: 1,
      book: "ISA",
      startChapter: 52,
      startVerse: 13,
      endChapter: 53,
      endVerse: 12,
      ...change,
    })
  }

  it.each([
    ["cross chapters", {}],
    ["be a single verse", { endChapter: 52, endVerse: 13 }],
    ["be whole chapters", { startVerse: null, endVerse: null }],
    ["start partway and run to the end of a chapter", { endVerse: null }],
  ])("can %s", async (_, change) => {
    await expect(addPassage(change)).resolves.toBeDefined()
  })

  it.each([
    ["end in an earlier chapter", { endChapter: 51 }, "end_check"],
    ["end at an earlier verse", { endChapter: 52, endVerse: 12 }, "end_check"],
    ["end at verse 0", { endVerse: 0 }, "end_check"],
    ["start at verse 0", { startVerse: 0 }, "start_check"],
    ["start at chapter 0", { startChapter: 0 }, "start_check"],
    [
      "name a book that does not exist",
      { book: "XYZ" },
      "book_bible_books_code_fk",
    ],
    ["fall before day 1", { day: 0 }, "day_check"],
  ])("cannot %s", async (_, change, constraint) => {
    await expect(addPassage(change)).rejects.toMatchObject({
      cause: { constraint_name: `plan_passages_${constraint}` },
    })
  })
})
