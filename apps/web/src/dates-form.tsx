import { Toggle } from "@base-ui/react/toggle"
import { ToggleGroup } from "@base-ui/react/toggle-group"
import { type FormEvent, useState } from "react"
import { Button } from "@/components/ui/button"
import type { Schedule } from "@/lib/api"
import { finishDate, formatFullDate } from "@/lib/dates"

const weekdayNames = [
  { value: 1, name: "Monday" },
  { value: 2, name: "Tuesday" },
  { value: 3, name: "Wednesday" },
  { value: 4, name: "Thursday" },
  { value: 5, name: "Friday" },
  { value: 6, name: "Saturday" },
  { value: 0, name: "Sunday" },
]

/** Chooses a start date and reading days, and shows when they finish. */
export function DatesForm({
  initial,
  readings,
  dateLabel = "Start date",
  minDate = "2000-01-01",
  submitLabel,
  failedMessage,
  onSubmit,
}: {
  initial: Schedule
  readings: number
  dateLabel?: string
  minDate?: string
  submitLabel: string
  failedMessage: string
  onSubmit: (schedule: Schedule) => Promise<void>
}) {
  const [startDate, setStartDate] = useState(initial.startDate)
  const [weekdays, setWeekdays] = useState(initial.weekdays)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const finish = finishDate(startDate, weekdays, readings)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setFailed(false)
    setPending(true)
    try {
      await onSubmit({ startDate, weekdays })
    } catch {
      setFailed(true)
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="mt-6">
      <label htmlFor="start-date" className="font-semibold">
        {dateLabel}
      </label>
      <input
        id="start-date"
        type="date"
        required
        min={minDate}
        max="2100-01-01"
        value={startDate}
        onChange={(event) => setStartDate(event.target.value)}
        className="mt-2 h-12.5 w-full rounded-[10px] border border-field bg-card px-3.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      />
      <fieldset className="mt-7">
        <legend className="font-semibold">Reading days</legend>
        <ToggleGroup
          multiple
          value={weekdays.map(String)}
          onValueChange={(days) => setWeekdays(days.map(Number))}
          className="mt-2 grid grid-cols-7 gap-1.5"
        >
          {weekdayNames.map(({ value, name }) => (
            <Toggle
              key={value}
              value={String(value)}
              aria-label={name}
              className="h-12 cursor-pointer rounded-[10px] border border-field bg-card font-medium text-[15px] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-pressed:border-navy data-pressed:bg-navy data-pressed:text-white"
            >
              {name.slice(0, 3)}
            </Toggle>
          ))}
        </ToggleGroup>
      </fieldset>
      <p className="mt-7 text-muted-foreground" aria-live="polite">
        {finish ? (
          <>
            You'll finish on{" "}
            <span className="block font-heading text-[32px] text-foreground leading-tight tracking-[-0.02em] md:text-4xl">
              {formatFullDate(finish)}
            </span>
          </>
        ) : (
          "Choose a start date and at least one reading day."
        )}
      </p>
      <Button
        type="submit"
        disabled={!finish || pending}
        className="mt-6 w-full"
      >
        {submitLabel}
      </Button>
      {failed && (
        <p role="alert" className="mt-4">
          {failedMessage}
        </p>
      )}
    </form>
  )
}
