import { cleanup, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router"
import { afterEach, expect, it, vi } from "vitest"
import { getPlans } from "@/lib/api"
import { ChoosePlan } from "@/plans/choose-plan"
import { renderWithQueries } from "@/test-utils"

vi.mock("@/lib/api")
afterEach(cleanup)

it("lists the plans to choose from", async () => {
  vi.mocked(getPlans).mockResolvedValue([
    { id: "nt", name: "New Testament", days: 260 },
  ])
  renderWithQueries(
    <MemoryRouter>
      <ChoosePlan />
    </MemoryRouter>,
  )

  expect(
    await screen.findByRole("heading", { name: "New Testament" }),
  ).toBeDefined()
  expect(screen.getByText("260 readings")).toBeDefined()
  expect(screen.getByRole("link").getAttribute("href")).toBe("/plans/nt")
})

it("says so when the plans cannot be loaded", async () => {
  vi.mocked(getPlans).mockRejectedValue(new Error("503"))
  renderWithQueries(
    <MemoryRouter>
      <ChoosePlan />
    </MemoryRouter>,
  )

  expect((await screen.findByRole("alert")).textContent).toMatch(
    /Couldn't load/,
  )
})
