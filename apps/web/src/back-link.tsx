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
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="size-5 fill-none stroke-current stroke-[1.7]"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 4 6 10l6 6" />
      </svg>
      {children}
    </Link>
  )
}
