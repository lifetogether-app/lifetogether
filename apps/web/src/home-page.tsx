import { useQuery } from "@tanstack/react-query"
import { Link } from "react-router"
import { PageBody } from "@/components/page-body"
import { buttonVariants } from "@/components/ui/button"
import type { ListedPlanRun } from "@/lib/api"
import { planRunsQuery } from "@/lib/queries"
import { useToday } from "@/lib/use-today"
import { cn } from "@/lib/utils"
import { ChoosePlan } from "@/plans/choose-plan"
import { describeNextReading } from "@/plans/next-reading"
import { PlanCover } from "@/plans/plan-cover"

/** Opens on one reading, however many plans someone has. */
export function HomePage() {
  const today = useToday()
  const { data: runs, isLoadingError } = useQuery(planRunsQuery(today))

  if (isLoadingError) {
    return (
      <PageBody>
        <p role="alert">Couldn't load your plans. Please try again.</p>
      </PageBody>
    )
  }
  if (!runs) return null

  const run = soonest(runs)
  if (!run) {
    return (
      <PageBody>
        <ChoosePlan />
      </PageBody>
    )
  }
  return <NextReading run={run} today={today} />
}

/** The plan to read next. Of several on the same day, the newest. */
function soonest(runs: ListedPlanRun[]) {
  const [first] = runs
    .filter(({ next }) => next)
    .sort((a, b) => (a.next?.date ?? "").localeCompare(b.next?.date ?? ""))
  return first ?? runs[0]
}

function NextReading({ run, today }: { run: ListedPlanRun; today: string }) {
  const isToday = run.next?.date === today
  const title = run.next?.references.join(", ") ?? run.planName

  return (
    // On wide screens the two halves reach up behind the top bar.
    <main className="flex min-h-[calc(100dvh-3.75rem)] flex-col md:-mt-18 md:min-h-dvh md:flex-row-reverse">
      <div className="flex grow items-center justify-center px-6 pt-2 md:w-1/2 md:grow-0 md:py-24">
        <PlanCover
          name={run.planName}
          className="-mb-6 w-[clamp(7rem,calc((100dvh-23rem)*0.55),16.5rem)] md:mb-0 md:w-[min(40dvh,34vw,24rem)]"
        />
      </div>
      <div className="flex flex-col justify-center bg-card px-6 pt-14 pb-6 md:w-1/2 md:py-24 md:pl-[max(1.5rem,calc(50vw-30.5rem))]">
        <p className="text-muted-foreground md:text-lg">
          {describeNextReading(run, today)}
        </p>
        <h1
          className={cn(
            "mt-1 text-balance font-heading leading-none tracking-[-0.035em]",
            // The smaller size keeps "1 Thessalonians 5" on one line.
            title.length > 13
              ? "text-[clamp(2.25rem,11.5vw,2.8rem)] md:text-[clamp(2.75rem,4.4vw,3.6rem)]"
              : "text-[clamp(2.75rem,14.3vw,3.5rem)] md:text-[clamp(3.5rem,6.4vw,5.25rem)]",
          )}
        >
          {title}
        </h1>
        <div className="mt-6 md:mt-9 md:flex md:items-center md:gap-7">
          {isToday && (
            <Link
              to={`/read/${run.id}`}
              className={cn(buttonVariants(), "h-14 w-full md:w-48")}
            >
              Read
            </Link>
          )}
          {run.finishedToday && (
            <Link
              to={`/read/${run.id}`}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-14 w-full border-navy bg-card text-navy md:w-auto",
              )}
            >
              Back to {run.finishedToday.join(", ")}
            </Link>
          )}
          <div className="mt-2 grid grid-cols-2 md:mt-0 md:flex md:gap-7">
            <Link
              to={`/calendar/${run.id}`}
              className="flex min-h-11 items-center justify-center font-medium text-navy"
            >
              Calendar
            </Link>
            <Link
              to="/your-plans"
              className="flex min-h-11 items-center justify-center font-medium text-navy"
            >
              Your plans
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
