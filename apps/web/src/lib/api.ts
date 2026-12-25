export type Plan = { id: string; name: string; days: number }

export type PlanDetails = Plan & {
  description: string
  /** The parts of the Bible it covers. */
  sections: { name: string; chapters: number }[]
}

async function request<T>(path: string): Promise<T> {
  const res = await fetch(path)
  if (!res.ok) throw new Error(`${path} answered ${res.status}`)
  return res.json()
}

export const getPlans = () => request<Plan[]>("/api/plans")

export const getPlan = (id: string) =>
  request<PlanDetails>(`/api/plans/${encodeURIComponent(id)}`)
