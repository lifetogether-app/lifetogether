import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
} from "@testing-library/react"
import { createMemoryRouter, RouterProvider } from "react-router"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Toaster } from "@/components/toaster"
import {
  addReflection,
  finishReading,
  getReading,
  undoFinishReading,
} from "@/lib/api"
import { ReadingPage } from "@/reading/reading-page"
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

const matthew3 = {
  reference: "Matthew 3",
  url: "https://www.esv.org/Matthew+3/",
  text: "[1] First verse. [2] Second verse.\n\n[3] New paragraph.",
}

function openPage(path = "/read/run") {
  const router = createMemoryRouter(
    [
      { path: "/read/:id", element: <ReadingPage /> },
      { path: "/read/:id/:date", element: <ReadingPage /> },
      { path: "/", element: <p>The home page</p> },
    ],
    { initialEntries: ["/", path] },
  )
  renderWithQueries(
    <Toaster>
      <RouterProvider router={router} />
    </Toaster>,
  )
  return router
}

it("shows today's passage, with the credit the ESV asks for", async () => {
  vi.mocked(getReading).mockResolvedValue({
    passages: [matthew3],
    finished: false,
    hasOthers: false,
    reflection: null,
  })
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
    finished: false,
    hasOthers: false,
    reflection: null,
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
  expect(screen.queryByRole("button", { name: "Finish reading" })).toBeNull()
})

it("moves on to the new day when the app is reopened", async () => {
  vi.mocked(getReading).mockResolvedValueOnce({
    passages: [matthew3],
    finished: false,
    hasOthers: false,
    reflection: null,
  })
  openPage()
  await screen.findByRole("heading", { name: "Matthew 3" })

  vi.mocked(getReading).mockResolvedValueOnce({
    passages: [{ ...matthew3, reference: "Matthew 4" }],
    finished: false,
    hasOthers: false,
    reflection: null,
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

const finish = async () =>
  fireEvent.click(await screen.findByRole("button", { name: "Finish reading" }))

it("records the reading as finished, then leads home", async () => {
  vi.mocked(getReading).mockResolvedValue({
    passages: [matthew3],
    finished: false,
    hasOthers: false,
    reflection: null,
  })
  vi.mocked(finishReading).mockResolvedValue({})
  openPage()
  await finish()

  expect(await screen.findByText("Marked as finished")).toBeDefined()
  expect(finishReading).toHaveBeenCalledWith("run", "2027-01-05")
  expect(screen.queryByRole("button", { name: "Finish reading" })).toBeNull()
  expect(
    screen.getByRole("link", { name: "Back to Home" }).getAttribute("href"),
  ).toBe("/")
})

it("remembers that the reading was finished", async () => {
  vi.mocked(getReading).mockResolvedValue({
    passages: [matthew3],
    finished: true,
    hasOthers: false,
    reflection: null,
  })
  openPage()

  expect(
    await screen.findByRole("heading", { name: "Your notes" }),
  ).toBeDefined()
  expect(screen.queryByText("Marked as finished")).toBeNull()
  expect(screen.queryByRole("button", { name: "Finish reading" })).toBeNull()
})

it("lets someone try again when finishing could not be saved", async () => {
  vi.mocked(getReading).mockResolvedValue({
    passages: [matthew3],
    finished: false,
    hasOthers: false,
    reflection: null,
  })
  vi.mocked(finishReading).mockRejectedValueOnce(new Error("503"))
  openPage()
  await finish()

  expect((await screen.findByRole("alert")).textContent).toMatch(
    /Couldn't save/,
  )
  vi.mocked(finishReading).mockResolvedValue({})
  await finish()
  expect(await screen.findByText("Marked as finished")).toBeDefined()
  expect(screen.queryByRole("alert")).toBeNull()
})

it("offers notes only once the reading is finished", async () => {
  vi.mocked(getReading).mockResolvedValue({
    passages: [matthew3],
    finished: false,
    hasOthers: false,
    reflection: null,
  })
  vi.mocked(finishReading).mockResolvedValue({})
  openPage()
  await screen.findByRole("heading", { name: "Matthew 3" })
  expect(screen.queryByRole("heading", { name: "Your notes" })).toBeNull()

  await finish()
  expect(
    await screen.findByRole("heading", { name: "Your notes" }),
  ).toBeDefined()
})

it("stays on the day while a note is unsaved, then moves on", async () => {
  vi.mocked(getReading).mockResolvedValue({
    passages: [matthew3],
    finished: true,
    hasOthers: false,
    reflection: null,
  })
  vi.mocked(addReflection).mockResolvedValue({
    id: "note",
    body: "Amen",
    visibility: "private",
  })
  openPage()
  const box = await screen.findByLabelText("Write a note")
  fireEvent.change(box, { target: { value: "Amen" } })

  vi.setSystemTime(new Date(2027, 0, 6, 0, 5))
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"))
  })
  expect(screen.getByLabelText("Write a note")).toHaveProperty("value", "Amen")
  expect(getReading).toHaveBeenCalledTimes(1)

  fireEvent.click(screen.getByRole("button", { name: "Save" }))
  await waitFor(() =>
    expect(getReading).toHaveBeenLastCalledWith("run", "2027-01-06"),
  )
  expect(addReflection).toHaveBeenCalledWith("run", {
    date: "2027-01-05",
    body: "Amen",
    visibility: "private",
  })
})

it("loads the text once, however often the app is reopened", async () => {
  vi.mocked(getReading).mockResolvedValue({
    passages: [matthew3],
    finished: false,
    hasOthers: false,
    reflection: null,
  })
  openPage()
  await screen.findByRole("heading", { name: "Matthew 3" })

  act(() => {
    fireEvent(window, new Event("visibilitychange"))
  })
  expect(getReading).toHaveBeenCalledTimes(1)
})

it("leads to notes from others only when there are others", async () => {
  const reading = { passages: [matthew3], finished: true, reflection: null }
  vi.mocked(getReading).mockResolvedValue({ ...reading, hasOthers: false })
  openPage()
  await screen.findByRole("heading", { name: "Your notes" })
  expect(screen.queryByRole("link", { name: /others/ })).toBeNull()
  cleanup()

  vi.mocked(getReading).mockResolvedValue({ ...reading, hasOthers: true })
  openPage()
  const link = await screen.findByRole("link", { name: "Read others' notes" })
  expect(link.getAttribute("href")).toBe("/read/run/notes/2027-01-05")
})

describe("undoing a finished reading", () => {
  beforeEach(async () => {
    vi.mocked(getReading).mockResolvedValue({
      passages: [matthew3],
      finished: false,
      hasOthers: false,
      reflection: null,
    })
    vi.mocked(finishReading).mockResolvedValue({})
    openPage()
    await finish()
    await screen.findByText("Marked as finished")
  })

  const undo = () =>
    fireEvent.click(screen.getByRole("button", { name: "Undo" }))

  it("brings back the button and hides the notes", async () => {
    vi.mocked(undoFinishReading).mockResolvedValue({})
    undo()

    expect(
      await screen.findByRole("button", { name: "Finish reading" }),
    ).toBeDefined()
    expect(undoFinishReading).toHaveBeenCalledWith("run", "2027-01-05")
    expect(screen.queryByRole("heading", { name: "Your notes" })).toBeNull()
    await waitFor(() =>
      expect(screen.queryByText("Marked as finished")).toBeNull(),
    )
  })

  it("leaves the reading finished when it could not be undone", async () => {
    vi.mocked(undoFinishReading).mockRejectedValue(new Error("503"))
    undo()

    expect(await screen.findByText(/Couldn't undo/)).toBeDefined()
    expect(screen.getByRole("heading", { name: "Your notes" })).toBeDefined()
    expect(screen.getByRole("button", { name: "Undo" })).toBeDefined()
  })

  it("is not offered after leaving the page", async () => {
    fireEvent.click(screen.getByRole("link", { name: "Back to Home" }))

    expect(await screen.findByText("The home page")).toBeDefined()
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Undo" })).toBeNull(),
    )
  })

  it("is no longer offered once someone starts writing", async () => {
    fireEvent.change(screen.getByLabelText("Write a note"), {
      target: { value: "Amen" },
    })

    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Undo" })).toBeNull(),
    )
    expect(screen.getByLabelText("Write a note")).toHaveProperty(
      "value",
      "Amen",
    )
  })
})

describe("on a day in the address", () => {
  beforeEach(() => {
    vi.mocked(getReading).mockResolvedValue({
      passages: [matthew3],
      finished: false,
      hasOthers: true,
      reflection: null,
    })
  })

  it.each(["2026-12-31", "2027-02-01"])(
    "finishes and writes about %s",
    async (date) => {
      vi.mocked(finishReading).mockResolvedValue({})
      vi.mocked(addReflection).mockResolvedValue({
        id: "note",
        body: "Amen",
        visibility: "private",
      })
      openPage(`/read/run/${date}`)
      await finish()
      fireEvent.change(await screen.findByLabelText("Write a note"), {
        target: { value: "Amen" },
      })
      fireEvent.click(screen.getByRole("button", { name: "Save" }))

      expect(await screen.findByText("Only you can read this")).toBeDefined()
      expect(getReading).toHaveBeenCalledWith("run", date)
      expect(finishReading).toHaveBeenCalledWith("run", date)
      expect(addReflection).toHaveBeenCalledWith("run", {
        date,
        body: "Amen",
        visibility: "private",
      })
      expect(
        screen
          .getByRole("link", { name: "Read others' notes" })
          .getAttribute("href"),
      ).toBe(`/read/run/notes/${date}`)
      for (const name of ["Calendar", "Back to Calendar"]) {
        expect(screen.getByRole("link", { name }).getAttribute("href")).toBe(
          `/calendar/run/${date}`,
        )
      }
    },
  )

  it("stays there when the app is reopened on a new day", async () => {
    openPage("/read/run/2027-01-05")
    await screen.findByRole("heading", { name: "Matthew 3" })

    vi.setSystemTime(new Date(2027, 0, 6, 7))
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"))
    })

    expect(screen.getByText("Tuesday 5 January · ESV")).toBeDefined()
    expect(getReading).toHaveBeenCalledTimes(1)
  })

  it("says so when that day has no reading", async () => {
    vi.mocked(getReading).mockResolvedValue(null)
    openPage("/read/run/2027-01-09")

    expect(
      await screen.findByText("There's no reading on this day."),
    ).toBeDefined()
  })

  it("opens today's reading when it is not a real date", async () => {
    openPage("/read/run/soon")

    expect(await screen.findByText("Tuesday 5 January · ESV")).toBeDefined()
  })
})

it("asks before leaving a note that is not saved", async () => {
  vi.mocked(getReading).mockResolvedValue({
    passages: [matthew3],
    finished: true,
    hasOthers: true,
    reflection: null,
  })
  openPage()
  const box = await screen.findByLabelText("Write a note")
  fireEvent.change(box, { target: { value: "Amen" } })

  fireEvent.click(screen.getByRole("link", { name: "Home" }))
  await screen.findByRole("alertdialog", { name: "Leave without saving?" })
  fireEvent.click(screen.getByRole("button", { name: "Keep writing" }))
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
  expect(screen.getByLabelText("Write a note")).toHaveProperty("value", "Amen")

  fireEvent.click(screen.getByRole("link", { name: "Home" }))
  fireEvent.click(await screen.findByRole("button", { name: "Leave" }))
  expect(await screen.findByText("The home page")).toBeDefined()
})

it("asks before going back or closing the tab too", async () => {
  vi.mocked(getReading).mockResolvedValue({
    passages: [matthew3],
    finished: true,
    hasOthers: false,
    reflection: null,
  })
  const router = openPage()
  const box = await screen.findByLabelText("Write a note")
  const closeTab = () =>
    fireEvent(window, new Event("beforeunload", { cancelable: true }))
  // False means that the browser was asked to check first.
  expect(closeTab()).toBe(true)
  fireEvent.change(box, { target: { value: "Amen" } })

  expect(closeTab()).toBe(false)
  act(() => {
    router.navigate(-1)
  })
  expect(
    await screen.findByRole("alertdialog", { name: "Leave without saving?" }),
  ).toBeDefined()
  expect(screen.getByLabelText("Write a note")).toHaveProperty("value", "Amen")
})

it("leaves without asking when there is nothing to lose", async () => {
  vi.mocked(getReading).mockResolvedValue({
    passages: [matthew3],
    finished: true,
    hasOthers: false,
    reflection: null,
  })
  openPage()
  await screen.findByLabelText("Write a note")
  fireEvent.click(screen.getByRole("link", { name: "Home" }))

  expect(await screen.findByText("The home page")).toBeDefined()
})
