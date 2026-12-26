import { useQuery } from "@tanstack/react-query"
import { Link } from "react-router"
import { BackLink } from "@/components/back-link"
import { PageTitle } from "@/components/page-title"
import { buttonVariants } from "@/components/ui/button"
import type { ListedPlanRun } from "@/lib/api"
import { planRunsQuery } from "@/lib/queries"
import { useToday } from "@/lib/use-today"
import { cn } from "@/lib/utils"
import { describeNextReading } from "@/plans/next-reading"
import { PlanCover } from "@/plans/plan-cover"

/** Every plan someone is following, to read, edit or add to. */
export function YourPlansPage() {
  const today = useToday()
  const { data: runs, isLoadingError } = useQuery(planRunsQuery(today))

  return (
    <>
      <BackLink to="/">Home</BackLink>
      <PageTitle>Your plans</PageTitle>
      {isLoadingError && (
        <p role="alert" className="mt-5">
          Couldn't load your plans. Please try again.
        </p>
      )}
      {runs && (
        <>
          <ul className="mt-4 md:mt-9 md:grid md:grid-cols-3 md:gap-12">
            {runs.map((run) => (
              <PlanItem key={run.id} run={run} today={today} />
            ))}
          </ul>
          <Link
            to="/plans"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "mt-6 w-full border-navy text-navy md:mt-12 md:w-auto",
            )}
          >
            Add a plan
          </Link>
        </>
      )}
    </>
  )
}

const names = new Intl.ListFormat("en-GB")

function PlanItem({ run, today }: { run: ListedPlanRun; today: string }) {
  const reference = run.next?.references.join(", ")

  return (
    <li className="flex items-center gap-4.5 border-b py-3.5 md:block md:border-0 md:py-0">
      <PlanCover name={run.planName} className="w-18 md:w-44" />
      <div className="min-w-0 flex-1 md:mt-2">
        <h2 className="font-heading text-[25px] leading-tight tracking-[-0.02em] md:text-3xl">
          {run.planName}
        </h2>
        <p className="mt-1 text-muted-foreground">
          {describeNextReading(run, today)}
          {reference && `, ${reference}`}
        </p>
        {run.others.length > 0 && (
          <p className="mt-1 text-muted-foreground">
            With {names.format(run.others)}
          </p>
        )}
        {run.finishedToday && (
          <Link
            to={`/read/${run.id}`}
            className="mr-6 inline-flex min-h-11 items-center font-medium text-navy"
          >
            Back to {run.finishedToday.join(", ")}
          </Link>
        )}
        <Link
          to={`/calendar/${run.id}`}
          aria-label={`Calendar: ${run.planName}`}
          className="mr-6 inline-flex min-h-11 items-center font-medium text-navy"
        >
          Calendar
        </Link>
        <Link
          to={`/edit/${run.id}`}
          aria-label={`Edit plan: ${run.planName}`}
          className="mr-6 inline-flex min-h-11 items-center font-medium text-navy"
        >
          Edit plan
        </Link>
        {run.next && (
          <Link
            to={`/invite/${run.id}`}
            aria-label={`Invite others: ${run.planName}`}
            className="inline-flex min-h-11 items-center font-medium text-navy"
          >
            Invite others
          </Link>
        )}
      </div>
      {run.next?.date === today && (
        <Link
          to={`/read/${run.id}`}
          aria-label={`Read ${reference}`}
          className={cn(buttonVariants(), "px-5 md:mt-1 md:px-7")}
        >
          Read
        </Link>
      )}
    </li>
  )
}
