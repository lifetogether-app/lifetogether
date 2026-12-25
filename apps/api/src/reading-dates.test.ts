import { expect, it } from "vitest"
import { readingDates } from "./reading-dates.ts"

const weekdays = [1, 2, 3, 4, 5]

it("skips the days people do not read on", () => {
  expect(readingDates("2027-01-01", weekdays, 3)).toEqual([
    "2027-01-01",
    "2027-01-04",
    "2027-01-05",
  ])
})

it("begins on the first reading day when the start date is not one", () => {
  expect(readingDates("2027-01-02", weekdays, 1)).toEqual(["2027-01-04"])
})

it("finishes the New Testament on 30 December when read on weekdays", () => {
  expect(readingDates("2027-01-01", weekdays, 260).at(-1)).toBe("2027-12-30")
})

it("includes 29 February", () => {
  expect(readingDates("2028-02-28", [0, 1, 2, 3, 4, 5, 6], 3)).toEqual([
    "2028-02-28",
    "2028-02-29",
    "2028-03-01",
  ])
})

it("refuses to run without a day of the week", () => {
  expect(() => readingDates("2027-01-01", [], 1)).toThrow(/day of the week/)
})
