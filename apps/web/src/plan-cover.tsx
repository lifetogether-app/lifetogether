import { cn } from "@/lib/utils"

const sizes = {
  small: "h-32 w-23 text-[13px] md:h-46 md:w-33 md:text-[19px]",
  large: "h-41 w-29 text-[17px] md:h-84 md:w-60 md:text-[35px]",
}

/** A small book with the plan's name on the front. */
export function PlanCover({
  name,
  size = "small",
}: {
  name: string
  size?: keyof typeof sizes
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        sizes[size],
        "flex shrink-0 overflow-hidden rounded-[4px] bg-[#365a7d] font-heading text-[#ead7a4] leading-tight",
      )}
    >
      <div className="w-[11%] shrink-0 bg-[#2c4c6b]" />
      <div className="min-w-0 px-[8%] pt-[14%]">{name}</div>
    </div>
  )
}
