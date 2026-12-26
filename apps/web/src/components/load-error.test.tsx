import { cleanup, fireEvent, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router"
import { afterEach, expect, it, vi } from "vitest"
import { getPlans } from "@/lib/api"
import { ChoosePlan } from "@/plans/choose-plan"
import { renderWithQueries } from "@/test-utils"

vi.mock("@/lib/api")
afterEach(cleanup)

it("loads again when asked to, and shows what it finds", async () => {
  vi.mocked(getPlans).mockRejectedValueOnce(new Error("503"))
  vi.mocked(getPlans).mockResolvedValue([
    { id: "nt", name: "New Testament", days: 260 },
  ])
  renderWithQueries(
    <MemoryRouter>
      <ChoosePlan />
    </MemoryRouter>,
  )

  fireEvent.click(await screen.findByRole("button", { name: "Try again" }))

  expect(await screen.findByText("260 readings")).toBeDefined()
  expect(screen.queryByRole("alert")).toBeNull()
})
