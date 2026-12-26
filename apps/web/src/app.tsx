import { Link, Navigate, Route, Routes } from "react-router"
import { AccountMenu, type User } from "@/account-menu"
import { BackLink } from "@/back-link"
import { ChoosePlan } from "@/choose-plan"
import { EditPlan } from "@/edit-plan"
import { Home } from "@/home"
import { authClient } from "@/lib/auth"
import { PlanPage } from "@/plan-page"
import { ReadingPage } from "@/reading-page"
import { SignIn } from "@/sign-in"
import { StartPlan } from "@/start-plan"
import { YourPlans } from "@/your-plans"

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
    <Routes>
      <Route path="/read/:id" element={<ReadingPage />} />
      <Route path="*" element={<MainScreens user={session.user} />} />
    </Routes>
  )
}

/** Every screen with the top bar. */
function MainScreens({ user }: { user: User }) {
  return (
    <Page user={user}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="/plans"
          element={
            <>
              <BackLink to="/">Home</BackLink>
              <ChoosePlan />
            </>
          }
        />
        <Route path="/plans/:id" element={<PlanPage />} />
        <Route path="/plans/:id/start" element={<StartPlan />} />
        <Route path="/your-plans" element={<YourPlans />} />
        <Route path="/edit/:id" element={<EditPlan />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Page>
  )
}

function Page({ user, children }: { user?: User; children: React.ReactNode }) {
  return (
    <>
      <header>
        <div className="mx-auto flex h-15 max-w-5xl items-center justify-between px-6 md:h-18">
          <Link
            to="/"
            className="font-heading text-2xl text-navy tracking-[-0.02em]"
          >
            LifeTogether
          </Link>
          {user && <AccountMenu user={user} />}
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-7 md:py-14">{children}</main>
    </>
  )
}
