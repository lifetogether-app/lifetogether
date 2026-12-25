import { expect, it } from "vitest"
import { formatDate, localDate } from "@/lib/dates"

it("uses the date where the reader is, not the date in UTC", () => {
  expect(localDate(new Date(2027, 0, 5, 0, 30))).toBe("2027-01-05")
  expect(localDate(new Date(2027, 0, 5, 23, 30))).toBe("2027-01-05")
})

it("writes a date in words", () => {
  expect(formatDate("2027-01-05")).toBe("Tuesday 5 January")
})
