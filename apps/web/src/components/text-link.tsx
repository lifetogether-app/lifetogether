import { Link, type LinkProps } from "react-router"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** A link that stands on its own, underlined so that it is plainly a link. */
export function TextLink({
  className,
  ...props
}: LinkProps & { className?: string }) {
  return (
    <Link
      className={cn(buttonVariants({ variant: "link" }), className)}
      {...props}
    />
  )
}
