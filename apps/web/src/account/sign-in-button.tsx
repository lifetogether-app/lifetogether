import { useState } from "react"
import { Link } from "react-router"
import googleLogo from "@/assets/google.svg"
import { ErrorMessage } from "@/components/error-message"
import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth"

const messages: Record<string, string> = {
  invite_only:
    "LifeTogether is invite-only for now. Ask someone who uses it for a new link.",
}

export function SignInButton({
  returnTo,
  invite,
}: {
  returnTo: string
  /** The code of an invite, which someone new needs to get in. */
  invite?: string
}) {
  // A sign-in that fails at Google comes back with ?error=<code>.
  const [problem, setProblem] = useState(() =>
    new URLSearchParams(window.location.search).get("error"),
  )
  const [pending, setPending] = useState(false)

  async function signIn() {
    setProblem(null)
    setPending(true)
    // On success this leaves for Google, so the button stays disabled.
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: returnTo,
      errorCallbackURL: returnTo,
      additionalData: { invite },
    })
    if (error) {
      setProblem("failed")
      setPending(false)
    }
  }

  return (
    <>
      <Button
        className="mt-8 w-full gap-3 bg-white text-foreground hover:bg-white/70 md:w-auto"
        disabled={pending}
        onClick={signIn}
      >
        <img src={googleLogo} alt="" className="size-5" />
        Sign in with Google
      </Button>
      {problem && (
        <ErrorMessage className="max-w-100">
          {messages[problem] ?? "Sign-in didn't work. Please try again."}
        </ErrorMessage>
      )}
      <Link
        to="/privacy"
        className="mt-3 flex min-h-11 w-fit items-center text-muted-foreground text-sm underline underline-offset-4"
      >
        Privacy
      </Link>
    </>
  )
}
