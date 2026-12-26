import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate, useParams } from "react-router"
import { BackLink } from "@/components/back-link"
import { LoadError } from "@/components/load-error"
import { Loading } from "@/components/loading"
import { changePlanRunDates, endPlanRun, type PlanRunDetails } from "@/lib/api"
import { forgetPlanRuns, planRunQuery } from "@/lib/queries"
import { useToday } from "@/lib/use-today"
import { DatesForm } from "@/plans/dates-form"
import { EndPlan } from "@/plans/end-plan"
import { PlanFormLayout } from "@/plans/plan-form-layout"

/** Where someone reschedules the rest of a plan. */
export function EditPlanPage() {
  const { id = "" } = useParams()
  const today = useToday()
  const {
    data: run,
    isPending,
    isLoadingError,
    refetch,
  } = useQuery(planRunQuery(id, today))

  return (
    <>
      <BackLink to="/your-plans">Your plans</BackLink>
      <PlanFormLayout title="Edit plan" planName={run?.planName}>
        {isPending && <Loading />}
        {isLoadingError && (
          <LoadError onRetry={refetch}>Couldn't load this plan.</LoadError>
        )}
        {run && <Changes run={run} today={today} />}
      </PlanFormLayout>
    </>
  )
}

function Changes({ run, today }: { run: PlanRunDetails; today: string }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { id, planName, hasStarted, next, readingsToReschedule, weekdays } = run

  return (
    <>
      <p className="mt-2 text-muted-foreground">{planName}</p>
      {next && !run.canChangeDates && (
        <p className="mt-4">
          {run.startedBy
            ? `Only ${run.startedBy} can change the dates, because it reschedules everyone's readings.`
            : "The person who started this plan has left, so its dates can't be changed."}
        </p>
      )}
      {next && run.canChangeDates && (
        <>
          <p className="mt-4">
            {hasStarted ? "You'll carry on from " : "You'll begin with "}
            <span className="font-medium">{next.references.join(", ")}</span>.
            {run.others.length > 0 &&
              " The dates will change for everyone reading with you."}
          </p>
          <DatesForm
            initial={{ startDate: next.date, weekdays }}
            readings={readingsToReschedule}
            dateLabel={hasStarted ? "Continue from" : "Start date"}
            minDate={run.earliestDate}
            submitLabel="Save changes"
            failedMessage="Couldn't save your changes. Please try again."
            onSubmit={async (schedule) => {
              await changePlanRunDates(id, { today, ...schedule })
              forgetPlanRuns(queryClient)
              navigate("/")
            }}
          />
        </>
      )}
      {!next && <p className="mt-4">You've reached the end of this plan.</p>}
      <div className="mt-10 border-t pt-6">
        <EndPlan
          hasOthers={run.others.length > 0}
          onEnd={async () => {
            await endPlanRun(id)
            forgetPlanRuns(queryClient)
            navigate("/")
          }}
        />
      </div>
    </>
  )
}
