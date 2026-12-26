import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { getSharedReflections } from "@/lib/api"
import { OthersNotes } from "@/others-notes"

vi.mock("@/lib/api")

beforeEach(() => {
  vi.resetAllMocks()
  render(<OthersNotes planRunId="run" date="2027-01-05" />)
})
afterEach(cleanup)

const open = () =>
  fireEvent.click(
    screen.getByRole("button", { name: "Read notes from others" }),
  )

it("stays out of sight until opened", async () => {
  vi.mocked(getSharedReflections).mockResolvedValue([
    { id: "note", author: "Grace", body: "The King has come near." },
  ])
  expect(getSharedReflections).not.toHaveBeenCalled()
  open()

  expect(await screen.findByText("The King has come near.")).toBeDefined()
  expect(screen.getByText("Grace")).toBeDefined()
  expect(getSharedReflections).toHaveBeenCalledWith("run", "2027-01-05")
})

it("says so when nobody has shared anything", async () => {
  vi.mocked(getSharedReflections).mockResolvedValue([])
  open()

  expect(await screen.findByText(/Nobody else has shared/)).toBeDefined()
})

it("lets someone try again when the notes cannot be loaded", async () => {
  vi.mocked(getSharedReflections).mockRejectedValueOnce(new Error("503"))
  open()
  expect((await screen.findByRole("alert")).textContent).toMatch(
    /Couldn't load/,
  )

  vi.mocked(getSharedReflections).mockResolvedValue([])
  open()
  expect(await screen.findByText(/Nobody else has shared/)).toBeDefined()
})
