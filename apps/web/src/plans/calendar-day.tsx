import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Lock, Users } from "lucide-react"
import { Link } from "react-router"
import { Button, buttonVariants } from "@/components/ui/button"
import { type PlanRunDay, undoFinishReading } from "@/lib/api"
import { formatDate } from "@/lib/dates"
import { forgetPlanRuns, planRunDaysQuery } from "@/lib/queries"
import { cn } from "@/lib/utils"

/** The reading of the day chosen in the calendar. */
export function CalendarDay({
  planRunId,
  date,
  isToday,
  day,
}: {
  planRunId: string
  date: string
  isToday: boolean
  /** Missing on a day without a reading. */
  day?: PlanRunDay
}) {
  return (
    <>
      <p className="text-muted-foreground">
        {isToday ? "Today" : formatDate(date)}
      </p>
      {day ? (
        <>
          <h2 className="mt-1 text-balance font-heading text-[40px] leading-[1.1] tracking-[-0.03em]">
            {day.references.join(", ")}
          </h2>
          {day.reflection && <Note {...day.reflection} />}
          <Link
            to={`/read/${planRunId}/${date}`}
            className={cn(
              buttonVariants({ variant: day.finished ? "outline" : "default" }),
              "mt-5 h-13 w-full",
              day.finished && "border-navy bg-card text-navy",
            )}
          >
            {day.finished ? "Open reading" : "Read"}
          </Link>
          {day.finished && <MarkAsNotRead planRunId={planRunId} date={date} />}
        </>
      ) : (
        <p className="mt-2 text-[17px]">There's no reading this day.</p>
      )}
    </>
  )
}

function Note({ body, visibility }: NonNullable<PlanRunDay["reflection"]>) {
  const Icon = visibility === "shared" ? Users : Lock
  return (
    <div className="mt-3.5 flex gap-2.5">
      <Icon
        role="img"
        aria-label={
          visibility === "shared"
            ? "Shared with others"
            : "Only you can read this"
        }
        className="mt-0.5 size-5 shrink-0 stroke-[1.75] text-muted-foreground"
      />
      <p className="line-clamp-4 min-w-0 whitespace-pre-wrap break-words">
        {body}
      </p>
    </div>
  )
}

function MarkAsNotRead({
  planRunId,
  date,
}: {
  planRunId: string
  date: string
}) {
  const queryClient = useQueryClient()
  const { mutate, isPending, isError } = useMutation({
    mutationFn: () => undoFinishReading(planRunId, date),
    onSuccess: () => {
      queryClient.setQueryData(
        planRunDaysQuery(planRunId).queryKey,
        (current) =>
          current && {
            ...current,
            days: current.days.map((day) =>
              day.date === date ? { ...day, finished: false } : day,
            ),
          },
      )
      forgetPlanRuns(queryClient)
    },
  })

  return (
    <>
      <Button
        variant="link"
        className="mt-1 h-11 w-full"
        disabled={isPending}
        focusableWhenDisabled
        onClick={() => mutate()}
      >
        Mark as not read
      </Button>
      {isError && (
        <p role="alert" className="mt-2">
          Couldn't mark it as not read. Please try again.
        </p>
      )}
    </>
  )
}
