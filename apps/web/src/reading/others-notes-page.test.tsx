import { cleanup, screen } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { getSharedReflections } from "@/lib/api"
import { ApiError } from "@/lib/api-error"
import { OthersNotesPage } from "@/reading/others-notes-page"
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

const openPage = (date = "2027-01-05") =>
  renderWithQueries(
    <MemoryRouter initialEntries={[`/read/run/notes/${date}`]}>
      <Routes>
        <Route path="/read/:id" element={<p>The reading</p>} />
        <Route path="/read/:id/:date" element={<p>The earlier reading</p>} />
        <Route path="/read/:id/notes/:date" element={<OthersNotesPage />} />
      </Routes>
    </MemoryRouter>,
  )

const shared = {
  references: ["Matthew 3"],
  reflections: [
    { id: "note", author: "Grace", body: "The King has come near." },
  ],
}

it("shows what others shared, and leads back to the chapter", async () => {
  vi.mocked(getSharedReflections).mockResolvedValue(shared)
  openPage()

  expect(await screen.findByText("The King has come near.")).toBeDefined()
  expect(screen.getByText("Grace")).toBeDefined()
  expect(getSharedReflections).toHaveBeenCalledWith("run", "2027-01-05")
  expect(
    screen.getByRole("link", { name: "Matthew 3" }).getAttribute("href"),
  ).toBe("/read/run")
})

it("leads back to the chapter of another day", async () => {
  vi.mocked(getSharedReflections).mockResolvedValue(shared)
  openPage("2027-01-04")

  await screen.findByText("The King has come near.")
  expect(getSharedReflections).toHaveBeenCalledWith("run", "2027-01-04")
  expect(
    screen.getByRole("link", { name: "Matthew 3" }).getAttribute("href"),
  ).toBe("/read/run/2027-01-04")
})

it("says so when nobody has shared anything", async () => {
  vi.mocked(getSharedReflections).mockResolvedValue({
    ...shared,
    reflections: [],
  })
  openPage()

  expect(await screen.findByText(/Nobody else has shared/)).toBeDefined()
})

it("goes to the reading when it is not finished", async () => {
  vi.mocked(getSharedReflections).mockRejectedValue(new ApiError(404))
  openPage()
  expect(await screen.findByText("The reading")).toBeDefined()
  cleanup()

  openPage("2027-01-04")
  expect(await screen.findByText("The earlier reading")).toBeDefined()
})

it("says so when the notes cannot be loaded", async () => {
  vi.mocked(getSharedReflections).mockRejectedValue(new Error("503"))
  openPage()

  expect((await screen.findByRole("alert")).textContent).toMatch(
    /Couldn't load/,
  )
})
