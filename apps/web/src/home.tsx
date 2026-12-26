import { useEffect, useState } from "react"
import { Link } from "react-router"
import { ChoosePlan } from "@/choose-plan"
import { buttonVariants } from "@/components/ui/button"
import { getPlanRuns, type PlanRun } from "@/lib/api"
import { formatDate } from "@/lib/dates"
import { useToday } from "@/lib/use-today"
import { cn } from "@/lib/utils"
import { PageTitle } from "@/page-title"
import { PlanCover } from "@/plan-cover"

export function Home() {
  const today = useToday()
  const [runs, setRuns] = useState<PlanRun[]>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
    getPlanRuns(today).then(setRuns, () => setFailed(true))
  }, [today])

  if (failed) {
    return <p role="alert">Couldn't load your plans. Please try again.</p>
  }
  if (!runs) return null
  if (runs.length === 0) return <ChoosePlan />

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <PageTitle>Your plans</PageTitle>
        <Link
          to="/plans"
          className="inline-flex min-h-11 items-center gap-2 font-medium text-navy"
        >
          <PlusIcon />
          Add a plan
        </Link>
      </div>
      <ul className="mt-5 grid gap-4 md:mt-7">
        {runs.map((run) => (
          <li
            key={run.id}
            className="flex flex-wrap gap-4.5 rounded-[14px] bg-card p-4.5 md:items-center md:gap-7 md:p-7"
          >
            <PlanCover name={run.planName} className="w-23 md:w-33" />
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold">{run.planName}</h2>
              <p className="mt-2.5 text-muted-foreground md:mt-4">
                {describe(run, today)}
              </p>
              <p className="font-heading text-[30px] leading-tight tracking-[-0.02em] md:text-[40px]">
                {run.next?.references.join(", ")}
              </p>
              <Link
                to={`/edit/${run.id}`}
                aria-label={`Edit plan: ${run.planName}`}
                className="mt-1 inline-flex min-h-11 items-center font-medium text-navy underline underline-offset-4"
              >
                Edit plan
              </Link>
            </div>
            {run.next?.date === today && (
              <Link
                to={`/read/${run.id}`}
                className={cn(buttonVariants(), "w-full md:w-auto")}
              >
                Read
              </Link>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}

function describe({ next, hasStarted }: PlanRun, today: string) {
  if (!next) return "You've reached the end of this plan."
  if (next.date === today) return "Today"
  return `${hasStarted ? "Next reading" : "Starts"} ${formatDate(next.date)}`
}

function PlusIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="size-5 stroke-[1.7] stroke-current"
      strokeLinecap="round"
    >
      <path d="M10 4v12M4 10h12" />
    </svg>
  )
}
