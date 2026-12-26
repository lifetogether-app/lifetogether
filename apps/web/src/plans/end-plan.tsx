import { ConfirmDialog } from "@/components/confirm-dialog"
import { Button } from "@/components/ui/button"

const endPlan = {
  action: "End plan",
  title: "End this plan?",
  description:
    "It will leave your plans, and you won't be able to pick it up again.",
  failedMessage: "Couldn't end the plan. Please try again.",
}

const leavePlan = {
  action: "Leave plan",
  title: "Leave this plan?",
  description:
    "The others will carry on reading. You'll need an invite link to join again.",
  failedMessage: "Couldn't leave the plan. Please try again.",
}

export function EndPlan({
  hasOthers,
  onEnd,
}: {
  hasOthers: boolean
  onEnd: () => Promise<void>
}) {
  const { action, ...wording } = hasOthers ? leavePlan : endPlan
  return (
    <ConfirmDialog
      {...wording}
      trigger={
        <Button variant="outline" className="w-full border-field">
          {action}
        </Button>
      }
      confirmLabel={action}
      cancelLabel="Keep plan"
      onConfirm={onEnd}
    />
  )
}
