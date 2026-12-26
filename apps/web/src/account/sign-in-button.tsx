import { useState } from "react"
import googleLogo from "@/assets/google.svg"
import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth"

export function SignInButton({ returnTo }: { returnTo: string }) {
  // A sign-in that fails at Google comes back with ?error=<code>.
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
      callbackURL: returnTo,
      errorCallbackURL: returnTo,
    })
    if (error) {
      setFailed(true)
      setPending(false)
    }
  }

  return (
    <>
      <Button
        className="mt-8 h-13 w-full gap-3 rounded-[10px] bg-white px-7 font-semibold text-base text-foreground hover:bg-white/70 focus-visible:ring-navy/50 md:w-auto"
        disabled={pending}
        onClick={signIn}
      >
        <img src={googleLogo} alt="" className="size-5" />
        Sign in with Google
      </Button>
      {failed && (
        <p role="alert" className="mt-4">
          Sign-in didn't work. Please try again.
        </p>
      )}
    </>
  )
}
