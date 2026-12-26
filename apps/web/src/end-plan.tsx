import { Button } from "@/components/ui/button"
import { ConfirmButton } from "@/confirm-button"

export function EndPlan({ onEnd }: { onEnd: () => Promise<void> }) {
  return (
    <ConfirmButton
      trigger={
        <Button variant="outline" className="w-full border-field">
          End plan
        </Button>
      }
      title="End this plan?"
      description="It will leave your plans, and you won't be able to pick it up again."
      confirmLabel="End plan"
      cancelLabel="Keep plan"
      failedMessage="Couldn't end the plan. Please try again."
      onConfirm={onEnd}
    />
  )
}
