import { cleanup, fireEvent, screen } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { createInvite, getPlanRun } from "@/lib/api"
import { InvitePage } from "@/plans/invite-page"
import { renderWithQueries } from "@/test-utils"

vi.mock("@/lib/api")

const writeText = vi.fn()

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubGlobal(
    "navigator",
    Object.assign(Object.create(navigator), { clipboard: { writeText } }),
  )
  vi.mocked(getPlanRun).mockResolvedValue({
    id: "run",
    planName: "New Testament",
    others: [],
    canChangeDates: true,
    startedBy: null,
    hasStarted: true,
    next: { date: "2027-01-05", references: ["Matthew 3"] },
    readingsToReschedule: 258,
    earliestDate: "2027-01-05",
    weekdays: [1],
  })
  vi.mocked(createInvite).mockResolvedValue({ code: "code" })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const openPage = () =>
  renderWithQueries(
    <MemoryRouter initialEntries={["/invite/run"]}>
      <Routes>
        <Route path="/invite/:id" element={<InvitePage />} />
      </Routes>
    </MemoryRouter>,
  )

const click = async (name: string) =>
  fireEvent.click(await screen.findByRole("button", { name }))

const link = `${window.location.origin}/join/code`

it("makes a link only when asked, and copies it", async () => {
  openPage()
  await screen.findByRole("button", { name: "Get a link" })
  expect(createInvite).not.toHaveBeenCalled()

  await click("Get a link")
  expect(await screen.findByLabelText("Invite link")).toHaveProperty(
    "value",
    link,
  )
  expect(createInvite).toHaveBeenCalledWith("run")
  await click("Copy link")

  expect(await screen.findByText("Link copied.")).toBeDefined()
  expect(writeText).toHaveBeenCalledWith(link)
})

it("still shows the link when it cannot be copied", async () => {
  writeText.mockRejectedValue(new Error("denied"))
  openPage()
  await click("Get a link")
  await click("Copy link")

  expect(await screen.findByText(/Couldn't copy/)).toBeDefined()
  expect(screen.getByLabelText("Invite link")).toHaveProperty("value", link)
})

it("lets someone try again when a link could not be made", async () => {
  vi.mocked(createInvite).mockRejectedValueOnce(new Error("503"))
  openPage()
  await click("Get a link")
  expect(await screen.findByText(/Couldn't make a link/)).toBeDefined()

  await click("Get a link")
  expect(await screen.findByLabelText("Invite link")).toBeDefined()
})

it("says so when the plan cannot be loaded", async () => {
  vi.mocked(getPlanRun).mockRejectedValue(new Error("503"))
  openPage()

  expect((await screen.findByRole("alert")).textContent).toMatch(
    /Couldn't load/,
  )
})
