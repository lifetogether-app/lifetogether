import { AlertDialog } from "@base-ui/react/alert-dialog"
import { useState } from "react"
import { Button } from "@/components/ui/button"

/** Asks whether something is really wanted before doing it. */
export function ConfirmDialog({
  trigger,
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel,
  destructive = false,
  failedMessage,
  onConfirm,
}: {
  /** The button that opens it. Without one, use `open` and `onOpenChange`. */
  trigger?: React.ReactElement
  open?: boolean
  onOpenChange?: (open: boolean) => void
  title: string
  description: string
  confirmLabel: string
  cancelLabel: string
  /** For something that can't be undone. */
  destructive?: boolean
  failedMessage: string
  onConfirm: () => Promise<void>
}) {
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  async function confirm() {
    setFailed(false)
    setPending(true)
    try {
      await onConfirm()
    } catch {
      setFailed(true)
    }
    setPending(false)
  }

  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(nowOpen) => {
        setFailed(false)
        onOpenChange?.(nowOpen)
      }}
    >
      {trigger && <AlertDialog.Trigger render={trigger} />}
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 bg-foreground/40" />
        <AlertDialog.Popup className="fixed top-1/2 left-1/2 w-[calc(100%-3rem)] max-w-100 -translate-x-1/2 -translate-y-1/2 rounded-[14px] bg-popover p-6 shadow-lg outline-none">
          <AlertDialog.Title className="font-heading text-[28px] leading-tight tracking-[-0.02em]">
            {title}
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-3">
            {description}
          </AlertDialog.Description>
          {failed && (
            <p role="alert" className="mt-4">
              {failedMessage}
            </p>
          )}
          <div className="mt-6 grid gap-3">
            <Button
              variant={destructive ? "destructive" : "default"}
              onClick={confirm}
              disabled={pending}
              focusableWhenDisabled
            >
              {confirmLabel}
            </Button>
            <AlertDialog.Close render={<Button variant="outline" />}>
              {cancelLabel}
            </AlertDialog.Close>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
