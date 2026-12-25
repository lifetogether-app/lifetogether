/** A small book with the plan's name on the front. */
export function PlanCover({ name }: { name: string }) {
  return (
    <div
      aria-hidden="true"
      className="flex h-32 w-23 shrink-0 overflow-hidden rounded-[4px] bg-[#365a7d] font-heading text-[#ead7a4] text-[13px] leading-tight md:h-46 md:w-33 md:text-[19px]"
    >
      <div className="w-[11%] shrink-0 bg-[#2c4c6b]" />
      <div className="min-w-0 px-[8%] pt-[14%]">{name}</div>
    </div>
  )
}
