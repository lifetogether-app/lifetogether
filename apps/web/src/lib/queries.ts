import { queryOptions } from "@tanstack/react-query"
import { getInvite, getPlan, getPlans, getSharedReflections } from "@/lib/api"

export const plansQuery = queryOptions({
  queryKey: ["plans"],
  queryFn: getPlans,
})

export const planQuery = (id: string) =>
  queryOptions({ queryKey: ["plans", id], queryFn: () => getPlan(id) })

export const inviteQuery = (code: string) =>
  queryOptions({ queryKey: ["invites", code], queryFn: () => getInvite(code) })

export const sharedReflectionsQuery = (planRunId: string, date: string) =>
  queryOptions({
    queryKey: ["shared-reflections", planRunId, date],
    queryFn: () => getSharedReflections(planRunId, date),
  })
