import { Link } from "react-router"
import { BackLink } from "@/components/back-link"
import { InviteLink } from "@/components/invite-link"
import { PageTitle } from "@/components/page-title"
import { createAppInvite } from "@/lib/api"

/** Where someone gets a link to the app itself, rather than to a plan. */
export function InviteFriendPage() {
  return (
    <div className="max-w-130">
      <BackLink to="/">Home</BackLink>
      <PageTitle>Invite a friend</PageTitle>
      <p className="mt-4">
        Send a link to someone who'd like to use LifeTogether. They'll choose
        their own plan.
      </p>
      <p className="mt-3 text-muted-foreground">
        Want to read the same plan together? Invite them from{" "}
        <Link
          to="/your-plans"
          className="text-navy underline underline-offset-4"
        >
          Your plans
        </Link>
        .
      </p>
      <InviteLink create={createAppInvite} />
    </div>
  )
}
