import { useState } from "react"
import bible from "@/assets/bible.svg"
import googleLogo from "@/assets/google.svg"
import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth"

/** The landing page, for anyone who is not signed in. */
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
    <main className="min-h-dvh bg-mist text-navy">
      <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-7 pt-14 pb-10 md:flex-row-reverse md:items-center md:justify-between md:gap-12 md:px-16 md:py-14">
        <div className="flex grow items-center justify-center pb-12 md:grow-0 md:pb-0">
          <img
            src={bible}
            alt=""
            className="h-[clamp(200px,43dvh,400px)] md:h-[clamp(260px,70dvh,560px)]"
          />
        </div>
        <div>
          <h1 className="font-heading text-[clamp(2.75rem,15.4vw,3.75rem)] leading-none tracking-[-0.03em] md:text-[clamp(3.5rem,7.6vw,6.25rem)]">
            LifeTogether
          </h1>
          <p className="mt-4.5 max-w-100 text-balance text-[17px] text-navy/80 leading-normal md:mt-6 md:text-xl">
            Read the Bible with family and friends.
          </p>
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
        </div>
      </div>
    </main>
  )
}
