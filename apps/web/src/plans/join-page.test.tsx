import { cleanup, fireEvent, screen } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { acceptInvite, getInvite } from "@/lib/api"
import { JoinPage } from "@/plans/join-page"
import { renderWithQueries } from "@/test-utils"

vi.mock("@/lib/api")

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(getInvite).mockResolvedValue({
    invitedBy: "Mei",
    planName: "New Testament",
  })
})
afterEach(cleanup)

const failure = (status: number) => Object.assign(new Error(), { status })

const openPage = () =>
  renderWithQueries(
    <MemoryRouter initialEntries={["/join/code"]}>
      <Routes>
        <Route path="/join/:code" element={<JoinPage signedIn />} />
      </Routes>
    </MemoryRouter>,
  )

it.each([
  [404, /has expired/],
  [503, /Couldn't load/],
])("says so when the invite answers %s", async (status, text) => {
  vi.mocked(getInvite).mockRejectedValue(failure(status))
  openPage()

  expect((await screen.findByRole("alert")).textContent).toMatch(text)
  expect(screen.queryByRole("button", { name: "Join" })).toBeNull()
})

it.each([
  [404, /has expired/],
  [503, /Couldn't join/],
])("says so when joining answers %s", async (status, text) => {
  vi.mocked(acceptInvite).mockRejectedValue(failure(status))
  openPage()
  fireEvent.click(await screen.findByRole("button", { name: "Join" }))

  expect((await screen.findByRole("alert")).textContent).toMatch(text)
})
