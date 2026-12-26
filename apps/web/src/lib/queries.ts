import { queryOptions } from "@tanstack/react-query"
import {
  getInvite,
  getPlan,
  getPlanRun,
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

/** Loaded afresh each time, because a form starts from these dates. */
export const planRunQuery = (id: string, today: string) =>
  queryOptions({
    queryKey: ["plan-run", id, today],
    queryFn: () => getPlanRun(id, today),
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
