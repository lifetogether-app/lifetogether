import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    // Starting the Postgres container can take a while, more so on first pull.
    hookTimeout: 120_000,
  },
})
