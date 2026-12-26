import { beforeEach, expect, it, vi } from "vitest"
import { cachePassages } from "./esv-cache.ts"

const getPassageText = vi.fn<(reference: string) => Promise<string | null>>()
let esv: ReturnType<typeof cachePassages>

beforeEach(() => {
  getPassageText.mockReset()
  getPassageText.mockImplementation(async (name) => `[1] Text of ${name}`)
  esv = cachePassages({ getPassageText })
})

/** Whether reading the passage has to call the ESV API. */
async function isFetched(reference: string) {
  getPassageText.mockClear()
  await esv.getPassageText(reference)
  return getPassageText.mock.calls.length > 0
}

it("fetches a passage once", async () => {
  expect(await esv.getPassageText("1 John 2")).toBe("[1] Text of 1 John 2")
  expect(await esv.getPassageText("1 John 2")).toBe("[1] Text of 1 John 2")

  expect(getPassageText).toHaveBeenCalledOnce()
})

it("keeps only the latest passage from each book", async () => {
  await esv.getPassageText("Titus 1")
  await esv.getPassageText("Mark 1")
  await esv.getPassageText("Titus 2")

  expect(await isFetched("Titus 2")).toBe(false)
  expect(await isFetched("Mark 1")).toBe(false)
  expect(await isFetched("Titus 1")).toBe(true)
})

it.each(["Jude", "2 John"])("does not keep a whole book: %s", async (book) => {
  await esv.getPassageText(book)

  expect(await isFetched(book)).toBe(true)
})

it("lets go of the oldest passages beyond 500 verses", async () => {
  getPassageText.mockResolvedValue("[1] Verse ".repeat(200))
  await esv.getPassageText("Mark 1")
  await esv.getPassageText("Luke 1")
  await esv.getPassageText("John 1")

  expect(await isFetched("John 1")).toBe(false)
  expect(await isFetched("Luke 1")).toBe(false)
  expect(await isFetched("Mark 1")).toBe(true)
})

it("tries again when there was no text", async () => {
  getPassageText.mockResolvedValueOnce(null)

  expect(await esv.getPassageText("Mark 1")).toBeNull()
  expect(await esv.getPassageText("Mark 1")).toBe("[1] Text of Mark 1")
})
