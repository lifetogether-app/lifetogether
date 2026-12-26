import { QueryObserver } from "@tanstack/react-query"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { createQueryClient } from "@/lib/query-client"

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

it.each([
  ["a lost connection", undefined, 3],
  ["a server error", 503, 3],
  ["something that is not there", 404, 1],
])("asks again only when it may help: %s", async (_, status, times) => {
  const queryFn = vi
    .fn()
    .mockRejectedValue(Object.assign(new Error(), { status }))
  const query = new QueryObserver(createQueryClient(), {
    queryKey: ["test"],
    queryFn,
  })
  const stop = query.subscribe(() => {})
  await vi.runAllTimersAsync()

  expect(query.getCurrentResult().isLoadingError).toBe(true)
  expect(queryFn).toHaveBeenCalledTimes(times)
  stop()
})
