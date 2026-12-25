import { useEffect, useState } from "react"
import { Link } from "react-router"
import { getPlans, type Plan } from "@/lib/api"
import { PlanCover } from "@/plan-cover"

export function Home() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    getPlans().then(setPlans, () => setFailed(true))
  }, [])

  return (
    <>
      <h1 className="font-heading text-[34px] leading-tight tracking-[-0.025em] md:text-5xl">
        Choose a plan
      </h1>
      {failed && (
        <p role="alert" className="mt-5">
          Couldn't load the plans. Please try again.
        </p>
      )}
      <ul className="mt-5 grid gap-4 md:mt-7">
        {plans.map((plan) => (
          <li key={plan.id}>
            <Link
              to={`/plans/${plan.id}`}
              className="flex gap-4.5 rounded-[14px] bg-card p-4.5 md:items-center md:gap-7 md:p-7"
            >
              <PlanCover name={plan.name} />
              <div>
                <h2 className="font-heading text-[25px] leading-tight tracking-[-0.02em] md:text-[34px]">
                  {plan.name}
                </h2>
                <p className="mt-2 text-muted-foreground">
                  {plan.days} readings
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
