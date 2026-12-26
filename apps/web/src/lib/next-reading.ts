import type { PlanRun } from "@/lib/api"
import { formatDate } from "@/lib/dates"

/** Says when a plan's next reading is. */
export function describeNextReading(
  { next, hasStarted }: PlanRun,
  today: string,
) {
  if (!next) return "You've reached the end of this plan."
  if (next.date === today) return "Today"
  return `${hasStarted ? "Next reading" : "Starts"} ${formatDate(next.date)}`
}
