import { afterEach, expect, it, vi } from "vitest"
import { createEsvClient, esvUrl } from "./esv.ts"

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function stubEsv(answer: () => Response) {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => answer())
  vi.stubGlobal("fetch", fetch)
  return fetch
}

it("asks for the passage with the key", async () => {
  const fetch = stubEsv(() => Response.json({ passages: ["\n[1] Text\n\n"] }))

  expect(
    await createEsvClient("key").getPassageText("Isaiah 52:13–53:12"),
  ).toBe("[1] Text")

  const [url, init] = fetch.mock.calls[0] ?? []
  expect(new URL(url ?? "").searchParams.get("q")).toBe("Isaiah 52:13-53:12")
  expect(init?.headers).toEqual({ Authorization: "Token key" })
})

it.each([
  ["is over its limit", () => new Response("Throttled", { status: 429 })],
  ["does not know the passage", () => Response.json({ passages: [] })],
  [
    "cannot be reached",
    () => {
      throw new TypeError("fetch failed")
    },
  ],
])("has no text when the ESV API %s", async (_, answer) => {
  const logged = vi.spyOn(console, "error").mockImplementation(() => {})
  stubEsv(answer)

  expect(await createEsvClient("key").getPassageText("Matthew 3")).toBeNull()
  expect(logged).toHaveBeenCalledOnce()
})

it("does not call the ESV API without a key", async () => {
  const fetch = stubEsv(() => Response.json({}))

  expect(
    await createEsvClient(undefined).getPassageText("Matthew 3"),
  ).toBeNull()
  expect(fetch).not.toHaveBeenCalled()
})

it("links to the passage on ESV.org", () => {
  expect(esvUrl("1 John 2")).toBe("https://www.esv.org/1+John+2/")
})
