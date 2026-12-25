export type Plan = { id: string; name: string; days: number }

async function request<T>(path: string): Promise<T> {
  const res = await fetch(path)
  if (!res.ok) throw new Error(`${path} answered ${res.status}`)
  return res.json()
}

export const getPlans = () => request<Plan[]>("/api/plans")
