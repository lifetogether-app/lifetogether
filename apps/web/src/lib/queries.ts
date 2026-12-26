import { type QueryClient, queryOptions } from "@tanstack/react-query"
import {
  getInvite,
  getPlan,
  getPlanRun,
  getPlanRunDays,
  getPlanRuns,
  getPlans,
  getReading,
  getSharedReflections,
} from "@/lib/api"

export const plansQuery = queryOptions({
  queryKey: ["plans"],
  queryFn: getPlans,
})

export const planQuery = (id: string) =>
  queryOptions({ queryKey: ["plans", id], queryFn: () => getPlan(id) })

export const planRunsQuery = (today: string) =>
  queryOptions({
    queryKey: ["plan-runs", today],
    queryFn: () => getPlanRuns(today),
  })

/** Call after changing a plan, so that Home never shows how it was before. */
export const forgetPlanRuns = (queryClient: QueryClient) =>
  queryClient.removeQueries({ queryKey: ["plan-runs"] })

/** Loaded afresh each time, because a form starts from these dates. */
export const planRunQuery = (id: string, today: string) =>
  queryOptions({
    queryKey: ["plan-run", id, today],
    queryFn: () => getPlanRun(id, today),
    gcTime: 0,
  })

/** Loaded afresh each time, so that it never shows a reading as it was before. */
export const planRunDaysQuery = (id: string) =>
  queryOptions({
    queryKey: ["plan-run-days", id],
    queryFn: () => getPlanRunDays(id),
    gcTime: 0,
  })

/**
 * Loaded once each time the page is opened. Loading it again would call the ESV
 * API, whose use is limited.
 */
export const readingQuery = (planRunId: string, date: string) =>
  queryOptions({
    queryKey: ["reading", planRunId, date],
    queryFn: () => getReading(planRunId, date),
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  })

export const inviteQuery = (code: string) =>
  queryOptions({ queryKey: ["invites", code], queryFn: () => getInvite(code) })

export const sharedReflectionsQuery = (planRunId: string, date: string) =>
  queryOptions({
    queryKey: ["shared-reflections", planRunId, date],
    queryFn: () => getSharedReflections(planRunId, date),
  })
