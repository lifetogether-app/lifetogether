import { QueryClient } from "@tanstack/react-query"
import { ApiError } from "@/lib/api-error"

/** Trying again won't change an answer such as "not found". */
const mayPass = (error: Error) =>
  !(error instanceof ApiError) || error.status >= 500

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      // Otherwise requests wait silently while offline, and nobody is told.
      mutations: { networkMode: "always" },
      queries: {
        networkMode: "always",
        retry: (failures, error) => failures < 2 && mayPass(error),
      },
    },
  })
