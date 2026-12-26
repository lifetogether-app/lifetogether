import { useQuery } from "@tanstack/react-query"
import { Link } from "react-router"
import { LoadError } from "@/components/load-error"
import { Loading } from "@/components/loading"
import { PageTitle } from "@/components/page-title"
import { plansQuery } from "@/lib/queries"
import { PlanCover } from "@/plans/plan-cover"

export function ChoosePlan() {
  const {
    data: plans,
    isPending,
    isLoadingError,
    refetch,
  } = useQuery(plansQuery)

  return (
    <>
      <PageTitle>Choose a plan</PageTitle>
      {isPending && <Loading />}
      {isLoadingError && (
        <LoadError onRetry={refetch}>Couldn't load the plans.</LoadError>
      )}
      <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-7 md:mt-9 md:grid-cols-4 md:gap-12">
        {plans?.map((plan) => (
          <li key={plan.id}>
            <Link to={`/plans/${plan.id}`} className="block">
              <PlanCover name={plan.name} />
              {/* The name can already be seen on the cover. */}
              <h2 className="sr-only">{plan.name}</h2>
              <p className="mt-2 font-medium md:text-lg">
                {plan.days} readings
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
