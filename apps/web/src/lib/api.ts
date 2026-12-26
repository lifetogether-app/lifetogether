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
  /** The names of everyone else reading it. */
  others: string[]
  hasStarted: boolean
  /** The next unfinished reading, from today on. Null once there are none. */
  next: { date: string; references: string[] } | null
}

export type ListedPlanRun = PlanRun & {
  /** What today's reading was, once it is finished. */
  finishedToday: string[] | null
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init)
  if (!res.ok) {
    throw Object.assign(new Error(`${path} answered ${res.status}`), {
      status: res.status,
    })
  }
  return res.json()
}

/** The status the API answered with, if it was reached at all. */
export type ApiError = { status?: number }

export const getPlans = () => request<Plan[]>("/api/plans")

export const getPlan = (id: string) =>
  request<PlanDetails>(`/api/plans/${encodeURIComponent(id)}`)

export const getPlanRuns = (today: string) =>
  request<ListedPlanRun[]>(`/api/plan-runs?today=${today}`)

export type PlanRunDetails = PlanRun & {
  canChangeDates: boolean
  /** Who else can change the dates, if anyone. */
  startedBy: string | null
  readingsToReschedule: number
  /** The soonest that they can be rescheduled to. */
  earliestDate: string
  weekdays: number[]
}

export const getPlanRun = (id: string, today: string) =>
  request<PlanRunDetails>(
    `/api/plan-runs/${encodeURIComponent(id)}?today=${today}`,
  )

const post = <T>(path: string, body: object) =>
  request<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })

/** When someone reads a plan. */
export type Schedule = {
  startDate: string
  /** 0 is Sunday. */
  weekdays: number[]
}

export const startPlan = (run: Schedule & { planId: string }) =>
  post<{ id: string }>("/api/plan-runs", run)

/** Reschedules the readings from the next unfinished one on. */
export const changePlanRunDates = (
  id: string,
  dates: Schedule & { today: string },
) => post(`/api/plan-runs/${encodeURIComponent(id)}/dates`, dates)

export const endPlanRun = (id: string) =>
  post(`/api/plan-runs/${encodeURIComponent(id)}/end`, {})

export type Passage = {
  reference: string
  /** The passage on ESV.org. */
  url: string
  /** Null when the text could not be fetched. */
  text: string | null
}

/** What someone wrote about a reading. The app calls these notes. */
export type ReflectionContent = {
  body: string
  /** Shared ones are seen by everyone reading the plan. */
  visibility: "private" | "shared"
}

export type Reflection = ReflectionContent & { id: string }

/** What other people have shared about a reading. */
export type SharedReflections = {
  /** The passages they are about, such as "Matthew 3". */
  references: string[]
  reflections: { id: string; author: string; body: string }[]
}

export type Reading = {
  passages: Passage[]
  finished: boolean
  /** Whether anyone else is reading the plan. */
  hasOthers: boolean
  /** The person's own, if they have written one. */
  reflection: Reflection | null
}

/** One day in someone's own calendar. */
export type PlanRunDay = {
  date: string
  references: string[]
  finished: boolean
  reflection: Reflection | null
}

/** Every day of a plan, soonest first. */
export const getPlanRunDays = (planRunId: string) =>
  request<{ planName: string; days: PlanRunDay[] }>(
    `/api/plan-runs/${encodeURIComponent(planRunId)}/days`,
  )

/** Null on a day without a reading. */
export const getReading = (planRunId: string, date: string) =>
  request<Reading | null>(
    `/api/plan-runs/${encodeURIComponent(planRunId)}/reading?date=${date}`,
  )

export const finishReading = (planRunId: string, date: string) =>
  post(`/api/plan-runs/${encodeURIComponent(planRunId)}/finish`, { date })

export const undoFinishReading = (planRunId: string, date: string) =>
  post(`/api/plan-runs/${encodeURIComponent(planRunId)}/undo-finish`, { date })

/** Fails with 409 if they have already written about that day. */
export const addReflection = (
  planRunId: string,
  reflection: ReflectionContent & { date: string },
) =>
  post<Reflection>(
    `/api/plan-runs/${encodeURIComponent(planRunId)}/reflections`,
    reflection,
  )

export const editReflection = (
  id: string,
  { body, visibility }: ReflectionContent,
) =>
  post<Reflection>(`/api/reflections/${encodeURIComponent(id)}`, {
    body,
    visibility,
  })

/** Fails with 404 until the person has finished that reading. */
export const getSharedReflections = (planRunId: string, date: string) =>
  request<SharedReflections>(
    `/api/plan-runs/${encodeURIComponent(planRunId)}/shared-reflections?date=${date}`,
  )

export const deleteReflection = (id: string) =>
  post(`/api/reflections/${encodeURIComponent(id)}/delete`, {})

export const createInvite = (planRunId: string) =>
  post<{ code: string }>(
    `/api/plan-runs/${encodeURIComponent(planRunId)}/invites`,
    {},
  )

/** Makes a link to the app itself. */
export const createAppInvite = () => post<{ code: string }>("/api/invites", {})

export type Invite = {
  invitedBy: string
  /** Null for an invite to the app itself. */
  planName: string | null
}

/** Fails with 404 once the invite has expired. */
export const getInvite = (code: string) =>
  request<Invite>(`/api/invites/${encodeURIComponent(code)}`)

export const acceptInvite = (code: string) =>
  post(`/api/invites/${encodeURIComponent(code)}/accept`, {})
