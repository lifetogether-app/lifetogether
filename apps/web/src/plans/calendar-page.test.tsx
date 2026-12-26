import { cleanup, fireEvent, screen } from "@testing-library/react"
import { createMemoryRouter, RouterProvider } from "react-router"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { getPlanRunDays, type PlanRunDay, undoFinishReading } from "@/lib/api"
import { CalendarPage } from "@/plans/calendar-page"
import { renderWithQueries } from "@/test-utils"

vi.mock("@/lib/api")

const day = (date: string, reference: string, change = {}): PlanRunDay => ({
  date,
  references: [reference],
  finished: false,
  reflection: null,
  ...change,
})
const days = [
  day("2027-01-01", "Matthew 1", {
    finished: true,
    reflection: { id: "note", body: "Lord, teach me.", visibility: "private" },
  }),
  day("2027-01-04", "Matthew 2"),
  day("2027-01-05", "Matthew 3"),
  day("2027-01-06", "Matthew 4"),
  day("2027-02-01", "Matthew 5"),
]

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2027, 0, 5, 7) })
  vi.mocked(getPlanRunDays).mockResolvedValue({
    planName: "New Testament",
    days,
  })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

function openPage(path = "/calendar/run") {
  const router = createMemoryRouter(
    [{ path: "/calendar/:id/:date?", element: <CalendarPage /> }],
    { initialEntries: [path] },
  )
  renderWithQueries(<RouterProvider router={router} />)
  return router
}

const choose = async (name: string | RegExp) =>
  fireEvent.click(await screen.findByRole("button", { name }))
const linkTo = (name: string) =>
  screen.getByRole("link", { name }).getAttribute("href")

it("opens on today's reading", async () => {
  openPage()

  expect(
    await screen.findByRole("heading", { name: "Matthew 3" }),
  ).toBeDefined()
  expect(screen.getByText("Today")).toBeDefined()
  expect(screen.getByText("New Testament")).toBeDefined()
  expect(screen.getByText("January 2027")).toBeDefined()
  expect(linkTo("Read")).toBe("/read/run/2027-01-05")
  expect(getPlanRunDays).toHaveBeenCalledWith("run")
})

it.each([
  ["the next reading", new Date(2027, 0, 3, 7), "Matthew 2"],
  ["the last one once the plan is over", new Date(2027, 5, 1, 7), "Matthew 5"],
])("opens on %s when today has none", async (_, now, reference) => {
  vi.setSystemTime(now)
  openPage()

  expect(await screen.findByRole("heading", { name: reference })).toBeDefined()
})

it("shows a finished day and its note", async () => {
  openPage()
  await choose("Friday 1 January, Matthew 1, read, has a note")

  expect(screen.getByRole("heading", { name: "Matthew 1" })).toBeDefined()
  expect(screen.getByText("Lord, teach me.")).toBeDefined()
  expect(
    screen.getByRole("img", { name: "Only you can read this" }),
  ).toBeDefined()
  expect(linkTo("Open reading")).toBe("/read/run/2027-01-01")
})

it.each([
  ["an earlier", "Monday 4 January, Matthew 2", "2027-01-04"],
  ["a later", "Wednesday 6 January, Matthew 4", "2027-01-06"],
])(
  "offers to read %s day, without calling it missed",
  async (_, name, date) => {
    openPage()
    await choose(name)

    expect(linkTo("Read")).toBe(`/read/run/${date}`)
    expect(screen.queryByText(/missed|behind/i)).toBeNull()
  },
)

it("says so on a day without a reading", async () => {
  openPage()
  await choose("Saturday 2 January, no reading")

  expect(screen.getByText("There's no reading this day.")).toBeDefined()
  expect(screen.queryByRole("link", { name: "Read" })).toBeNull()
})

it("keeps the chosen day in the address, and opens on it", async () => {
  const router = openPage()
  await choose(/^Friday 1 January/)
  expect(router.state.location.pathname).toBe("/calendar/run/2027-01-01")
  cleanup()

  openPage("/calendar/run/2027-02-01")
  expect(
    await screen.findByRole("heading", { name: "Matthew 5" }),
  ).toBeDefined()
  expect(screen.getByText("February 2027")).toBeDefined()
})

it("turns to the other months of the plan, and no further", async () => {
  openPage()
  const previous = await screen.findByRole("button", { name: "Previous month" })
  expect(previous.getAttribute("aria-disabled")).toBe("true")

  await choose("Next month")
  expect(screen.getByText("February 2027")).toBeDefined()
})

it("marks a day as not read, and keeps its note", async () => {
  vi.mocked(undoFinishReading).mockResolvedValue({})
  openPage("/calendar/run/2027-01-01")
  await choose("Mark as not read")

  expect(await screen.findByRole("link", { name: "Read" })).toBeDefined()
  expect(undoFinishReading).toHaveBeenCalledWith("run", "2027-01-01")
  expect(
    screen.getByRole("button", {
      name: "Friday 1 January, Matthew 1, has a note",
    }),
  ).toBeDefined()
  expect(screen.getByText("Lord, teach me.")).toBeDefined()
})

it("says so when a day could not be marked as not read", async () => {
  vi.mocked(undoFinishReading).mockRejectedValue(new Error("503"))
  openPage("/calendar/run/2027-01-01")
  await choose("Mark as not read")

  expect((await screen.findByRole("alert")).textContent).toMatch(/Couldn't/)
  expect(screen.getByRole("link", { name: "Open reading" })).toBeDefined()
})

it("says so when the calendar cannot be loaded", async () => {
  vi.mocked(getPlanRunDays).mockRejectedValue(new Error("503"))
  openPage()

  expect((await screen.findByRole("alert")).textContent).toMatch(
    /Couldn't load/,
  )
})
