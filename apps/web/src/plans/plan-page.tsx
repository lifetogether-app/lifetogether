import { useQuery } from "@tanstack/react-query"
import { Link, useParams } from "react-router"
import { BackLink } from "@/components/back-link"
import { Card } from "@/components/card"
import { LoadError } from "@/components/load-error"
import { Loading } from "@/components/loading"
import { PageTitle } from "@/components/page-title"
import { buttonVariants } from "@/components/ui/button"
import type { PlanDetails } from "@/lib/api"
import { planQuery } from "@/lib/queries"
import { cn } from "@/lib/utils"
import { PlanCover } from "@/plans/plan-cover"

export function PlanPage() {
  const { id = "" } = useParams()
  const {
    data: plan,
    isPending,
    isLoadingError,
    refetch,
  } = useQuery(planQuery(id))

  return (
    <>
      <BackLink to="/plans">Plans</BackLink>
      {isPending && <Loading />}
      {isLoadingError && (
        <LoadError onRetry={refetch}>Couldn't load this plan.</LoadError>
      )}
      {plan && <Details {...plan} />}
    </>
  )
}

function Details({ id, name, days, description, sections }: PlanDetails) {
  return (
    <article className="mt-3 grid grid-cols-[auto_1fr] items-end gap-x-5 gap-y-6 md:mt-6 md:grid-rows-[auto_1fr] md:items-start md:gap-x-16">
      <div className="md:row-span-2">
        <PlanCover name={name} className="w-29 md:w-60" />
      </div>
      <div className="md:col-start-2">
        <PageTitle>{name}</PageTitle>
        <p className="mt-2 text-muted-foreground">{days} readings</p>
      </div>
      <div className="col-span-2 md:col-span-1 md:col-start-2">
        <p className="max-w-xl text-[17px] leading-relaxed">{description}</p>
        <Link
          to={`/plans/${id}/start`}
          className={cn(buttonVariants(), "mt-6 w-full md:w-auto")}
        >
          Start plan
        </Link>
        <h2 className="mt-8 mb-3 font-semibold">What you'll read</h2>
        <Card className="py-0.5">
          <ul className="divide-y">
            {sections.map(({ name, chapters }) => (
              <li key={name} className="flex justify-between gap-4 px-2 py-3.5">
                {name}
                <span className="text-muted-foreground tabular-nums">
                  {chapters} {chapters === 1 ? "chapter" : "chapters"}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </article>
  )
}
