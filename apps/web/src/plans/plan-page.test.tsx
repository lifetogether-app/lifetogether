import { cleanup, screen } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router"
import { afterEach, expect, it, vi } from "vitest"
import { getPlan } from "@/lib/api"
import { PlanPage } from "@/plans/plan-page"
import { renderWithQueries } from "@/test-utils"

vi.mock("@/lib/api")
afterEach(cleanup)

const renderPage = () =>
  renderWithQueries(
    <MemoryRouter initialEntries={["/plans/nt"]}>
      <Routes>
        <Route path="/plans/:id" element={<PlanPage />} />
      </Routes>
    </MemoryRouter>,
  )

it("describes the plan in the address", async () => {
  vi.mocked(getPlan).mockResolvedValue({
    id: "nt",
    name: "New Testament",
    description: "From Matthew to Revelation.",
    days: 260,
    sections: [{ name: "The Gospels", chapters: 89 }],
  })
  renderPage()

  expect(
    await screen.findByRole("heading", { name: "New Testament" }),
  ).toBeDefined()
  expect(getPlan).toHaveBeenCalledWith("nt")
  expect(screen.getByText("From Matthew to Revelation.")).toBeDefined()
  expect(screen.getByText("89 chapters")).toBeDefined()
  expect(
    screen.getByRole("link", { name: "Start plan" }).getAttribute("href"),
  ).toBe("/plans/nt/start")
})

it("says so when the plan cannot be loaded", async () => {
  vi.mocked(getPlan).mockRejectedValue(new Error("404"))
  renderPage()

  expect((await screen.findByRole("alert")).textContent).toMatch(
    /Couldn't load/,
  )
})
