import { ChevronLeft } from "lucide-react"
import { Link } from "react-router"

export function BackLink({
  to,
  children,
}: {
  to: string
  children: React.ReactNode
}) {
  return (
    <Link
      to={to}
      className="-ml-1 inline-flex min-h-11 items-center gap-1.5 font-medium text-navy"
    >
      <ChevronLeft className="size-5" />
      {children}
    </Link>
  )
}
