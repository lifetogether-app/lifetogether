import { cleanup, fireEvent, screen } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { getPlan, startPlan } from "@/lib/api"
import { StartPlanPage } from "@/plans/start-plan-page"
import { renderWithQueries } from "@/test-utils"

vi.mock("@/lib/api")

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(getPlan).mockResolvedValue({
    id: "nt",
    name: "New Testament",
    description: "",
    days: 260,
    sections: [],
  })
})
afterEach(cleanup)

async function openPage() {
  renderWithQueries(
    <MemoryRouter initialEntries={["/plans/nt/start"]}>
      <Routes>
        <Route path="/plans/:id/start" element={<StartPlanPage />} />
        <Route path="/" element={<p>Home</p>} />
      </Routes>
    </MemoryRouter>,
  )
  fireEvent.change(await screen.findByLabelText("Start date"), {
    target: { value: "2027-01-01" },
  })
}

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }))

it("starts the plan on the chosen date and days, then goes home", async () => {
  vi.mocked(startPlan).mockResolvedValue({ id: "run" })
  await openPage()
  expect(screen.getByText("30 December 2027")).toBeDefined()

  click("Saturday")
  click("Monday")
  click("Start plan")

  expect(await screen.findByText("Home")).toBeDefined()
  expect(startPlan).toHaveBeenCalledWith({
    planId: "nt",
    startDate: "2027-01-01",
    weekdays: [2, 3, 4, 5, 6],
  })
})

it("needs at least one reading day", async () => {
  await openPage()
  for (const day of ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]) {
    click(day)
  }

  expect(screen.getByText(/at least one reading day/)).toBeDefined()
  click("Start plan")
  expect(startPlan).not.toHaveBeenCalled()
})

it("says so when the plan could not be started, and can try again", async () => {
  vi.mocked(startPlan).mockRejectedValue(new Error("503"))
  await openPage()
  click("Start plan")

  expect((await screen.findByRole("alert")).textContent).toMatch(
    /Couldn't start/,
  )
  click("Start plan")
  expect(startPlan).toHaveBeenCalledTimes(2)
})
