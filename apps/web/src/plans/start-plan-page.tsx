import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate, useParams } from "react-router"
import { BackLink } from "@/components/back-link"
import { LoadError } from "@/components/load-error"
import { Loading } from "@/components/loading"
import { startPlan } from "@/lib/api"
import { localDate } from "@/lib/dates"
import { forgetPlanRuns, planQuery } from "@/lib/queries"
import { DatesForm } from "@/plans/dates-form"
import { PlanFormLayout } from "@/plans/plan-form-layout"

/** Where someone chooses when to read a plan, and starts it. */
export function StartPlanPage() {
  const { id = "" } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: plan, isLoadingError, refetch } = useQuery(planQuery(id))

  if (isLoadingError) {
    return (
      <>
        <BackLink to="/plans">Plans</BackLink>
        <LoadError onRetry={refetch}>Couldn't load this plan.</LoadError>
      </>
    )
  }
  if (!plan) return <Loading />
  return (
    <>
      <BackLink to={`/plans/${plan.id}`}>{plan.name}</BackLink>
      <PlanFormLayout title="Choose your dates" planName={plan.name}>
        <DatesForm
          initial={{ startDate: localDate(), weekdays: [1, 2, 3, 4, 5] }}
          readings={plan.days}
          submitLabel="Start plan"
          failedMessage="Couldn't start the plan. Please try again."
          onSubmit={async (schedule) => {
            await startPlan({ planId: plan.id, ...schedule })
            forgetPlanRuns(queryClient)
            navigate("/")
          }}
        />
      </PlanFormLayout>
    </>
  )
}
