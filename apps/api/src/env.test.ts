import { describe, expect, it } from "vitest"
import { parseEnv } from "./env.ts"

const DATABASE_URL = "postgres://user:secret@localhost:5432/app"

describe("parseEnv", () => {
  it("uses port 3000 unless told otherwise", () => {
    expect(parseEnv({ DATABASE_URL }).PORT).toBe(3000)
    expect(parseEnv({ DATABASE_URL, PORT: "8080" }).PORT).toBe(8080)
  })

  it("names every setting that is missing or wrong", () => {
    const parse = () => parseEnv({ PORT: "abc" })

    expect(parse).toThrow(/DATABASE_URL/)
    expect(parse).toThrow(/PORT/)
  })

  it("does not repeat a bad value, which may hold a password", () => {
    const parse = () =>
      parseEnv({ DATABASE_URL: "mysql://user:secret@host/app" })

    expect(parse).toThrow(/DATABASE_URL/)
    expect(parse).not.toThrow(/secret/)
  })
})
