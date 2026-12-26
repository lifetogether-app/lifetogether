import { useEffect, useState } from "react"
import { Link } from "react-router"
import { getPlans, type Plan } from "@/lib/api"
import { PageTitle } from "@/page-title"
import { PlanCover } from "@/plan-cover"

export function ChoosePlan() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    getPlans().then(setPlans, () => setFailed(true))
  }, [])

  return (
    <>
      <PageTitle>Choose a plan</PageTitle>
      {failed && (
        <p role="alert" className="mt-5">
          Couldn't load the plans. Please try again.
        </p>
      )}
      <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-7 md:mt-9 md:grid-cols-4 md:gap-12">
        {plans.map((plan) => (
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
