import { QueryObserver } from "@tanstack/react-query"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api-error"
import { createQueryClient } from "@/lib/query-client"

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

it.each([
  ["a lost connection", new TypeError("Failed to fetch"), 3],
  ["a server error", new ApiError(503), 3],
  ["something that is not there", new ApiError(404), 1],
])("asks again only when it may help: %s", async (_, error, times) => {
  const queryFn = vi.fn().mockRejectedValue(error)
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
