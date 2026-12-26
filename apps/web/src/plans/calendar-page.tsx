import { useQuery } from "@tanstack/react-query"
import { useNavigate, useParams } from "react-router"
import { BackLink } from "@/components/back-link"
import { LoadError } from "@/components/load-error"
import { Loading } from "@/components/loading"
import { PageTitle } from "@/components/page-title"
import type { PlanRunDay } from "@/lib/api"
import { isDate } from "@/lib/dates"
import { planRunDaysQuery } from "@/lib/queries"
import { useToday } from "@/lib/use-today"
import { Calendar } from "@/plans/calendar"
import { CalendarDay } from "@/plans/calendar-day"

/** Someone's own calendar for one plan, which leads to the reading of any day. */
export function CalendarPage() {
  const { id = "", date = "" } = useParams()
  const today = useToday()
  const navigate = useNavigate()
  const {
    data: calendar,
    isPending,
    isLoadingError,
    refetch,
  } = useQuery(planRunDaysQuery(id))
  const selected = isDate(date) ? date : openingDate(calendar?.days, today)

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-3.75rem)] max-w-5xl flex-col md:block md:min-h-0 md:px-6 md:py-14">
      <div className="px-6 pt-3 md:px-0 md:pt-0">
        <BackLink to="/">Home</BackLink>
        <PageTitle>Calendar</PageTitle>
        {calendar && (
          <p className="mt-1 text-muted-foreground md:text-lg">
            {calendar.planName}
          </p>
        )}
        {isPending && <Loading />}
        {isLoadingError && (
          <LoadError onRetry={refetch}>Couldn't load the calendar.</LoadError>
        )}
      </div>
      {calendar && (
        <div className="flex grow flex-col md:mt-8 md:grid md:grid-cols-[30rem_minmax(0,1fr)] md:items-start md:gap-16">
          <div className="px-6 pt-2 pb-5 md:p-0">
            <Calendar
              days={calendar.days}
              today={today}
              selected={selected}
              // In the address, so that coming back from a reading keeps it.
              onSelect={(date) =>
                navigate(`/calendar/${id}/${date}`, { replace: true })
              }
            />
          </div>
          <section
            aria-live="polite"
            className="grow bg-card px-6 pt-6 pb-8 md:rounded-card md:p-8 md:shadow-card"
          >
            <CalendarDay
              key={selected}
              planRunId={id}
              date={selected}
              isToday={selected === today}
              day={calendar.days.find(({ date }) => date === selected)}
            />
          </section>
        </div>
      )}
    </main>
  )
}

/** Today, or the reading nearest to it on a day without one. */
function openingDate(days: PlanRunDay[] = [], today: string) {
  const next = days.find(({ date }) => date >= today) ?? days.at(-1)
  return next?.date ?? today
}
