export type Plan = { id: string; name: string; days: number }

export type PlanDetails = Plan & {
  description: string
  /** The parts of the Bible it covers. */
  sections: { name: string; chapters: number }[]
}

/** A plan someone is following. */
export type PlanRun = {
  id: string
  planName: string
  hasStarted: boolean
  /** Today's reading, or the next one. Null once the plan is over. */
  next: { date: string; references: string[] } | null
}

async function request<T>(path: string): Promise<T> {
  const res = await fetch(path)
  if (!res.ok) throw new Error(`${path} answered ${res.status}`)
  return res.json()
}

export const getPlans = () => request<Plan[]>("/api/plans")

export const getPlan = (id: string) =>
  request<PlanDetails>(`/api/plans/${encodeURIComponent(id)}`)

export const getPlanRuns = (today: string) =>
  request<PlanRun[]>(`/api/plan-runs?today=${today}`)
