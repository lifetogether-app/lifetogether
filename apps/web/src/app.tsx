import { AccountMenu, type User } from "@/account-menu"
import { Home } from "@/home"
import { authClient } from "@/lib/auth"
import { SignIn } from "@/sign-in"

export function App() {
  const { data: session, isPending, error } = authClient.useSession()

  if (isPending) return null
  if (error) {
    return (
      <Page>
        <p role="alert">
          LifeTogether can't be reached right now. Please try again in a moment.
        </p>
      </Page>
    )
  }
  if (!session) return <SignIn />
  return (
    <Page user={session.user}>
      <Home name={session.user.name} />
    </Page>
  )
}

function Page({ user, children }: { user?: User; children: React.ReactNode }) {
  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex h-15 max-w-5xl items-center justify-between px-6 md:h-18">
          <span className="font-heading text-2xl text-navy tracking-[-0.02em]">
            LifeTogether
          </span>
          {user && <AccountMenu user={user} />}
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-7 md:py-14">{children}</main>
    </>
  )
}
