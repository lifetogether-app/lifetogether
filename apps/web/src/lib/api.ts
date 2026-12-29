import type { App } from "@lifetogether/api"
import { type ClientResponse, hc, type InferRequestType } from "hono/client"
import { ApiError } from "@/lib/api-error"

const { api } = hc<App>("/")

/** What a request gives when it succeeds. */
type Answer<R> = R extends { ok: false }
  ? never
  : R extends { json(): Promise<infer T> }
    ? T
    : never

async function read<R extends ClientResponse<unknown, number, "json">>(
  request: Promise<R>,
) {
  const res = await request
  if (!res.ok) throw new ApiError(res.status)
  return (await res.json()) as Answer<R>
}

/** Hono puts these into the path as they are. */
const param = <K extends string>(name: K, value: string) =>
  ({ [name]: encodeURIComponent(value) }) as Record<K, string>

export const getPlans = () => read(api.plans.$get())

export const getPlan = (id: string) =>
  read(api.plans[":id"].$get({ param: param("id", id) }))

export type PlanDetails = Awaited<ReturnType<typeof getPlan>>

const planRuns = api["plan-runs"]
const planRun = planRuns[":id"]

export const getPlanRuns = (today: string) =>
  read(planRuns.$get({ query: { today } }))

/** A plan someone is following. */
export type ListedPlanRun = Awaited<ReturnType<typeof getPlanRuns>>[number]

export const getPlanRun = (id: string, today: string) =>
  read(planRun.$get({ param: param("id", id), query: { today } }))

export type PlanRunDetails = Awaited<ReturnType<typeof getPlanRun>>

export type PlanRun = Pick<
  ListedPlanRun,
  keyof ListedPlanRun & keyof PlanRunDetails
>

type NewPlanRun = InferRequestType<typeof planRuns.$post>["json"]

/** When someone reads a plan. */
export type Schedule = Omit<NewPlanRun, "planId">

export const startPlan = (json: NewPlanRun) => read(planRuns.$post({ json }))

/** Reschedules the readings from the next unfinished one on. */
export const changePlanRunDates = (
  id: string,
  json: Schedule & { today: string },
) => read(planRun.dates.$post({ param: param("id", id), json }))

export const endPlanRun = (id: string) =>
  read(planRun.end.$post({ param: param("id", id) }))

/** Every day of a plan, soonest first. */
export const getPlanRunDays = (id: string) =>
  read(planRun.days.$get({ param: param("id", id) }))

/** One day in someone's own calendar. */
export type PlanRunDay = Awaited<
  ReturnType<typeof getPlanRunDays>
>["days"][number]

/** Null on a day without a reading. */
export const getReading = (planRunId: string, date: string) =>
  read(planRun.reading.$get({ param: param("id", planRunId), query: { date } }))

export type Reading = NonNullable<Awaited<ReturnType<typeof getReading>>>
export type Passage = Reading["passages"][number]

export const finishReading = (planRunId: string, date: string) =>
  read(planRun.finish.$post({ param: param("id", planRunId), json: { date } }))

export const undoFinishReading = (planRunId: string, date: string) =>
  read(
    planRun["undo-finish"].$post({
      param: param("id", planRunId),
      json: { date },
    }),
  )

const ownReflection = api.reflections[":id"]

/** What someone wrote about a reading. The app calls these notes. */
export type ReflectionContent = InferRequestType<
  typeof ownReflection.$post
>["json"]

/** Fails with 409 if they have already written about that day. */
export const addReflection = (
  planRunId: string,
  json: ReflectionContent & { date: string },
) => read(planRun.reflections.$post({ param: param("id", planRunId), json }))

export const editReflection = (
  id: string,
  { body, visibility }: ReflectionContent,
) =>
  read(
    ownReflection.$post({
      param: param("id", id),
      json: { body, visibility },
    }),
  )

export type Reflection = Awaited<ReturnType<typeof editReflection>>

/** Fails with 404 until the person has finished that reading. */
export const getSharedReflections = (planRunId: string, date: string) =>
  read(
    planRun["shared-reflections"].$get({
      param: param("id", planRunId),
      query: { date },
    }),
  )

export const deleteReflection = (id: string) =>
  read(ownReflection.delete.$post({ param: param("id", id) }))

export const createInvite = (planRunId: string) =>
  read(planRun.invites.$post({ param: param("id", planRunId) }))

/** Makes a link to the app itself. */
export const createAppInvite = () => read(api.invites.$post())

/** Fails with 404 once the invite has expired. */
export const getInvite = (code: string) =>
  read(api.invites[":code"].$get({ param: param("code", code) }))

export const acceptInvite = (code: string) =>
  read(api.invites[":code"].accept.$post({ param: param("code", code) }))
