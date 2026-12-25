export function PageTitle({ children }: { children: React.ReactNode }) {
  return (
    <h1 className="font-heading text-[34px] leading-tight tracking-[-0.025em] md:text-5xl">
      {children}
    </h1>
  )
}
