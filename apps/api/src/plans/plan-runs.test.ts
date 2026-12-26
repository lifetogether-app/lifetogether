import {
  completedDays,
  type Db,
  planPassages,
  planRunDays,
  planRunParticipants,
  planRuns,
  plans,
  users,
} from "@lifetogether/db"
import { startTestDatabase } from "@lifetogether/db/testing"
import { asc, eq } from "drizzle-orm"
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vitest"
import { cookiesFrom, createTestApp, type TestApp } from "../test/app.ts"

const esv = {
  getPassageText: vi.fn(
    async (reference: string): Promise<string | null> => `Text of ${reference}`,
  ),
}

let db: Db
let get: TestApp["get"]
let post: TestApp["post"]
let signIn: TestApp["signIn"]
let stop: (() => Promise<void>) | undefined
let joshua: string

beforeAll(async () => {
  const database = await startTestDatabase()
  db = database.db
  stop = database.stop
  ;({ get, post, signIn } = createTestApp(db, esv))
}, 120_000)

afterAll(() => stop?.())

beforeEach(async () => {
  joshua = await signInAs("Joshua")
})

afterEach(async () => {
  vi.unstubAllGlobals()
  esv.getPassageText.mockClear()
  await db.delete(planRuns)
  await db.delete(users)
})

const signInAs = async (name: string) =>
  cookiesFrom(
    await signIn({
      sub: name,
      name,
      email: `${name.toLowerCase()}@example.com`,
    }),
  )

const plansOn = async (today: string, cookie = joshua) =>
  (await get(`/api/plan-runs?today=${today}`, cookie)).json()

async function startPlan(change: object = {}, cookie = joshua) {
  const [newTestament] = await db.select().from(plans)
  const run = {
    planId: newTestament?.id,
    startDate: "2027-01-01",
    weekdays: [1, 2, 3, 4, 5],
    ...change,
  }
  return post("/api/plan-runs", run, cookie)
}

it("gives every day of the plan a date", async () => {
  const res = await startPlan()

  expect(res.status).toBe(201)
  const { id } = (await res.json()) as { id: string }
  const days = await db.select().from(planRunDays).orderBy(asc(planRunDays.day))
  expect(days).toHaveLength(260)
  expect(days[0]).toEqual({ planRunId: id, day: 1, date: "2027-01-01" })
  expect(days[1]).toEqual({ planRunId: id, day: 2, date: "2027-01-04" })
  expect(days[259]).toEqual({ planRunId: id, day: 260, date: "2027-12-30" })
})

it("belongs to the person who started it", async () => {
  const res = await startPlan()

  const { id } = (await res.json()) as { id: string }
  const [person] = await db.select().from(users)
  expect(await db.select().from(planRunParticipants)).toEqual([
    {
      planRunId: id,
      userId: person?.id,
      joinedAt: expect.any(Date),
      endedAt: null,
    },
  ])
})

it.each([
  ["before it starts", "2026-12-25", false, "2027-01-01", "Matthew 1"],
  ["on its first day", "2027-01-01", true, "2027-01-01", "Matthew 1"],
  ["on a weekend", "2027-01-02", true, "2027-01-04", "Matthew 2"],
  ["on its last day", "2027-12-30", true, "2027-12-30", "Revelation 22"],
])("shows the reading for today or the next one, %s", async (...row) => {
  const [, today, hasStarted, date, reference] = row
  await startPlan()

  expect(await plansOn(today)).toEqual([
    {
      id: expect.any(String),
      planName: "New Testament",
      others: [],
      hasStarted,
      next: { date, references: [reference] },
      finishedToday: null,
    },
  ])
})

it("has no reading left once it is over", async () => {
  await startPlan()

  expect(await plansOn("2027-12-31")).toMatchObject([
    { hasStarted: true, next: null },
  ])
})

it("lists only the person's own plans", async () => {
  await startPlan()

  expect(await plansOn("2027-01-01", await signInAs("Grace"))).toEqual([])
})

it("needs a real date to list the plans", async () => {
  expect((await get("/api/plan-runs", joshua)).status).toBe(400)
  expect((await get("/api/plan-runs?today=soon", joshua)).status).toBe(400)
})

async function addToRun(planRunId: string, name: string) {
  const cookie = await signInAs(name)
  const [person] = await db.select().from(users).where(eq(users.name, name))
  await db
    .insert(planRunParticipants)
    .values({ planRunId, userId: person?.id ?? "" })
  return cookie
}

it("names the others reading it, but not those who have left", async () => {
  const id = await startAndGetId()
  const grace = await addToRun(id, "Grace")
  const mei = await addToRun(id, "Mei")

  expect(await plansOn("2027-01-05")).toMatchObject([
    { others: ["Grace", "Mei"] },
  ])
  await post(`/api/plan-runs/${id}/end`, {}, mei)
  expect(await plansOn("2027-01-05")).toMatchObject([{ others: ["Grace"] }])
  const res = await get(`/api/plan-runs/${id}?today=2027-01-05`, grace)
  expect(await res.json()).toMatchObject({ others: ["Joshua"] })
})

describe("the reading", () => {
  const readingOn = async (today: string, cookie = joshua) => {
    const [run] = await db.select().from(planRuns)
    const res = await get(
      `/api/plan-runs/${run?.id}/reading?date=${today}`,
      cookie,
    )
    expect(res.status).toBe(200)
    return res.json()
  }

  it("is today's passage, with its text", async () => {
    await startPlan()

    expect(await readingOn("2027-01-05")).toEqual({
      passages: [
        {
          reference: "Matthew 3",
          url: "https://www.esv.org/Matthew+3/",
          text: "Text of Matthew 3",
        },
      ],
      finished: false,
      hasOthers: false,
      reflection: null,
    })
  })

  it("still names the passage when its text cannot be had", async () => {
    await startPlan()
    esv.getPassageText.mockResolvedValueOnce(null)

    expect(await readingOn("2027-01-05")).toMatchObject({
      passages: [{ reference: "Matthew 3", text: null }],
    })
  })

  it("has every passage of the day, in order", async () => {
    const [plan] = await db
      .insert(plans)
      .values({ name: "Mixed", description: "Two passages in a day" })
      .returning()
    const planId = plan?.id ?? ""
    onTestFinished(async () => {
      await db.delete(planRuns)
      await db.delete(plans).where(eq(plans.id, planId))
    })
    const passage = { planId, day: 1, startChapter: 1, endChapter: 1 }
    await db.insert(planPassages).values([
      { ...passage, orderInDay: 2, book: "JUD" },
      { ...passage, orderInDay: 1, book: "GEN", endChapter: 2 },
    ])
    await startPlan({ planId })

    expect(await readingOn("2027-01-01")).toMatchObject({
      passages: [{ reference: "Genesis 1–2" }, { reference: "Jude" }],
    })
  })

  it("is nothing on a day without one", async () => {
    await startPlan()

    expect(await readingOn("2027-01-02")).toBeNull()
  })

  it("is nothing for someone who is not following the plan", async () => {
    await startPlan()

    expect(await readingOn("2027-01-05", await signInAs("Grace"))).toBeNull()
    expect(esv.getPassageText).not.toHaveBeenCalled()
  })

  it("needs a real ID and date", async () => {
    const id = "00000000-0000-4000-8000-000000000000"
    const statusOf = async (path: string) =>
      (await get(`/api/plan-runs/${path}`, joshua)).status

    expect(await statusOf("nonsense/reading?date=2027-01-05")).toBe(400)
    expect(await statusOf(`${id}/reading`)).toBe(400)
  })
})

async function startAndGetId() {
  const { id } = (await (await startPlan()).json()) as { id: string }
  return id
}

const finish = async (id: string, date: string, cookie = joshua) =>
  (await post(`/api/plan-runs/${id}/finish`, { date }, cookie)).status

describe("finishing a reading", () => {
  const isFinished = async (id: string, date: string, cookie = joshua) => {
    const res = await get(`/api/plan-runs/${id}/reading?date=${date}`, cookie)
    return ((await res.json()) as { finished: boolean }).finished
  }

  it("records the day and moves on to the next reading", async () => {
    const id = await startAndGetId()

    expect(await finish(id, "2027-01-01")).toBe(200)

    expect(await isFinished(id, "2027-01-01")).toBe(true)
    expect(await isFinished(id, "2027-01-04")).toBe(false)
    expect(await plansOn("2027-01-01")).toMatchObject([
      {
        hasStarted: true,
        next: { date: "2027-01-04", references: ["Matthew 2"] },
        finishedToday: ["Matthew 1"],
      },
    ])
  })

  it("changes nothing the second time", async () => {
    const id = await startAndGetId()
    await finish(id, "2027-01-05")
    const before = await db.select().from(completedDays)

    expect(await finish(id, "2027-01-05")).toBe(200)

    expect(before).toHaveLength(1)
    expect(await db.select().from(completedDays)).toEqual(before)
  })

  it("ends the plan's readings on the last day", async () => {
    const id = await startAndGetId()

    await finish(id, "2027-12-30")

    expect(await plansOn("2027-12-30")).toMatchObject([
      { next: null, finishedToday: ["Revelation 22"] },
    ])
    expect(await plansOn("2027-12-31")).toMatchObject([{ finishedToday: null }])
  })

  it("counts only for the person who finished, in that run", async () => {
    const id = await startAndGetId()
    const otherRun = await startAndGetId()
    const grace = await signInAs("Grace")
    const [other] = await db.select().from(users).where(eq(users.name, "Grace"))
    await db
      .insert(planRunParticipants)
      .values({ planRunId: id, userId: other?.id ?? "" })

    await finish(id, "2027-01-05")

    expect(await isFinished(id, "2027-01-05", grace)).toBe(false)
    expect(await isFinished(otherRun, "2027-01-05")).toBe(false)
    expect(await plansOn("2027-01-05", grace)).toMatchObject([
      { next: { date: "2027-01-05" } },
    ])
  })

  it("needs a day with a reading, in a plan the person is following", async () => {
    const id = await startAndGetId()

    expect(await finish(id, "2027-01-02")).toBe(404)
    expect(await finish(id, "2027-01-05", await signInAs("Grace"))).toBe(404)
    expect(await finish("nonsense", "2027-01-05")).toBe(404)
    expect(await finish(id, "soon")).toBe(400)
    await post(`/api/plan-runs/${id}/end`, {}, joshua)
    expect(await finish(id, "2027-01-05")).toBe(404)
    expect(await db.$count(completedDays)).toBe(0)
  })
})

describe("undoing a finished reading", () => {
  const undo = async (id: string, date: string, cookie = joshua) =>
    (await post(`/api/plan-runs/${id}/undo-finish`, { date }, cookie)).status

  it("brings the reading back, and keeps the note about it", async () => {
    const id = await startAndGetId()
    await finish(id, "2027-01-04")
    await finish(id, "2027-01-05")
    await post(
      `/api/plan-runs/${id}/reflections`,
      { date: "2027-01-05", body: "Amen", visibility: "private" },
      joshua,
    )

    expect(await undo(id, "2027-01-05")).toBe(200)

    expect(await plansOn("2027-01-05")).toMatchObject([
      { next: { date: "2027-01-05" }, finishedToday: null },
    ])
    expect(await db.select().from(completedDays)).toMatchObject([{ day: 2 }])
    const res = await get(
      `/api/plan-runs/${id}/reading?date=2027-01-05`,
      joshua,
    )
    expect(await res.json()).toMatchObject({
      finished: false,
      reflection: { body: "Amen" },
    })
  })

  it("leaves everyone else's finished readings alone", async () => {
    const id = await startAndGetId()
    const grace = await signInAs("Grace")
    const [other] = await db.select().from(users).where(eq(users.name, "Grace"))
    await db
      .insert(planRunParticipants)
      .values({ planRunId: id, userId: other?.id ?? "" })
    await finish(id, "2027-01-05")

    expect(await undo(id, "2027-01-05", grace)).toBe(200)

    expect(await db.$count(completedDays)).toBe(1)
  })

  it("needs a day with a reading, in a plan the person is following", async () => {
    const id = await startAndGetId()
    await finish(id, "2027-01-05")

    expect(await undo(id, "2027-01-02")).toBe(404)
    expect(await undo(id, "2027-01-05", await signInAs("Grace"))).toBe(404)
    expect(await undo("nonsense", "2027-01-05")).toBe(404)
    expect(await undo(id, "soon")).toBe(400)
    expect(await db.$count(completedDays)).toBe(1)
  })
})

describe("changing the dates", () => {
  const change = async (id: string, body: object = {}, cookie = joshua) =>
    (
      await post(
        `/api/plan-runs/${id}/dates`,
        {
          today: "2027-01-06",
          startDate: "2027-01-10",
          weekdays: [0, 6],
          ...body,
        },
        cookie,
      )
    ).status
  const daysOf = async () =>
    db
      .select({ day: planRunDays.day, date: planRunDays.date })
      .from(planRunDays)
      .orderBy(asc(planRunDays.day))

  it("reschedules the readings from today on and keeps the earlier ones", async () => {
    const id = await startAndGetId()

    expect(await change(id)).toBe(200)

    const days = await daysOf()
    expect(days).toHaveLength(260)
    expect(days.slice(0, 6)).toEqual([
      { day: 1, date: "2027-01-01" },
      { day: 2, date: "2027-01-04" },
      { day: 3, date: "2027-01-05" },
      { day: 4, date: "2027-01-10" },
      { day: 5, date: "2027-01-16" },
      { day: 6, date: "2027-01-17" },
    ])
  })

  it("keeps today's reading where it is once it is finished", async () => {
    const id = await startAndGetId()
    await finish(id, "2027-01-06")

    const res = await get(`/api/plan-runs/${id}?today=2027-01-06`, joshua)
    expect(await res.json()).toMatchObject({
      next: { date: "2027-01-07", references: ["Matthew 5"] },
      readingsToReschedule: 256,
      earliestDate: "2027-01-07",
    })
    const everyDay = { weekdays: [0, 1, 2, 3, 4, 5, 6] }
    const before = await daysOf()
    expect(await change(id, { startDate: "2027-01-06", ...everyDay })).toBe(404)
    expect(await daysOf()).toEqual(before)

    expect(await change(id, { startDate: "2027-01-07", ...everyDay })).toBe(200)
    expect((await daysOf()).slice(3, 6)).toEqual([
      { day: 4, date: "2027-01-06" },
      { day: 5, date: "2027-01-07" },
      { day: 6, date: "2027-01-08" },
    ])
  })

  it("reschedules readings finished ahead of time with the rest, in order", async () => {
    const id = await startAndGetId()
    await finish(id, "2027-01-08")
    await finish(id, "2027-02-01")

    const res = await get(`/api/plan-runs/${id}?today=2027-01-06`, joshua)
    expect(await res.json()).toMatchObject({
      next: { date: "2027-01-06", references: ["Matthew 4"] },
      earliestDate: "2027-01-06",
    })
    const finished = await db.select().from(completedDays)
    expect(await change(id)).toBe(200)

    expect((await daysOf()).slice(2, 7)).toEqual([
      { day: 3, date: "2027-01-05" },
      { day: 4, date: "2027-01-10" },
      { day: 5, date: "2027-01-16" },
      { day: 6, date: "2027-01-17" },
      { day: 7, date: "2027-01-23" },
    ])
    expect(await db.select().from(completedDays)).toEqual(finished)
    expect(await plansOn("2027-01-16")).toMatchObject([
      { next: { references: ["Matthew 5"] } },
    ])
    await finish(id, "2027-01-16")
    expect(await plansOn("2027-01-16")).toMatchObject([
      { next: { date: "2027-01-23", references: ["Matthew 7"] } },
    ])
  })

  it("keeps what someone else finished ahead of time", async () => {
    const id = await startAndGetId()
    const grace = await addToRun(id, "Grace")
    await finish(id, "2027-01-06", grace)

    expect(await change(id)).toBe(200)

    expect(await plansOn("2027-01-06", grace)).toMatchObject([
      { next: { date: "2027-01-16", references: ["Matthew 5"] } },
    ])
  })

  it("is only for the person who started the plan", async () => {
    const id = await startAndGetId()
    const grace = await addToRun(id, "Grace")
    const before = await daysOf()

    expect(await change(id, {}, grace)).toBe(404)
    expect(await daysOf()).toEqual(before)
    const show = async (cookie: string) =>
      (await get(`/api/plan-runs/${id}?today=2027-01-06`, cookie)).json()
    expect(await show(grace)).toMatchObject({
      canChangeDates: false,
      startedBy: "Joshua",
    })

    expect(await change(id)).toBe(200)
    expect(await plansOn("2027-01-06", grace)).toMatchObject([
      { next: { date: "2027-01-10" } },
    ])
    await post(`/api/plan-runs/${id}/end`, {}, joshua)
    expect(await show(grace)).toMatchObject({ startedBy: null })
  })

  it("reschedules the whole plan before it has started", async () => {
    const id = await startAndGetId()

    await change(id, { today: "2026-12-25", startDate: "2026-12-26" })

    expect((await daysOf())[0]).toEqual({ day: 1, date: "2026-12-26" })
  })

  it.each([
    ["no weekdays", { weekdays: [] }],
    ["a start date before today", { startDate: "2027-01-05" }],
  ])("refuses %s", async (_, body) => {
    const id = await startAndGetId()
    const before = await daysOf()

    expect(await change(id, body)).toBe(400)
    expect(await daysOf()).toEqual(before)
  })

  it("only works on a plan the person is following, with readings left", async () => {
    const id = await startAndGetId()
    const before = await daysOf()

    expect(await change(id, {}, await signInAs("Grace"))).toBe(404)
    expect(await change("nonsense")).toBe(404)
    const over = { today: "2027-12-31", startDate: "2027-12-31" }
    expect(await change(id, over)).toBe(404)
    await post(`/api/plan-runs/${id}/end`, {}, joshua)
    expect(await change(id)).toBe(404)
    expect(await daysOf()).toEqual(before)
  })
})

describe("one plan", () => {
  const show = (id: string, today: string, cookie = joshua) =>
    get(`/api/plan-runs/${id}?today=${today}`, cookie)

  it("comes with what is left of it", async () => {
    const id = await startAndGetId()

    expect(await (await show(id, "2027-01-05")).json()).toEqual({
      id,
      planName: "New Testament",
      others: [],
      canChangeDates: true,
      startedBy: null,
      hasStarted: true,
      next: { date: "2027-01-05", references: ["Matthew 3"] },
      readingsToReschedule: 258,
      earliestDate: "2027-01-05",
      weekdays: [1, 2, 3, 4, 5],
    })
  })

  it("has nothing left once it is over", async () => {
    const id = await startAndGetId()

    expect(await (await show(id, "2027-12-31")).json()).toMatchObject({
      next: null,
      readingsToReschedule: 0,
      weekdays: [],
    })
  })

  it("is only for someone following it", async () => {
    const id = await startAndGetId()
    const grace = await signInAs("Grace")

    expect((await show(id, "2027-01-05", grace)).status).toBe(404)
    expect((await show("nonsense", "2027-01-05")).status).toBe(404)
    expect((await show(id, "soon")).status).toBe(400)
  })
})

describe("the calendar", () => {
  const show = (id: string, cookie = joshua) =>
    get(`/api/plan-runs/${id}/days`, cookie)

  it("has every day, with what the person finished and wrote", async () => {
    const id = await startAndGetId()
    await finish(id, "2027-01-04")
    const note = { body: "Lord, teach me.", visibility: "private" }
    await post(
      `/api/plan-runs/${id}/reflections`,
      { ...note, date: "2027-01-04" },
      joshua,
    )

    const { planName, days } = (await (await show(id)).json()) as {
      planName: string
      days: object[]
    }
    expect(planName).toBe("New Testament")
    expect(days).toHaveLength(260)
    expect(days.slice(0, 2)).toEqual([
      {
        date: "2027-01-01",
        references: ["Matthew 1"],
        finished: false,
        reflection: null,
      },
      {
        date: "2027-01-04",
        references: ["Matthew 2"],
        finished: true,
        reflection: { id: expect.any(String), ...note },
      },
    ])
  })

  it("never says what others have finished or written", async () => {
    const id = await startAndGetId()
    const grace = await addToRun(id, "Grace")
    await finish(id, "2027-01-01", grace)
    await post(
      `/api/plan-runs/${id}/reflections`,
      { body: "Shared", visibility: "shared", date: "2027-01-01" },
      grace,
    )

    expect(await (await show(id)).json()).toMatchObject({
      days: expect.arrayContaining([
        {
          date: "2027-01-01",
          references: ["Matthew 1"],
          finished: false,
          reflection: null,
        },
      ]),
    })
  })

  it("is only for someone following the plan", async () => {
    const id = await startAndGetId()

    expect((await show(id, await signInAs("Grace"))).status).toBe(404)
    expect((await show("nonsense")).status).toBe(404)
    await post(`/api/plan-runs/${id}/end`, {}, joshua)
    expect((await show(id)).status).toBe(404)
  })
})

describe("ending a plan", () => {
  const end = async (id: string, cookie = joshua) =>
    (await post(`/api/plan-runs/${id}/end`, {}, cookie)).status

  it("takes it off the list and closes its reading, but keeps the record", async () => {
    const id = await startAndGetId()

    expect(await end(id)).toBe(200)

    expect(await plansOn("2027-01-05")).toEqual([])
    const reading = await get(
      `/api/plan-runs/${id}/reading?date=2027-01-05`,
      joshua,
    )
    expect(await reading.json()).toBeNull()
    expect(await db.$count(planRunDays)).toBe(260)
    expect(await db.select().from(planRunParticipants)).toMatchObject([
      { planRunId: id, endedAt: expect.any(Date) },
    ])
  })

  it("leaves it going for the others in the run", async () => {
    const id = await startAndGetId()
    const grace = await signInAs("Grace")
    const [other] = await db.select().from(users).where(eq(users.name, "Grace"))
    await db
      .insert(planRunParticipants)
      .values({ planRunId: id, userId: other?.id ?? "" })

    await end(id)

    expect(await plansOn("2027-01-05", grace)).toMatchObject([{ id }])
  })

  it("only works on a plan the person is following", async () => {
    const id = await startAndGetId()

    expect(await end(id, await signInAs("Grace"))).toBe(404)
    expect(await end("nonsense")).toBe(404)
    expect(await plansOn("2027-01-05")).toHaveLength(1)

    await end(id)
    expect(await end(id)).toBe(404)
  })
})

it.each([
  ["no weekdays", { weekdays: [] }, 400],
  ["a weekday that does not exist", { weekdays: [7] }, 400],
  ["a date that does not exist", { startDate: "2027-02-30" }, 400],
  ["a date far in the future", { startDate: "9999-01-01" }, 400],
  [
    "a plan that does not exist",
    { planId: "00000000-0000-4000-8000-000000000000" },
    404,
  ],
])("cannot start with %s", async (_, change, status) => {
  expect((await startPlan(change)).status).toBe(status)
  expect(await db.$count(planRuns)).toBe(0)
})

it("cannot start for someone signed out", async () => {
  expect((await startPlan({}, "")).status).toBe(401)
  expect(await db.$count(planRuns)).toBe(0)
})
