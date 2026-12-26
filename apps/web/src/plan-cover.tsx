import book from "@/assets/book.svg"
import { cn } from "@/lib/utils"

/** A book with the plan's name on the front. Its width sets its size. */
export function PlanCover({
  name,
  className,
}: {
  name: string
  className?: string
}) {
  return (
    <div
      aria-hidden="true"
      className={cn("@container relative shrink-0", className)}
    >
      <img src={book} alt="" className="block w-full" />
      <div className="absolute inset-x-0 top-0 max-h-[125cqw] overflow-hidden pt-[11cqw] pr-[3cqw] pl-[19cqw] font-heading text-[#ead7a4] text-[15cqw] leading-[1.08] tracking-[-0.016em]">
        {name}
      </div>
    </div>
  )
}
