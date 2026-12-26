import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useNavigate, useParams } from "react-router"
import { SignInButton } from "@/account/sign-in-button"
import { ErrorMessage } from "@/components/error-message"
import { LoadError } from "@/components/load-error"
import { Loading } from "@/components/loading"
import { PageTitle } from "@/components/page-title"
import { Button } from "@/components/ui/button"
import { type ApiError, acceptInvite } from "@/lib/api"
import { forgetPlanRuns, inviteQuery } from "@/lib/queries"
import { PlanCover } from "@/plans/plan-cover"

const expired = "This link has expired. Ask for a new one."

/** Where an invite link leads, whether or not someone is signed in. */
export function JoinPage({ signedIn }: { signedIn: boolean }) {
  const { code = "" } = useParams()
  const {
    data: invite,
    isLoadingError,
    refetch,
    error,
  } = useQuery(inviteQuery(code))

  if (isLoadingError) {
    if (error.status === 404) return <ErrorMessage>{expired}</ErrorMessage>
    return <LoadError onRetry={refetch}>Couldn't load this invite.</LoadError>
  }
  if (!invite) return <Loading />
  return (
    <div className="md:flex md:items-center md:gap-16">
      <PlanCover name={invite.planName} className="w-36 md:w-60" />
      <div className="mt-6 md:mt-0">
        <p className="text-muted-foreground md:text-lg">
          {invite.invitedBy} invited you to read
        </p>
        <PageTitle>{invite.planName}</PageTitle>
        <p className="mt-3">You'll read together on the same dates.</p>
        {signedIn ? (
          <Join code={code} />
        ) : (
          <SignInButton returnTo={`/join/${encodeURIComponent(code)}`} />
        )}
      </div>
    </div>
  )
}

function Join({ code }: { code: string }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [pending, setPending] = useState(false)
  const [problem, setProblem] = useState<string>()

  async function join() {
    setProblem(undefined)
    setPending(true)
    try {
      await acceptInvite(code)
      forgetPlanRuns(queryClient)
      navigate("/")
    } catch (error) {
      const { status } = error as ApiError
      setProblem(
        status === 404 ? expired : "Couldn't join the plan. Please try again.",
      )
      setPending(false)
    }
  }

  return (
    <>
      <Button className="mt-8 w-full md:w-48" disabled={pending} onClick={join}>
        Join
      </Button>
      {problem && <ErrorMessage>{problem}</ErrorMessage>}
    </>
  )
}
