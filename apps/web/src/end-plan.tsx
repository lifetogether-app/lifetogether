import { AlertDialog } from "@base-ui/react/alert-dialog"
import { useState } from "react"
import { Button } from "@/components/ui/button"

/** Ends a plan, after asking whether that is really wanted. */
export function EndPlan({ onEnd }: { onEnd: () => Promise<void> }) {
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  async function end() {
    setFailed(false)
    setPending(true)
    try {
      await onEnd()
    } catch {
      setFailed(true)
      setPending(false)
    }
  }

  return (
    <AlertDialog.Root onOpenChange={() => setFailed(false)}>
      <AlertDialog.Trigger
        render={<Button variant="outline" className="w-full border-field" />}
      >
        End plan
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 bg-foreground/40" />
        <AlertDialog.Popup className="fixed top-1/2 left-1/2 w-[calc(100%-3rem)] max-w-100 -translate-x-1/2 -translate-y-1/2 rounded-[14px] bg-popover p-6 shadow-lg outline-none">
          <AlertDialog.Title className="font-heading text-[28px] leading-tight tracking-[-0.02em]">
            End this plan?
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-3">
            It will leave your plans, and you won't be able to pick it up again.
          </AlertDialog.Description>
          {failed && (
            <p role="alert" className="mt-4">
              Couldn't end the plan. Please try again.
            </p>
          )}
          <div className="mt-6 grid gap-3">
            <Button onClick={end} disabled={pending} focusableWhenDisabled>
              End plan
            </Button>
            <AlertDialog.Close
              render={<Button variant="outline" className="border-field" />}
            >
              Keep plan
            </AlertDialog.Close>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
