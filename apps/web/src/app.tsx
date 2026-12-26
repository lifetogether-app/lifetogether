import { Link, Navigate, Outlet, Route, Routes } from "react-router"
import { AccountMenu, type User } from "@/account/account-menu"
import { InviteFriendPage } from "@/account/invite-friend-page"
import { PrivacyPage } from "@/account/privacy-page"
import { SignInPage } from "@/account/sign-in-page"
import { BackLink } from "@/components/back-link"
import { LoadError } from "@/components/load-error"
import { Loading } from "@/components/loading"
import { PageBody } from "@/components/page-body"
import { Toaster } from "@/components/toaster"
import { HomePage } from "@/home-page"
import { authClient } from "@/lib/auth"
import { CalendarPage } from "@/plans/calendar-page"
import { ChoosePlan } from "@/plans/choose-plan"
import { EditPlanPage } from "@/plans/edit-plan-page"
import { InvitePage } from "@/plans/invite-page"
import { JoinPage } from "@/plans/join-page"
import { PlanPage } from "@/plans/plan-page"
import { StartPlanPage } from "@/plans/start-plan-page"
import { YourPlansPage } from "@/plans/your-plans-page"
import { OthersNotesPage } from "@/reading/others-notes-page"
import { ReadingPage } from "@/reading/reading-page"

export function App() {
  return (
    <Routes>
      <Route
        path="/privacy"
        element={
          <Page>
            <PageBody>
              <PrivacyPage />
            </PageBody>
          </Page>
        }
      />
      <Route path="*" element={<Screens />} />
    </Routes>
  )
}

/** Everything that depends on who is signed in. */
function Screens() {
  const { data: session, isPending, error, refetch } = authClient.useSession()

  if (isPending) {
    return (
      <PageBody>
        <Loading />
      </PageBody>
    )
  }
  if (error) {
    return (
      <Page>
        <PageBody>
          <LoadError onRetry={refetch}>
            LifeTogether can't be reached right now.
          </LoadError>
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
        <Route path="*" element={<SignInPage />} />
      </Routes>
    )
  }
  return (
    <Toaster>
      <Routes>
        <Route path="/read/:id" element={<ReadingPage />} />
        <Route path="/read/:id/:date" element={<ReadingPage />} />
        <Route path="/read/:id/notes/:date" element={<OthersNotesPage />} />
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
        <Route path="/" element={<HomePage />} />
        <Route path="/calendar/:id/:date?" element={<CalendarPage />} />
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
          <Route path="/plans/:id/start" element={<StartPlanPage />} />
          <Route path="/your-plans" element={<YourPlansPage />} />
          <Route path="/edit/:id" element={<EditPlanPage />} />
          <Route path="/invite-friend" element={<InviteFriendPage />} />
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
