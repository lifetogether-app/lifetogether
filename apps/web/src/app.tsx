import { Link, Navigate, Outlet, Route, Routes } from "react-router"
import { AccountMenu, type User } from "@/account-menu"
import { BackLink } from "@/back-link"
import { ChoosePlan } from "@/choose-plan"
import { EditPlan } from "@/edit-plan"
import { Home } from "@/home"
import { InvitePage } from "@/invite-page"
import { JoinPage } from "@/join-page"
import { authClient } from "@/lib/auth"
import { OthersNotes } from "@/others-notes"
import { PageBody } from "@/page-body"
import { PlanPage } from "@/plan-page"
import { ReadingPage } from "@/reading-page"
import { SignIn } from "@/sign-in"
import { StartPlan } from "@/start-plan"
import { Toaster } from "@/toaster"
import { YourPlans } from "@/your-plans"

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
