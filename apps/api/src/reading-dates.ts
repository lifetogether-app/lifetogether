/** The calendar date after `date`. */
export function dayAfter(date: string) {
  const next = new Date(`${date}T00:00:00Z`)
  next.setUTCDate(next.getUTCDate() + 1)
  return next.toISOString().slice(0, 10)
}

/**
 * The dates of a plan's days, on or after `startDate`, using only `weekdays`
 * (0 is Sunday). Dates are calendar dates like "2027-01-01", so time zones play
 * no part.
 */
export function readingDates(
  startDate: string,
  weekdays: number[],
  count: number,
) {
  if (!weekdays.some((day) => Number.isInteger(day) && day >= 0 && day <= 6)) {
    throw new Error("A plan needs at least one day of the week")
  }
  const dates: string[] = []
  const date = new Date(`${startDate}T00:00:00Z`)
  while (dates.length < count) {
    if (weekdays.includes(date.getUTCDay())) {
      dates.push(date.toISOString().slice(0, 10))
    }
    date.setUTCDate(date.getUTCDate() + 1)
  }
  return dates
}
