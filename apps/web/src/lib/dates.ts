/** The reader's own calendar date, such as "2027-01-05". */
export function localDate(now = new Date()) {
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export const isDate = (text: string) =>
  !Number.isNaN(new Date(`${text}T00:00:00Z`).getTime())

/** Midnight on a date where the reader is. The opposite of `localDate`. */
export function startOfDay(date: string) {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number)
  return new Date(year, month - 1, day)
}

/** Writes "2027-01-05" as "Tuesday 5 January". */
export function formatDate(date: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).formatToParts(new Date(`${date}T00:00:00Z`))
  const part = (type: string) => parts.find((p) => p.type === type)?.value
  return `${part("weekday")} ${part("day")} ${part("month")}`
}

/** Writes "2027-12-30" as "30 December 2027". */
export const formatFullDate = (date: string) =>
  new Intl.DateTimeFormat("en-GB", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`))

/**
 * The date of the last of `count` readings, one on each of the `weekdays` (0 is
 * Sunday) from `startDate`. Null if there is no real start date or no weekday.
 */
export function finishDate(
  startDate: string,
  weekdays: number[],
  count: number,
) {
  const date = new Date(`${startDate}T00:00:00Z`)
  if (Number.isNaN(date.getTime()) || weekdays.length === 0) return null

  let left = count
  while (true) {
    if (weekdays.includes(date.getUTCDay())) left -= 1
    if (left <= 0) return date.toISOString().slice(0, 10)
    date.setUTCDate(date.getUTCDate() + 1)
  }
}
