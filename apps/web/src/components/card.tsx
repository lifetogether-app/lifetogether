import { cn } from "@/lib/utils"

/** A white surface on the blue page. */
export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-card bg-card p-3.5 shadow-card", className)}
      {...props}
    />
  )
}
