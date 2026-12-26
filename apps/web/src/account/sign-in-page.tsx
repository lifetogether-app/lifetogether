import { SignInButton } from "@/account/sign-in-button"
import bible from "@/assets/bible.svg"

/** The landing page, for anyone who is not signed in. */
export function SignInPage() {
  return (
    <main className="min-h-dvh text-navy">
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
          <SignInButton returnTo="/" />
        </div>
      </div>
    </main>
  )
}
