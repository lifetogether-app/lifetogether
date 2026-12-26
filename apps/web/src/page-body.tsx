/** The column that holds a screen under the top bar. */
export function PageBody({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-5xl px-6 py-7 md:py-14">{children}</main>
  )
}
