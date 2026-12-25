import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { Home } from "@/home"
import { getPlans } from "@/lib/api"

vi.mock("@/lib/api")
afterEach(cleanup)

it("lists the plans to choose from", async () => {
  vi.mocked(getPlans).mockResolvedValue([
    { id: "nt", name: "New Testament", days: 260 },
  ])
  render(<Home />)

  expect(
    await screen.findByRole("heading", { name: "New Testament" }),
  ).toBeDefined()
  expect(screen.getByText("260 readings")).toBeDefined()
})

it("says so when the plans cannot be loaded", async () => {
  vi.mocked(getPlans).mockRejectedValue(new Error("503"))
  render(<Home />)

  expect((await screen.findByRole("alert")).textContent).toMatch(
    /Couldn't load/,
  )
})
