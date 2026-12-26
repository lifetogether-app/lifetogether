import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { addReflection, deleteReflection, editReflection } from "@/lib/api"
import { YourNotes } from "@/your-notes"

vi.mock("@/lib/api")

beforeEach(() => {
  vi.resetAllMocks()
})
afterEach(cleanup)

const note = { id: "note", body: "Lord, teach me to repent." }

const show = (initial = [note]) =>
  render(
    <YourNotes
      planRunId="run"
      date="2027-01-05"
      initial={initial}
      onUnsavedChange={() => {}}
    />,
  )

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }))
const write = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

it("saves a note only when asked, then clears the box", async () => {
  vi.mocked(addReflection).mockResolvedValue({ id: "new", body: "Amen" })
  show([])
  expect(screen.getByRole("button", { name: "Save" })).toHaveProperty(
    "disabled",
    true,
  )

  write("Write a note", "Amen")
  expect(addReflection).not.toHaveBeenCalled()
  click("Save")

  expect((await screen.findByRole("listitem")).textContent).toMatch(/^Amen/)
  expect(addReflection).toHaveBeenCalledWith("run", {
    date: "2027-01-05",
    body: "Amen",
  })
  expect(screen.getByLabelText("Write a note")).toHaveProperty("value", "")
})

it("keeps the writing when it could not be saved", async () => {
  vi.mocked(addReflection).mockRejectedValue(new Error("503"))
  show([])
  write("Write a note", "Amen")
  click("Save")

  expect((await screen.findByRole("alert")).textContent).toMatch(
    /Couldn't save/,
  )
  expect(screen.getByLabelText("Write a note")).toHaveProperty("value", "Amen")
})

it("edits a note", async () => {
  vi.mocked(editReflection).mockResolvedValue({ ...note, body: "Changed" })
  show()
  click("Edit")
  expect(screen.queryByLabelText("Write a note")).toBeNull()
  write("Edit your note", "Changed")
  click("Save")

  expect(await screen.findByText("Changed")).toBeDefined()
  expect(editReflection).toHaveBeenCalledWith("note", "Changed")
  expect(screen.getByLabelText("Write a note")).toBeDefined()
})

it("leaves the note alone when an edit is cancelled", () => {
  show()
  click("Edit")
  write("Edit your note", "Changed")
  click("Cancel")

  expect(screen.getByText(note.body)).toBeDefined()
  expect(editReflection).not.toHaveBeenCalled()
})

it("deletes a note once that is confirmed", async () => {
  vi.mocked(deleteReflection).mockResolvedValue({})
  show()
  click("Delete")
  await screen.findByRole("alertdialog", { name: "Delete this note?" })
  expect(deleteReflection).not.toHaveBeenCalled()
  click("Delete note")

  await waitFor(() => expect(screen.queryByText(note.body)).toBeNull())
  expect(deleteReflection).toHaveBeenCalledWith("note")
})

it("keeps a note that could not be deleted", async () => {
  vi.mocked(deleteReflection).mockRejectedValue(new Error("503"))
  show()
  click("Delete")
  await screen.findByRole("alertdialog")
  click("Delete note")

  expect((await screen.findByRole("alert")).textContent).toMatch(
    /Couldn't delete/,
  )
  expect(screen.getByText(note.body)).toBeDefined()
})
