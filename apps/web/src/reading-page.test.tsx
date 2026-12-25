import { act, cleanup, render, screen } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { getReading } from "@/lib/api"
import { ReadingPage } from "@/reading-page"

vi.mock("@/lib/api")

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2027, 0, 5, 7) })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const matthew3 = {
  reference: "Matthew 3",
  url: "https://www.esv.org/Matthew+3/",
  text: "[1] First verse. [2] Second verse.\n\n[3] New paragraph.",
}

const openPage = () =>
  render(
    <MemoryRouter initialEntries={["/read/run"]}>
      <Routes>
        <Route path="/read/:id" element={<ReadingPage />} />
      </Routes>
    </MemoryRouter>,
  )

it("shows today's passage, with the credit the ESV asks for", async () => {
  vi.mocked(getReading).mockResolvedValue({ passages: [matthew3] })
  openPage()

  expect(
    await screen.findByRole("heading", { name: "Matthew 3" }),
  ).toBeDefined()
  expect(getReading).toHaveBeenCalledWith("run", "2027-01-05")
  expect(screen.getByText("Tuesday 5 January · ESV")).toBeDefined()
  expect(screen.getByText(/New paragraph/).textContent).toBe("3New paragraph.")
  expect(screen.getByText(/© 2001 by Crossway/)).toBeDefined()
  expect(
    screen.getByRole("link", { name: "Open on ESV.org" }).getAttribute("href"),
  ).toBe("https://www.esv.org/Matthew+3/")
})

it("links to ESV.org when the text could not be fetched", async () => {
  vi.mocked(getReading).mockResolvedValue({
    passages: [{ ...matthew3, text: null }],
  })
  openPage()

  expect(
    await screen.findByRole("link", { name: "Read it on ESV.org" }),
  ).toBeDefined()
  expect(screen.getByText("Tuesday 5 January")).toBeDefined()
  expect(screen.queryByText(/Crossway/)).toBeNull()
})

it("says so on a day without a reading", async () => {
  vi.mocked(getReading).mockResolvedValue(null)
  openPage()

  expect(await screen.findByText("There's no reading today.")).toBeDefined()
})

it("moves on to the new day when the app is reopened", async () => {
  vi.mocked(getReading).mockResolvedValueOnce({ passages: [matthew3] })
  openPage()
  await screen.findByRole("heading", { name: "Matthew 3" })

  vi.mocked(getReading).mockResolvedValueOnce({
    passages: [{ ...matthew3, reference: "Matthew 4" }],
  })
  vi.setSystemTime(new Date(2027, 0, 6, 7))
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"))
  })

  expect(
    await screen.findByRole("heading", { name: "Matthew 4" }),
  ).toBeDefined()
  expect(screen.queryByRole("heading", { name: "Matthew 3" })).toBeNull()
})

it("says so when the reading cannot be loaded", async () => {
  vi.mocked(getReading).mockRejectedValue(new Error("503"))
  openPage()

  expect((await screen.findByRole("alert")).textContent).toMatch(
    /Couldn't load/,
  )
})
