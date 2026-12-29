import { afterEach, expect, it, vi } from "vitest"
import { getInvite, getReading, startPlan } from "@/lib/api"

function answerWith(status: number, body: unknown) {
  const fetch = vi.fn(async () => Response.json(body, { status }))
  vi.stubGlobal("fetch", fetch)
  return fetch
}

afterEach(() => {
  vi.unstubAllGlobals()
})

it("asks the web app's own address, whatever the link holds", async () => {
  const invite = { invitedBy: "Mei", planName: null }
  const fetch = answerWith(200, invite)

  expect(await getInvite("a/b?c")).toEqual(invite)
  expect(fetch).toHaveBeenCalledWith(
    "/api/invites/a%2Fb%3Fc",
    expect.objectContaining({ method: "GET" }),
  )
})

it("sends dates in the address", async () => {
  const fetch = answerWith(200, null)

  expect(await getReading("run", "2027-01-05")).toBeNull()
  expect(fetch).toHaveBeenCalledWith(
    "/api/plan-runs/run/reading?date=2027-01-05",
    expect.anything(),
  )
})

it("sends a new plan as JSON", async () => {
  const fetch = answerWith(201, { id: "run" })
  const plan = { planId: "plan", startDate: "2027-01-05", weekdays: [1] }

  expect(await startPlan(plan)).toEqual({ id: "run" })
  expect(fetch).toHaveBeenCalledWith(
    "/api/plan-runs",
    expect.objectContaining({ method: "POST", body: JSON.stringify(plan) }),
  )
})

it("fails with the status the API answered", async () => {
  answerWith(404, { error: "No such invite" })

  await expect(getInvite("old")).rejects.toMatchObject({ status: 404 })
})

it("fails when the API cannot be reached", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")))

  await expect(getInvite("code")).rejects.toThrow("offline")
})
