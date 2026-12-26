import { cleanup, fireEvent, screen } from "@testing-library/react"
import { createMemoryRouter, RouterProvider } from "react-router"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { App } from "@/app"
import {
  acceptInvite,
  changePlanRunDates,
  endPlanRun,
  finishReading,
  getInvite,
  getPlan,
  getPlanRun,
  getPlanRuns,
  getReading,
  startPlan,
} from "@/lib/api"
import { renderWithQueries } from "@/test-utils"

vi.mock("@/lib/api")
vi.mock("@/lib/auth", () => ({
  authClient: { useSession: () => ({ data: { user: { name: "Joshua" } } }) },
}))

const run = {
  id: "run",
  planName: "New Testament",
  others: [],
  hasStarted: true,
  next: { date: "2027-01-05", references: ["Matthew 3"] },
  finishedToday: null,
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2027, 0, 5, 7) })
  vi.mocked(getPlanRuns).mockResolvedValue([run])
  vi.mocked(getPlan).mockResolvedValue({
    id: "nt",
    name: "New Testament",
    description: "",
    days: 260,
    sections: [],
  })
  vi.mocked(getPlanRun).mockResolvedValue({
    ...run,
    canChangeDates: true,
    startedBy: null,
    readingsToReschedule: 258,
    earliestDate: "2027-01-05",
    weekdays: [1],
  })
  vi.mocked(getReading).mockResolvedValue({
    passages: [{ reference: "Matthew 3", url: "", text: null }],
    finished: false,
    hasOthers: false,
    reflection: null,
  })
  vi.mocked(getInvite).mockResolvedValue({ invitedBy: "Mei", planName: "" })
  vi.mocked(startPlan).mockResolvedValue({ id: "new" })
  for (const change of [
    acceptInvite,
    changePlanRunDates,
    endPlanRun,
    finishReading,
  ]) {
    vi.mocked(change).mockResolvedValue({})
  }
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const click = async (role: string, name: string) =>
  fireEvent.click(await screen.findByRole(role, { name }))

it.each([
  ["starting", "/plans/nt/start", () => click("button", "Start plan")],
  ["rescheduling", "/edit/run", () => click("button", "Save changes")],
  [
    "ending",
    "/edit/run",
    async () => {
      await click("button", "End plan")
      await screen.findByRole("alertdialog")
      await click("button", "End plan")
    },
  ],
  ["joining", "/join/code", () => click("button", "Join")],
  [
    "finishing",
    "/read/run",
    async () => {
      await click("button", "Finish reading")
      await screen.findByText("Marked as finished")
      await click("link", "Back to Home")
    },
  ],
])("never shows Home as it was before %s", async (_, path, change) => {
  const router = createMemoryRouter([{ path: "*", element: <App /> }])
  renderWithQueries(<RouterProvider router={router} />)
  await screen.findByRole("heading", { name: "Matthew 3" })
  await router.navigate(path)

  let answer = (_: (typeof run)[]) => {}
  vi.mocked(getPlanRuns).mockReturnValue(
    new Promise((resolve) => {
      answer = resolve
    }),
  )
  await change()

  await vi.waitFor(() => expect(getPlanRuns).toHaveBeenCalledTimes(2))
  expect(router.state.location.pathname).toBe("/")
  expect(screen.queryByText("Matthew 3")).toBeNull()
  answer([{ ...run, next: { date: "2027-01-06", references: ["Matthew 4"] } }])
  expect(await screen.findByText("Matthew 4")).toBeDefined()
})

it("shows Home at once when nothing has changed", async () => {
  const router = createMemoryRouter([{ path: "*", element: <App /> }])
  renderWithQueries(<RouterProvider router={router} />)
  await click("link", "Your plans")
  await screen.findByRole("heading", { name: "Your plans" })

  vi.mocked(getPlanRuns).mockReturnValue(new Promise(() => {}))
  await click("link", "Home")

  expect(
    await screen.findByRole("heading", { name: "Matthew 3" }),
  ).toBeDefined()
})
