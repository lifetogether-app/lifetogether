import { render, screen } from "@testing-library/react"
import { expect, it } from "vitest"
import { App } from "./app.tsx"

it("shows the app name as the page heading", () => {
  render(<App />)

  expect(
    screen.getByRole("heading", { level: 1, name: "LifeTogether" }),
  ).toBeDefined()
})
