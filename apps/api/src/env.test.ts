import { describe, expect, it } from "vitest"
import { parseEnv } from "./env.ts"

const valid = {
  APP_URL: "http://localhost:5173",
  BETTER_AUTH_SECRET: "a-test-secret-that-is-long-enough",
  DATABASE_URL: "postgres://user:password@localhost:5432/app",
  GOOGLE_CLIENT_ID: "id",
  GOOGLE_CLIENT_SECRET: "secret",
}

describe("parseEnv", () => {
  it("uses port 3000 unless told otherwise", () => {
    expect(parseEnv(valid).PORT).toBe(3000)
    expect(parseEnv({ ...valid, PORT: "8080" }).PORT).toBe(8080)
  })

  it("treats an empty ESV key as not set", () => {
    expect(parseEnv({ ...valid, ESV_API_KEY: "" }).ESV_API_KEY).toBeUndefined()
    expect(parseEnv({ ...valid, ESV_API_KEY: "key" }).ESV_API_KEY).toBe("key")
  })

  it("only opens sign-ups when told to", () => {
    expect(parseEnv(valid).SIGN_UPS).toBe("invite")
    expect(parseEnv({ ...valid, SIGN_UPS: "" }).SIGN_UPS).not.toBe("open")
    expect(parseEnv({ ...valid, SIGN_UPS: "open" }).SIGN_UPS).toBe("open")
    expect(() => parseEnv({ ...valid, SIGN_UPS: "yes" })).toThrow(/SIGN_UPS/)
  })

  it("reads approved emails however they are typed", () => {
    expect(parseEnv(valid).APPROVED_EMAILS).toEqual([])
    expect(
      parseEnv({ ...valid, APPROVED_EMAILS: "Mei@example.com, a@example.com," })
        .APPROVED_EMAILS,
    ).toEqual(["mei@example.com", "a@example.com"])
  })

  it("names every setting that is missing or wrong", () => {
    const parse = () =>
      parseEnv({ ...valid, DATABASE_URL: undefined, PORT: "abc" })

    expect(parse).toThrow(/DATABASE_URL/)
    expect(parse).toThrow(/PORT/)
  })

  it("does not repeat a bad value, which may hold a password", () => {
    const parse = () =>
      parseEnv({ ...valid, DATABASE_URL: "mysql://user:hunter2@host/app" })

    expect(parse).toThrow(/DATABASE_URL/)
    expect(parse).not.toThrow(/hunter2/)
  })
})
