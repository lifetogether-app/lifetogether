/** Waits half a second before it shows, so that it never flashes past. */
export function Loading() {
  return (
    <p className="mt-6 animate-in fill-mode-backwards fade-in text-muted-foreground delay-500">
      Loading…
    </p>
  )
}
