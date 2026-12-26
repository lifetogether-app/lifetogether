import { Lock, Users } from "lucide-react"
import type { ReflectionContent } from "@/lib/api"
import { cn } from "@/lib/utils"

type Visibility = ReflectionContent["visibility"]

export const describeVisibility = (visibility: Visibility) =>
  visibility === "shared" ? "Shared with others" : "Only you can read this"

/** Shows who can read a note. */
export function VisibilityIcon({
  visibility,
  className,
  ...props
}: { visibility: Visibility } & React.ComponentProps<typeof Lock>) {
  const Icon = visibility === "shared" ? Users : Lock
  return (
    <Icon
      className={cn("size-5 shrink-0 stroke-[1.75]", className)}
      {...props}
    />
  )
}
