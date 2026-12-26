import { CircleAlert } from "lucide-react"
import { cn } from "@/lib/utils"

/** Says that something didn't work. */
export function ErrorMessage({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <div role="alert" className={cn("mt-4 flex gap-2.5", className)}>
      <CircleAlert className="mt-0.5 size-5 shrink-0 stroke-[1.75]" />
      <p>{children}</p>
    </div>
  )
}
