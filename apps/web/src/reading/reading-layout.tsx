/** The white page without a top bar, for a reading and the notes about it. */
export function ReadingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-card px-6 pt-2 pb-12 md:pt-5 md:pb-20">
      <div className="relative mx-auto max-w-160">{children}</div>
    </div>
  )
}
