import { QueryClient } from "@tanstack/react-query"
import type { ApiError } from "@/lib/api"

declare module "@tanstack/react-query" {
  interface Register {
    defaultError: ApiError
  }
}

/** Trying again won't change an answer such as "not found". */
const mayPass = ({ status }: ApiError) => status === undefined || status >= 500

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
