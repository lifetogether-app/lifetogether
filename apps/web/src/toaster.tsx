import { Toast } from "@base-ui/react/toast"

/** Lets the screens inside it show short messages with useToastManager. */
export function Toaster({ children }: { children: React.ReactNode }) {
  return (
    <Toast.Provider limit={1}>
      {children}
      <Toast.Portal>
        <Toast.Viewport className="fixed inset-x-5 bottom-6 mx-auto max-w-100 outline-none">
          <Toasts />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  )
}

function Toasts() {
  const { toasts } = Toast.useToastManager()
  return toasts.map((toast) => (
    <Toast.Root
      key={toast.id}
      toast={toast}
      className="absolute inset-x-0 bottom-0 translate-y-(--toast-swipe-movement-y) rounded-[10px] bg-foreground text-card shadow-lg outline-none transition-[translate,opacity] duration-200 focus-visible:ring-3 focus-visible:ring-ring/50 data-ending-style:translate-y-4 data-starting-style:translate-y-4 data-ending-style:opacity-0 data-limited:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none"
      swipeDirection="down"
    >
      <Toast.Content className="flex min-h-13 items-center justify-between gap-4 py-1 pr-2 pl-4.5">
        <Toast.Title render={<p />} />
        <Toast.Action className="min-h-11 shrink-0 cursor-pointer rounded px-3 font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-card/60" />
      </Toast.Content>
    </Toast.Root>
  ))
}
