import { expect, it } from "vitest"
import { finishDate, formatDate, formatFullDate, localDate } from "@/lib/dates"

it("uses the date where the reader is, not the date in UTC", () => {
  expect(localDate(new Date(2027, 0, 5, 0, 30))).toBe("2027-01-05")
  expect(localDate(new Date(2027, 0, 5, 23, 30))).toBe("2027-01-05")
})

it("writes a date in words", () => {
  expect(formatDate("2027-01-05")).toBe("Tuesday 5 January")
})

it("writes a date in words with its year", () => {
  expect(formatFullDate("2027-12-30")).toBe("30 December 2027")
})

it("works out when a plan finishes", () => {
  expect(finishDate("2027-01-01", [1, 2, 3, 4, 5], 260)).toBe("2027-12-30")
  expect(finishDate("2027-01-02", [1, 2, 3, 4, 5], 1)).toBe("2027-01-04")
})

it("has no finish without a start date or a day to read on", () => {
  expect(finishDate("", [1], 260)).toBeNull()
  expect(finishDate("2027-01-01", [], 260)).toBeNull()
})
