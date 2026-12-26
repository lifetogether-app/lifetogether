import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { changePlanRunDates, endPlanRun, getPlanRun } from "@/lib/api"
import { EditPlanPage } from "@/plans/edit-plan-page"
import { renderWithQueries } from "@/test-utils"

vi.mock("@/lib/api")

const run = {
  id: "run",
  planName: "New Testament",
  others: [] as string[],
  canChangeDates: true,
  startedBy: null,
  hasStarted: true,
  next: { date: "2027-01-05", references: ["Matthew 3"] },
  readingsToReschedule: 258,
  earliestDate: "2027-01-05",
  weekdays: [1, 2, 3, 4, 5],
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2027, 0, 5, 7) })
  vi.mocked(getPlanRun).mockResolvedValue(run)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const openPage = () =>
  renderWithQueries(
    <MemoryRouter initialEntries={["/edit/run"]}>
      <Routes>
        <Route path="/edit/:id" element={<EditPlanPage />} />
        <Route path="/" element={<p>Home</p>} />
      </Routes>
    </MemoryRouter>,
  )

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }))

it("reschedules the rest of the plan, then goes home", async () => {
  vi.mocked(changePlanRunDates).mockResolvedValue({})
  openPage()

  const date = await screen.findByLabelText("Continue from")
  expect(date).toHaveProperty("value", "2027-01-05")
  expect(date).toHaveProperty("min", "2027-01-05")
  expect(screen.getByText("Matthew 3")).toBeDefined()
  expect(screen.getByText("30 December 2027")).toBeDefined()

  fireEvent.change(date, { target: { value: "2027-01-10" } })
  click("Monday")
  click("Save changes")

  expect(await screen.findByText("Home")).toBeDefined()
  expect(getPlanRun).toHaveBeenCalledWith("run", "2027-01-05")
  expect(changePlanRunDates).toHaveBeenCalledWith("run", {
    today: "2027-01-05",
    startDate: "2027-01-10",
    weekdays: [2, 3, 4, 5],
  })
})

it("cannot reschedule readings onto a day that is already finished", async () => {
  vi.mocked(getPlanRun).mockResolvedValue({
    ...run,
    next: { date: "2027-01-06", references: ["Matthew 4"] },
    earliestDate: "2027-01-06",
  })
  openPage()

  const date = await screen.findByLabelText("Continue from")
  expect(date).toHaveProperty("min", "2027-01-06")
})

it.each([
  ["Grace", /Only Grace can change the dates/],
  [null, /has left/],
])("keeps the dates from someone who joined, started by %s", async (...row) => {
  const [startedBy, text] = row
  vi.mocked(getPlanRun).mockResolvedValue({
    ...run,
    others: ["Grace"],
    canChangeDates: false,
    startedBy,
  })
  openPage()

  expect(await screen.findByText(text)).toBeDefined()
  expect(screen.queryByLabelText("Continue from")).toBeNull()
  expect(screen.getByRole("button", { name: "Leave plan" })).toBeDefined()
})

it("reschedules the start of a plan that has not begun", async () => {
  vi.mocked(getPlanRun).mockResolvedValue({ ...run, hasStarted: false })
  openPage()

  expect(await screen.findByLabelText("Start date")).toBeDefined()
})

it("has no dates to change once the plan is over", async () => {
  vi.mocked(getPlanRun).mockResolvedValue({
    ...run,
    next: null,
    readingsToReschedule: 0,
    weekdays: [],
  })
  openPage()

  expect(await screen.findByText(/reached the end/)).toBeDefined()
  expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull()
})

it("says so when the changes could not be saved", async () => {
  vi.mocked(changePlanRunDates).mockRejectedValue(new Error("503"))
  openPage()
  await screen.findByLabelText("Continue from")
  click("Save changes")

  expect((await screen.findByRole("alert")).textContent).toMatch(
    /Couldn't save/,
  )
})

it("ends the plan once that is confirmed, then goes home", async () => {
  vi.mocked(endPlanRun).mockResolvedValue({})
  openPage()
  await screen.findByLabelText("Continue from")

  click("End plan")
  await screen.findByRole("alertdialog", { name: "End this plan?" })
  expect(endPlanRun).not.toHaveBeenCalled()
  click("End plan")

  expect(await screen.findByText("Home")).toBeDefined()
  expect(endPlanRun).toHaveBeenCalledWith("run")
})

it("lets someone leave a plan that others are reading", async () => {
  vi.mocked(getPlanRun).mockResolvedValue({ ...run, others: ["Grace"] })
  vi.mocked(endPlanRun).mockResolvedValue({})
  openPage()
  await screen.findByLabelText("Continue from")

  click("Leave plan")
  await screen.findByRole("alertdialog", { name: "Leave this plan?" })
  click("Leave plan")

  expect(await screen.findByText("Home")).toBeDefined()
  expect(endPlanRun).toHaveBeenCalledWith("run")
})

it("keeps the plan if someone changes their mind", async () => {
  openPage()
  await screen.findByLabelText("Continue from")

  click("End plan")
  await screen.findByRole("alertdialog")
  click("Keep plan")

  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
  expect(endPlanRun).not.toHaveBeenCalled()
})

it("says so when the plan could not be ended", async () => {
  vi.mocked(endPlanRun).mockRejectedValue(new Error("503"))
  openPage()
  await screen.findByLabelText("Continue from")

  click("End plan")
  await screen.findByRole("alertdialog")
  click("End plan")

  expect((await screen.findByRole("alert")).textContent).toMatch(/Couldn't end/)
})

it("says so when the plan cannot be loaded", async () => {
  vi.mocked(getPlanRun).mockRejectedValue(new Error("503"))
  openPage()

  expect((await screen.findByRole("alert")).textContent).toMatch(
    /Couldn't load/,
  )
})
