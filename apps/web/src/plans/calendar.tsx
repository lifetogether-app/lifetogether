import { ChevronLeft, ChevronRight } from "lucide-react"
import { type ChevronProps, DayPicker } from "react-day-picker"
import type { PlanRunDay } from "@/lib/api"
import { formatDate, localDate, startOfDay } from "@/lib/dates"

const arrow =
  "flex size-11 cursor-pointer items-center justify-center rounded-full text-navy outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:cursor-default aria-disabled:opacity-40"

/** A month of a plan. Days left unread look the same as days still to come. */
export function Calendar({
  days,
  today,
  selected,
  onSelect,
}: {
  days: PlanRunDay[]
  today: string
  selected: string
  onSelect: (date: string) => void
}) {
  const byDate = new Map(days.map((day) => [day.date, day]))
  const find = (date: Date) => byDate.get(localDate(date))
  const isToday = (date: Date) => localDate(date) === today
  const edge = (day: PlanRunDay | undefined) => day && startOfDay(day.date)

  return (
    <DayPicker
      mode="single"
      required
      selected={startOfDay(selected)}
      onSelect={(date) => onSelect(localDate(date))}
      defaultMonth={startOfDay(selected)}
      startMonth={edge(days[0])}
      endMonth={edge(days.at(-1))}
      today={startOfDay(today)}
      weekStartsOn={1}
      formatters={{
        formatWeekdayName: (date) =>
          date.toLocaleDateString("en-GB", { weekday: "short" }),
      }}
      labels={{
        labelDayButton: (date) => {
          const day = find(date)
          return [
            formatDate(localDate(date)),
            isToday(date) && "today",
            day?.references.join(", ") ?? "no reading",
            day?.finished && "read",
            day?.reflection && "has a note",
          ]
            .filter(Boolean)
            .join(", ")
        },
        labelPrevious: () => "Previous month",
        labelNext: () => "Next month",
      }}
      modifiers={{
        finished: (date) => find(date)?.finished === true,
        toRead: (date) => find(date)?.finished === false && !isToday(date),
        todayToRead: (date) => find(date)?.finished !== true && isToday(date),
        noReading: (date) => !find(date) && !isToday(date),
        note: (date) => Boolean(find(date)?.reflection),
      }}
      modifiersClassNames={{
        finished:
          "[&>button]:bg-navy [&>button]:font-medium [&>button]:text-white",
        toRead: "[&>button]:font-medium",
        todayToRead: "[&>button]:font-bold [&>button]:text-[#96405a]",
        noReading: "[&>button]:text-muted-foreground",
        note: "[&>button]:after:absolute [&>button]:after:bottom-1.5 [&>button]:after:size-1.25 [&>button]:after:rounded-full [&>button]:after:bg-current",
      }}
      classNames={{
        months: "relative",
        month_caption: "flex h-11 items-center",
        caption_label: "font-semibold text-[17px]",
        nav: "absolute top-0 -right-3 flex",
        button_previous: arrow,
        button_next: arrow,
        month_grid: "mt-1 w-full table-fixed",
        weekday: "pb-1 font-normal text-muted-foreground text-sm",
        day: "p-0 py-0.5 text-center",
        // The padding is see-through, which leaves room for the ring.
        day_button:
          "relative inline-flex aspect-square w-full max-w-11 cursor-pointer items-center justify-center rounded-full bg-clip-content p-1 text-[17px] outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        selected: "[&>button]:shadow-[inset_0_0_0_2px_var(--navy)]",
      }}
      components={{ Chevron }}
    />
  )
}

function Chevron({ orientation }: ChevronProps) {
  const Icon = orientation === "left" ? ChevronLeft : ChevronRight
  return <Icon className="size-5.5" />
}
