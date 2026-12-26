import { useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router"
import { BackLink } from "@/back-link"
import { DatesForm } from "@/dates-form"
import { getPlan, type PlanDetails, startPlan } from "@/lib/api"
import { localDate } from "@/lib/dates"
import { PageTitle } from "@/page-title"

/** Where someone chooses when to read a plan, and starts it. */
export function StartPlan() {
  const { id = "" } = useParams()
  const navigate = useNavigate()
  const [plan, setPlan] = useState<PlanDetails>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    getPlan(id).then(setPlan, () => setFailed(true))
  }, [id])

  if (failed) {
    return <p role="alert">Couldn't load this plan. Please try again.</p>
  }
  if (!plan) return null
  return (
    <div className="mx-auto max-w-120">
      <BackLink to={`/plans/${plan.id}`}>{plan.name}</BackLink>
      <div className="mt-2">
        <PageTitle>Choose your dates</PageTitle>
      </div>
      <DatesForm
        initial={{ startDate: localDate(), weekdays: [1, 2, 3, 4, 5] }}
        readings={plan.days}
        submitLabel="Start plan"
        failedMessage="Couldn't start the plan. Please try again."
        onSubmit={async (schedule) => {
          await startPlan({ planId: plan.id, ...schedule })
          navigate("/")
        }}
      />
    </div>
  )
}
