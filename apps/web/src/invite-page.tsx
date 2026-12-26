import { useEffect, useState } from "react"
import { useParams } from "react-router"
import { BackLink } from "@/back-link"
import { Button } from "@/components/ui/button"
import { createInvite, getPlanRun, type PlanRunDetails } from "@/lib/api"
import { useToday } from "@/lib/use-today"
import { PlanFormPage } from "@/plan-form-page"

/** Where someone gets a link to send to the people they want to read with. */
export function InvitePage() {
  const { id = "" } = useParams()
  const today = useToday()
  const [run, setRun] = useState<PlanRunDetails>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
    getPlanRun(id, today).then(setRun, () => setFailed(true))
  }, [id, today])

  return (
    <>
      <BackLink to="/your-plans">Your plans</BackLink>
      <PlanFormPage title="Invite others" planName={run?.planName}>
        {failed && (
          <p role="alert" className="mt-4">
            Couldn't load this plan. Please try again.
          </p>
        )}
        {run && !failed && (
          <>
            <p className="mt-2 text-muted-foreground">{run.planName}</p>
            <p className="mt-4">
              Send a link to the people you'd like to read with. You'll all read
              on the same dates.
            </p>
            <InviteLink planRunId={id} />
          </>
        )}
      </PlanFormPage>
    </>
  )
}

function InviteLink({ planRunId }: { planRunId: string }) {
  const [link, setLink] = useState<string>()
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<string>()

  async function create() {
    setMessage(undefined)
    setPending(true)
    try {
      const { code } = await createInvite(planRunId)
      setLink(`${window.location.origin}/join/${code}`)
    } catch {
      setMessage("Couldn't make a link. Please try again.")
    }
    setPending(false)
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setMessage("Link copied.")
    } catch {
      setMessage("Couldn't copy the link. You can select it and copy it.")
    }
  }

  return (
    <>
      {link ? (
        <>
          <input
            aria-label="Invite link"
            readOnly
            value={link}
            onFocus={(event) => event.target.select()}
            className="mt-6 h-12.5 w-full rounded-[10px] border border-field bg-card px-3.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          <div className="mt-3 flex gap-3">
            {/* Only some browsers can open the device's own share menu. */}
            {"share" in navigator && (
              <Button
                className="grow"
                onClick={() =>
                  // Closing the menu without sharing is reported as an error.
                  navigator.share({ url: link }).catch(() => {})
                }
              >
                Share
              </Button>
            )}
            <Button
              variant="outline"
              className="grow border-navy text-navy"
              onClick={() => copy(link)}
            >
              Copy link
            </Button>
          </div>
          <p className="mt-4 text-muted-foreground">
            Anyone with this link can join for the next 7 days.
          </p>
        </>
      ) : (
        <Button className="mt-6 w-full" disabled={pending} onClick={create}>
          Get a link
        </Button>
      )}
      <p role="status" className="mt-4">
        {message}
      </p>
    </>
  )
}
