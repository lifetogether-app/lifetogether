import { Card } from "@/components/card"
import { ErrorMessage } from "@/components/error-message"
import { Button } from "@/components/ui/button"

/** Stands in for something that couldn't be loaded. */
export function LoadError({
  children,
  onRetry,
}: {
  children: React.ReactNode
  onRetry: () => unknown
}) {
  return (
    <Card className="mt-6 flex max-w-130 flex-col items-center gap-4 px-5 py-7 text-center">
      <ErrorMessage className="mt-0 flex-col items-center gap-2 text-balance">
        {children}
      </ErrorMessage>
      <Button variant="outline" size="sm" onClick={() => onRetry()}>
        Try again
      </Button>
    </Card>
  )
}
