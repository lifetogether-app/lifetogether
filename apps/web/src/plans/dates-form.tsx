import { Toggle } from "@base-ui/react/toggle"
import { ToggleGroup } from "@base-ui/react/toggle-group"
import { type FormEvent, useState } from "react"
import { ErrorMessage } from "@/components/error-message"
import { TextField } from "@/components/text-field"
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
      <TextField
        label={dateLabel}
        type="date"
        required
        min={minDate}
        max="2100-01-01"
        value={startDate}
        onChange={(event) => setStartDate(event.target.value)}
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
              className="h-12 cursor-pointer rounded-[10px] border border-field bg-card font-medium text-[15px] outline-ring focus-visible:outline-3 focus-visible:outline-offset-2 data-pressed:border-navy data-pressed:bg-navy data-pressed:text-white"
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
            <span className="block heading-section text-foreground">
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
      {failed && <ErrorMessage>{failedMessage}</ErrorMessage>}
    </form>
  )
}
