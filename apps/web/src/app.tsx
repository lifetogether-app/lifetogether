import { Home } from "@/home"
import { authClient } from "@/lib/auth"
import { SignIn } from "@/sign-in"

export function App() {
  const { data: session, isPending, error } = authClient.useSession()

  if (isPending) return null
  if (error) {
    return (
      <Page>
        <p role="alert" className="mt-4">
          LifeTogether can't be reached right now. Please try again in a moment.
        </p>
      </Page>
    )
  }
  if (!session) return <SignIn />
  return (
    <Page>
      <Home name={session.user.name} />
    </Page>
  )
}

function Page({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <h1 className="font-heading text-4xl">LifeTogether</h1>
      {children}
    </main>
  )
}
