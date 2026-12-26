import { act, cleanup, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { HomePage } from "@/home-page"
import { getPlanRuns, getPlans } from "@/lib/api"
import { renderWithQueries } from "@/test-utils"

vi.mock("@/lib/api")

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2027, 0, 5, 7) })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const run = {
  id: "run",
  planName: "New Testament",
  others: [] as string[],
  hasStarted: true,
  next: { date: "2027-01-05", references: ["Matthew 3"] },
  finishedToday: null,
}
const renderHome = () =>
  renderWithQueries(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  )

it.each([
  ["Today", run],
  [
    "Starts Friday 8 January",
    { ...run, hasStarted: false, next: { ...run.next, date: "2027-01-08" } },
  ],
  [
    "Next reading Wednesday 6 January",
    { ...run, next: { ...run.next, date: "2027-01-06" } },
  ],
  ["You've reached the end of this plan.", { ...run, next: null }],
])("says when the next reading is: %s", async (text, planRun) => {
  vi.mocked(getPlanRuns).mockResolvedValue([planRun])
  renderHome()

  expect(await screen.findByText(text)).toBeDefined()
  expect(getPlanRuns).toHaveBeenCalledWith("2027-01-05")
})

it("moves on to the new day when the app is reopened", async () => {
  vi.mocked(getPlanRuns).mockResolvedValueOnce([run])
  renderHome()
  await screen.findByText("Matthew 3")

  vi.mocked(getPlanRuns).mockResolvedValueOnce([
    { ...run, next: { date: "2027-01-06", references: ["Matthew 4"] } },
  ])
  vi.setSystemTime(new Date(2027, 0, 6, 7))
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"))
  })

  expect(await screen.findByText("Matthew 4")).toBeDefined()
  expect(getPlanRuns).toHaveBeenLastCalledWith("2027-01-06")
})

it("opens the reading only on the day itself", async () => {
  vi.mocked(getPlanRuns).mockResolvedValue([run])
  renderHome()
  const read = await screen.findByRole("link", { name: "Read" })
  expect(read.getAttribute("href")).toBe("/read/run")
  cleanup()

  vi.mocked(getPlanRuns).mockResolvedValue([
    { ...run, next: { ...run.next, date: "2027-01-06" } },
  ])
  renderHome()
  await screen.findByText("Matthew 3")
  expect(screen.queryByRole("link", { name: "Read" })).toBeNull()
})

it("shows only the soonest reading, and the newest of several plans", async () => {
  const on = (date: string, reference: string) => ({
    ...run,
    id: reference,
    next: { date, references: [reference] },
  })
  vi.mocked(getPlanRuns).mockResolvedValue([
    { ...run, id: "over", next: null },
    on("2027-01-06", "Psalm 1"),
    on("2027-01-05", "Proverbs 1"),
    on("2027-01-05", "Matthew 3"),
  ])
  renderHome()

  const headings = await screen.findAllByRole("heading")
  expect(headings.map((heading) => heading.textContent)).toEqual(["Proverbs 1"])
  const all = screen.getByRole("link", { name: "Your plans" })
  expect(all.getAttribute("href")).toBe("/your-plans")
  const calendar = screen.getByRole("link", { name: "Calendar" })
  expect(calendar.getAttribute("href")).toBe("/calendar/Proverbs 1")
})

it("offers the plans to someone without one", async () => {
  vi.mocked(getPlanRuns).mockResolvedValue([])
  vi.mocked(getPlans).mockResolvedValue([])
  renderHome()

  expect(
    await screen.findByRole("heading", { name: "Choose a plan" }),
  ).toBeDefined()
})

it("says so when the plans cannot be loaded", async () => {
  vi.mocked(getPlanRuns).mockRejectedValue(new Error("503"))
  renderHome()

  expect((await screen.findByRole("alert")).textContent).toMatch(
    /Couldn't load/,
  )
})

it("leads back to today's reading once it is finished", async () => {
  vi.mocked(getPlanRuns).mockResolvedValue([
    {
      ...run,
      next: { date: "2027-01-06", references: ["Matthew 4"] },
      finishedToday: ["Matthew 3"],
    },
  ])
  renderHome()

  const back = await screen.findByRole("link", { name: "Back to Matthew 3" })
  expect(back.getAttribute("href")).toBe("/read/run")
})
