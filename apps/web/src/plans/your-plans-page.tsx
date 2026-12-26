import { useQuery } from "@tanstack/react-query"
import { CalendarDays, type LucideIcon, Pencil, UserPlus } from "lucide-react"
import { Link, type LinkProps } from "react-router"
import { BackLink } from "@/components/back-link"
import { Card } from "@/components/card"
import { LoadError } from "@/components/load-error"
import { Loading } from "@/components/loading"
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
  const {
    data: runs,
    isPending,
    isLoadingError,
    refetch,
  } = useQuery(planRunsQuery(today))

  return (
    <>
      <BackLink to="/">Home</BackLink>
      <PageTitle>Your plans</PageTitle>
      {isPending && <Loading />}
      {isLoadingError && (
        <LoadError onRetry={refetch}>Couldn't load your plans.</LoadError>
      )}
      {runs && (
        <>
          <ul className="mt-5 grid gap-4 md:mt-9 md:grid-cols-2 md:gap-6">
            {runs.map((run) => (
              <PlanItem key={run.id} run={run} today={today} />
            ))}
          </ul>
          <Link
            to="/plans"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "mt-6 w-full md:mt-9 md:w-auto",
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
    <li>
      <Card className="flex h-full flex-col gap-2">
        <div className="mb-2 flex grow items-center gap-4 px-1 pt-1">
          <PlanCover name={run.planName} className="w-19 md:w-28" />
          <div className="min-w-0">
            <h2 className="text-balance heading-section">{run.planName}</h2>
            <p className="mt-1 text-balance text-muted-foreground">
              {describeNextReading(run, today)}
              {reference && `, ${reference}`}
            </p>
            {run.others.length > 0 && (
              <p className="text-muted-foreground">
                With {names.format(run.others)}
              </p>
            )}
          </div>
        </div>
        {run.next?.date === today && (
          <Link
            to={`/read/${run.id}`}
            aria-label={`Read ${reference}`}
            className={buttonVariants()}
          >
            Read
          </Link>
        )}
        {run.finishedToday && (
          <Link
            to={`/read/${run.id}`}
            className={buttonVariants({ variant: "outline" })}
          >
            Back to {run.finishedToday.join(", ")}
          </Link>
        )}
        <div className="grid auto-cols-fr grid-flow-col gap-2">
          <Tile
            to={`/calendar/${run.id}`}
            icon={CalendarDays}
            aria-label={`Calendar: ${run.planName}`}
          >
            Calendar
          </Tile>
          {run.next && (
            <Tile
              to={`/invite/${run.id}`}
              icon={UserPlus}
              aria-label={`Invite others: ${run.planName}`}
            >
              Invite
            </Tile>
          )}
          <Tile
            to={`/edit/${run.id}`}
            icon={Pencil}
            aria-label={`Edit plan: ${run.planName}`}
          >
            Edit
          </Tile>
        </div>
      </Card>
    </li>
  )
}

function Tile({
  icon: Icon,
  children,
  ...props
}: LinkProps & { icon: LucideIcon }) {
  return (
    <Link
      className="flex min-h-17 flex-col items-center justify-center gap-1 rounded-[10px] bg-primary/7 font-medium text-[15px] text-primary outline-ring transition-colors hover:bg-primary/12 focus-visible:outline-3 focus-visible:outline-offset-2"
      {...props}
    >
      <Icon className="size-5.5 stroke-[1.75]" />
      {children}
    </Link>
  )
}
