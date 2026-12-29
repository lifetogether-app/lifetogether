import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import {
  addReflection,
  deleteReflection,
  editReflection,
  type Reflection,
} from "@/lib/api"
import { ApiError } from "@/lib/api-error"
import { YourNotes } from "@/reading/your-notes"

vi.mock("@/lib/api")

beforeEach(() => {
  vi.resetAllMocks()
})
afterEach(cleanup)

const note: Reflection = {
  id: "note",
  body: "Lord, teach me to repent.",
  visibility: "private",
}

const show = (initial: Reflection | null = note, hasOthers = true) =>
  render(
    <YourNotes
      planRunId="run"
      date="2027-01-05"
      initial={initial}
      hasOthers={hasOthers}
      onUnsavedChange={() => {}}
    />,
  )

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }))
const write = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

it("saves a note only when asked, then puts it in place of the box", async () => {
  vi.mocked(addReflection).mockResolvedValue({
    ...note,
    body: "Amen",
  })
  show(null)
  expect(screen.getByRole("button", { name: "Save" })).toHaveProperty(
    "disabled",
    true,
  )

  write("Write a note", "Amen")
  expect(addReflection).not.toHaveBeenCalled()
  click("Save")

  expect(await screen.findByText("Amen", { selector: "p" })).toBeDefined()
  expect(addReflection).toHaveBeenCalledWith("run", {
    date: "2027-01-05",
    body: "Amen",
    visibility: "private",
  })
  expect(screen.queryByRole("textbox")).toBeNull()
})

it("keeps the writing when it could not be saved", async () => {
  vi.mocked(addReflection).mockRejectedValue(new Error("503"))
  show(null)
  write("Write a note", "Amen")
  click("Save")

  expect((await screen.findByRole("alert")).textContent).toMatch(
    /Couldn't save/,
  )
  expect(screen.getByLabelText("Write a note")).toHaveProperty("value", "Amen")
})

it("keeps the writing when a note was already saved elsewhere", async () => {
  vi.mocked(addReflection).mockRejectedValue(new ApiError(409))
  show(null)
  write("Write a note", "Amen")
  click("Save")

  expect((await screen.findByRole("alert")).textContent).toMatch(
    /already saved a note/,
  )
  expect(screen.getByLabelText("Write a note")).toHaveProperty("value", "Amen")
})

it("edits a note", async () => {
  vi.mocked(editReflection).mockResolvedValue({ ...note, body: "Changed" })
  show()
  expect(screen.queryByRole("textbox")).toBeNull()
  click("Edit note")
  write("Edit your note", "Changed")
  click("Save")

  expect(await screen.findByText("Changed", { selector: "p" })).toBeDefined()
  expect(editReflection).toHaveBeenCalledWith("note", {
    ...note,
    body: "Changed",
  })
  expect(screen.queryByRole("textbox")).toBeNull()
})

it("leaves the note alone when an edit is cancelled", () => {
  show()
  click("Edit note")
  write("Edit your note", "Changed")
  click("Cancel")

  expect(screen.getByText(note.body)).toBeDefined()
  expect(editReflection).not.toHaveBeenCalled()
  click("Edit note")
  expect(screen.getByLabelText("Edit your note")).toHaveProperty(
    "value",
    note.body,
  )
})

it("deletes a note once that is confirmed, leaving room for another", async () => {
  vi.mocked(deleteReflection).mockResolvedValue({})
  show()
  click("Edit note")
  click("Delete")
  await screen.findByRole("alertdialog", { name: "Delete this note?" })
  expect(deleteReflection).not.toHaveBeenCalled()
  click("Delete note")

  await waitFor(() =>
    expect(screen.getByLabelText("Write a note")).toHaveProperty("value", ""),
  )
  expect(deleteReflection).toHaveBeenCalledWith("note")
  expect(screen.queryByText(note.body)).toBeNull()
})

it("keeps a note that could not be deleted", async () => {
  vi.mocked(deleteReflection).mockRejectedValue(new Error("503"))
  show()
  click("Edit note")
  click("Delete")
  await screen.findByRole("alertdialog")
  click("Delete note")

  expect((await screen.findByRole("alert")).textContent).toMatch(
    /Couldn't delete/,
  )
  click("Keep note")
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
  click("Cancel")
  expect(screen.getByText(note.body, { selector: "p" })).toBeDefined()
})

const shareBox = () =>
  screen.getByRole("checkbox", { name: "Share with others" })

it("shares a note only when asked", async () => {
  vi.mocked(addReflection).mockResolvedValue({
    ...note,
    body: "Amen",
    visibility: "shared",
  })
  show(null)
  expect(shareBox()).toHaveProperty("checked", false)
  write("Write a note", "Amen")
  fireEvent.click(shareBox())
  click("Save")

  expect(
    await screen.findByText("Shared with others", { selector: "p" }),
  ).toBeDefined()
  expect(addReflection).toHaveBeenCalledWith("run", {
    date: "2027-01-05",
    body: "Amen",
    visibility: "shared",
  })
})

it("stops sharing a note", async () => {
  vi.mocked(editReflection).mockResolvedValue(note)
  show({ ...note, visibility: "shared" })
  expect(screen.queryByText("Only you can read this")).toBeNull()
  click("Edit note")
  expect(shareBox()).toHaveProperty("checked", true)
  fireEvent.click(shareBox())
  click("Save")

  await screen.findByRole("button", { name: "Edit note" })
  expect(editReflection).toHaveBeenCalledWith("note", note)
  expect(screen.getByText("Only you can read this")).toBeDefined()
  expect(screen.queryByText("Shared with others", { selector: "p" })).toBeNull()
})

it("does not offer to share when reading alone", () => {
  show(null, false)

  expect(screen.queryByRole("checkbox")).toBeNull()
})
