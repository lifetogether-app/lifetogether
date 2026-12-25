import { useState } from "react"
import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth"

export function SignIn() {
  // A sign-in that fails at Google comes back here with ?error=<code>.
  const [failed, setFailed] = useState(() =>
    new URLSearchParams(window.location.search).has("error"),
  )
  const [pending, setPending] = useState(false)

  async function signIn() {
    setFailed(false)
    setPending(true)
    // On success this leaves for Google, so the button stays disabled.
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/",
    })
    if (error) {
      setFailed(true)
      setPending(false)
    }
  }

  return (
    <>
      <p className="mt-4 text-lg text-muted-foreground">
        An app to help Christians live out spiritual disciplines together.
      </p>
      <Button className="mt-6" disabled={pending} onClick={signIn}>
        Continue with Google
      </Button>
      {failed && (
        <p role="alert" className="mt-4">
          Sign-in didn't work. Please try again.
        </p>
      )}
    </>
  )
}
