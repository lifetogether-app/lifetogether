import { useQuery } from "@tanstack/react-query"
import { useParams } from "react-router"
import { BackLink } from "@/components/back-link"
import { InviteLink } from "@/components/invite-link"
import { LoadError } from "@/components/load-error"
import { Loading } from "@/components/loading"
import { createInvite } from "@/lib/api"
import { planRunQuery } from "@/lib/queries"
import { useToday } from "@/lib/use-today"
import { PlanFormLayout } from "@/plans/plan-form-layout"

/** Where someone gets a link to send to the people they want to read with. */
export function InvitePage() {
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
      <PlanFormLayout title="Invite others" planName={run?.planName}>
        {isPending && <Loading />}
        {isLoadingError && (
          <LoadError onRetry={refetch}>Couldn't load this plan.</LoadError>
        )}
        {run && (
          <>
            <p className="mt-2 text-muted-foreground">{run.planName}</p>
            <p className="mt-4">
              Send a link to the people you'd like to read with. You'll all read
              on the same dates.
            </p>
            <InviteLink create={() => createInvite(id)} />
          </>
        )}
      </PlanFormLayout>
    </>
  )
}
