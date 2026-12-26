import { PageTitle } from "@/components/page-title"
import { PlanCover } from "@/plans/plan-cover"

/** A form about one plan, with the plan's book beside it. */
export function PlanFormLayout({
  title,
  planName,
  children,
}: {
  title: string
  /** Empty until the plan has loaded. */
  planName?: string
  children: React.ReactNode
}) {
  return (
    <div className="grid grid-cols-[1fr_5.5rem] gap-x-4 md:grid-cols-[18rem_minmax(0,32.5rem)] md:grid-rows-[auto_1fr] md:justify-between md:gap-x-12">
      <div className="mt-2 md:col-start-2">
        <PageTitle>{title}</PageTitle>
      </div>
      <div className="-mt-8 md:col-start-1 md:row-span-2 md:row-start-1 md:mt-3">
        {planName && <PlanCover name={planName} />}
      </div>
      <div className="col-span-2 md:col-span-1 md:col-start-2">{children}</div>
    </div>
  )
}
