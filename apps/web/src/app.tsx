import { Link, Navigate, Outlet, Route, Routes } from "react-router"
import { AccountMenu, type User } from "@/account/account-menu"
import { SignIn } from "@/account/sign-in"
import { BackLink } from "@/components/back-link"
import { PageBody } from "@/components/page-body"
import { Toaster } from "@/components/toaster"
import { Home } from "@/home"
import { authClient } from "@/lib/auth"
import { ChoosePlan } from "@/plans/choose-plan"
import { EditPlan } from "@/plans/edit-plan"
import { InvitePage } from "@/plans/invite-page"
import { JoinPage } from "@/plans/join-page"
import { PlanPage } from "@/plans/plan-page"
import { StartPlan } from "@/plans/start-plan"
import { YourPlans } from "@/plans/your-plans"
import { OthersNotes } from "@/reading/others-notes"
import { ReadingPage } from "@/reading/reading-page"

export function App() {
  const { data: session, isPending, error } = authClient.useSession()

  if (isPending) return null
  if (error) {
    return (
      <Page>
        <PageBody>
          <p role="alert">
            LifeTogether can't be reached right now. Please try again in a
            moment.
          </p>
        </PageBody>
      </Page>
    )
  }
  if (!session) {
    return (
      <Routes>
        <Route
          path="/join/:code"
          element={
            <Page>
              <PageBody>
                <JoinPage signedIn={false} />
              </PageBody>
            </Page>
          }
        />
        <Route path="*" element={<SignIn />} />
      </Routes>
    )
  }
  return (
    <Toaster>
      <Routes>
        <Route path="/read/:id" element={<ReadingPage />} />
        <Route path="/read/:id/notes/:date" element={<OthersNotes />} />
        <Route path="*" element={<MainScreens user={session.user} />} />
      </Routes>
    </Toaster>
  )
}

/** Every screen with the top bar. */
function MainScreens({ user }: { user: User }) {
  return (
    <Page user={user}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          element={
            <PageBody>
              <Outlet />
            </PageBody>
          }
        >
          <Route
            path="/plans"
            element={
              <>
                <BackLink to="/your-plans">Your plans</BackLink>
                <ChoosePlan />
              </>
            }
          />
          <Route path="/plans/:id" element={<PlanPage />} />
          <Route path="/plans/:id/start" element={<StartPlan />} />
          <Route path="/your-plans" element={<YourPlans />} />
          <Route path="/edit/:id" element={<EditPlan />} />
          <Route path="/invite/:id" element={<InvitePage />} />
          <Route path="/join/:code" element={<JoinPage signedIn />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Page>
  )
}

function Page({ user, children }: { user?: User; children: React.ReactNode }) {
  return (
    <>
      <header className="relative z-10">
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
      {children}
    </>
  )
}
