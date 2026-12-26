import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, expect, it } from "vitest"
import { Button, buttonVariants } from "@/components/ui/button"

afterEach(cleanup)

it("lets a caller's class replace the default for the same property", () => {
  render(<Button className="h-8">Mark as read</Button>)

  const button = screen.getByRole("button", { name: "Mark as read" })
  expect(button.classList.contains("h-8")).toBe(true)
  expect(button.classList.contains("h-12.5")).toBe(false)
})

it.each([false, true])(
  "fades while disabled, focusable or not (%s)",
  (focusable) => {
    render(
      <Button disabled focusableWhenDisabled={focusable}>
        Finish reading
      </Button>,
    )

    const button = screen.getByRole("button", { name: "Finish reading" })
    expect(button.classList.contains("data-disabled:opacity-60")).toBe(true)
    expect(button.hasAttribute("data-disabled")).toBe(true)
  },
)

it("gives a link in the quiet style no padding", () => {
  const classes = buttonVariants({ variant: "link" }).split(" ")
  expect(classes).toContain("px-0")
  expect(classes).not.toContain("px-7")
})
