import { useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router"
import { Button } from "@/components/ui/button"
import { type ApiError, acceptInvite, getInvite, type Invite } from "@/lib/api"
import { PageTitle } from "@/page-title"
import { PlanCover } from "@/plan-cover"
import { SignInButton } from "@/sign-in-button"

const expired = "This link has expired. Ask for a new one."

/** Where an invite link leads, whether or not someone is signed in. */
export function JoinPage({ signedIn }: { signedIn: boolean }) {
  const { code = "" } = useParams()
  const [invite, setInvite] = useState<Invite>()
  const [problem, setProblem] = useState<string>()

  useEffect(() => {
    getInvite(code).then(setInvite, ({ status }: ApiError) =>
      setProblem(
        status === 404
          ? expired
          : "Couldn't load this invite. Please try again.",
      ),
    )
  }, [code])

  if (problem) return <p role="alert">{problem}</p>
  if (!invite) return null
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
  const [pending, setPending] = useState(false)
  const [problem, setProblem] = useState<string>()

  async function join() {
    setProblem(undefined)
    setPending(true)
    try {
      await acceptInvite(code)
      navigate("/")
    } catch (error) {
      const { status } = error as ApiError
      setProblem(
        status === 404
          ? expired
          : status === 409
            ? "You've left this plan, so you can't join it again."
            : "Couldn't join the plan. Please try again.",
      )
      setPending(false)
    }
  }

  return (
    <>
      <Button className="mt-8 w-full md:w-48" disabled={pending} onClick={join}>
        Join
      </Button>
      {problem && (
        <p role="alert" className="mt-4">
          {problem}
        </p>
      )}
    </>
  )
}
