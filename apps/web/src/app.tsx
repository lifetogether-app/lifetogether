import { Home } from "@/home"
import { authClient } from "@/lib/auth"
import { SignIn } from "@/sign-in"

export function App() {
  const { data: session, isPending, error } = authClient.useSession()

  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <h1 className="font-semibold text-3xl">LifeTogether</h1>
      {isPending ? null : error ? (
        <p role="alert" className="mt-4">
          LifeTogether can't be reached right now. Please try again in a moment.
        </p>
      ) : session ? (
        <Home name={session.user.name} />
      ) : (
        <SignIn />
      )}
    </main>
  )
}
