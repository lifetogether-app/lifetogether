import { useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router"
import { BackLink } from "@/back-link"
import { DatesForm } from "@/dates-form"
import { EndPlan } from "@/end-plan"
import {
  changePlanRunDates,
  endPlanRun,
  getPlanRun,
  type PlanRunDetails,
} from "@/lib/api"
import { useToday } from "@/lib/use-today"
import { PageTitle } from "@/page-title"

/** Where someone moves the rest of a plan to other dates. */
export function EditPlan() {
  const { id = "" } = useParams()
  const today = useToday()
  const [run, setRun] = useState<PlanRunDetails>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
    setRun(undefined)
    getPlanRun(id, today).then(setRun, () => setFailed(true))
  }, [id, today])

  return (
    <div className="mx-auto max-w-120">
      <BackLink to="/your-plans">Your plans</BackLink>
      <div className="mt-2">
        <PageTitle>Edit plan</PageTitle>
      </div>
      {failed && (
        <p role="alert" className="mt-4">
          Couldn't load this plan. Please try again.
        </p>
      )}
      {run && <Changes run={run} today={today} />}
    </div>
  )
}

function Changes({ run, today }: { run: PlanRunDetails; today: string }) {
  const navigate = useNavigate()
  const { id, planName, hasStarted, next, readingsLeft, weekdays } = run

  return (
    <>
      <p className="mt-2 text-muted-foreground">{planName}</p>
      {next ? (
        <>
          <p className="mt-4">
            {hasStarted ? "You'll carry on from " : "You'll begin with "}
            <span className="font-medium">{next.references.join(", ")}</span>.
          </p>
          <DatesForm
            initial={{ startDate: next.date, weekdays }}
            readings={readingsLeft}
            dateLabel={hasStarted ? "Continue from" : "Start date"}
            minDate={today}
            submitLabel="Save changes"
            failedMessage="Couldn't save your changes. Please try again."
            onSubmit={async (schedule) => {
              await changePlanRunDates(id, { today, ...schedule })
              navigate("/")
            }}
          />
        </>
      ) : (
        <p className="mt-4">You've reached the end of this plan.</p>
      )}
      <div className="mt-10 border-t pt-6">
        <EndPlan
          onEnd={async () => {
            await endPlanRun(id)
            navigate("/")
          }}
        />
      </div>
    </>
  )
}
