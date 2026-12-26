import { cleanup, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { getPlanRuns } from "@/lib/api"
import { YourPlansPage } from "@/plans/your-plans-page"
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
const openPage = () =>
  renderWithQueries(
    <MemoryRouter>
      <YourPlansPage />
    </MemoryRouter>,
  )

it("lists every plan, with a way to read the ones for today", async () => {
  vi.mocked(getPlanRuns).mockResolvedValue([
    run,
    {
      ...run,
      id: "later",
      planName: "Psalms",
      next: { date: "2027-01-06", references: ["Psalm 1"] },
    },
  ])
  openPage()

  expect(await screen.findByText("Today, Matthew 3")).toBeDefined()
  expect(
    screen.getByText("Next reading Wednesday 6 January, Psalm 1"),
  ).toBeDefined()
  const read = screen.getAllByRole("link", { name: /^Read/ })
  expect(read.map((link) => link.getAttribute("href"))).toEqual(["/read/run"])
  expect(getPlanRuns).toHaveBeenCalledWith("2027-01-05")
})

it("opens every plan's calendar and edits it, even once it is over", async () => {
  vi.mocked(getPlanRuns).mockResolvedValue([{ ...run, next: null }])
  openPage()

  expect(
    await screen.findByText("You've reached the end of this plan."),
  ).toBeDefined()
  const edit = screen.getByRole("link", { name: /^Edit plan/ })
  expect(edit.getAttribute("href")).toBe("/edit/run")
  const calendar = screen.getByRole("link", { name: /^Calendar/ })
  expect(calendar.getAttribute("href")).toBe("/calendar/run")
})

it("leads to the plans to add", async () => {
  vi.mocked(getPlanRuns).mockResolvedValue([run])
  openPage()

  const add = await screen.findByRole("link", { name: "Add a plan" })
  expect(add.getAttribute("href")).toBe("/plans")
})

it("says so when the plans cannot be loaded", async () => {
  vi.mocked(getPlanRuns).mockRejectedValue(new Error("503"))
  openPage()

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
  openPage()

  const back = await screen.findByRole("link", { name: "Back to Matthew 3" })
  expect(back.getAttribute("href")).toBe("/read/run")
})

it("names the others reading a plan", async () => {
  vi.mocked(getPlanRuns).mockResolvedValue([
    { ...run, others: ["Grace", "Joshua", "Mei"] },
  ])
  openPage()

  expect(await screen.findByText("With Grace, Joshua and Mei")).toBeDefined()
})

it("invites others to a plan until it is over", async () => {
  vi.mocked(getPlanRuns).mockResolvedValue([
    run,
    { ...run, id: "over", next: null },
  ])
  openPage()

  const invite = await screen.findAllByRole("link", { name: /^Invite others/ })
  expect(invite.map((link) => link.getAttribute("href"))).toEqual([
    "/invite/run",
  ])
})
