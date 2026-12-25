import { render, screen } from "@testing-library/react"
import { expect, it } from "vitest"
import { Button } from "@/components/ui/button"

it("lets a caller's class replace the default for the same property", () => {
  render(<Button className="h-8">Mark as read</Button>)

  const button = screen.getByRole("button", { name: "Mark as read" })
  expect(button.classList.contains("h-8")).toBe(true)
  expect(button.classList.contains("h-12.5")).toBe(false)
})
