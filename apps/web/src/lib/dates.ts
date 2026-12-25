/** The reader's own calendar date, such as "2027-01-05". */
export function localDate(now = new Date()) {
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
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
