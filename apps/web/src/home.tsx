import { useState } from "react"
import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth"

export function Home({ name }: { name: string }) {
  const [failed, setFailed] = useState(false)

  async function signOut() {
    const { error } = await authClient.signOut()
    setFailed(error !== null)
  }

  return (
    <>
      <p className="mt-4 text-lg">Welcome, {name}.</p>
      <Button variant="outline" className="mt-6" onClick={signOut}>
        Sign out
      </Button>
      {failed && (
        <p role="alert" className="mt-4">
          You're still signed in. Please try signing out again.
        </p>
      )}
    </>
  )
}
