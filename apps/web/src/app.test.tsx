import { cleanup, fireEvent, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { App } from "@/app"
import {
  acceptInvite,
  createAppInvite,
  getInvite,
  getPlanRuns,
  getPlans,
} from "@/lib/api"
import { authClient } from "@/lib/auth"
import { renderWithQueries } from "@/test-utils"

vi.mock("@/lib/auth", () => ({
  authClient: {
    useSession: vi.fn(),
    signIn: { social: vi.fn() },
    signOut: vi.fn(),
  },
}))

vi.mock("@/lib/api")

function givenSession(state: object) {
  vi.mocked(authClient.useSession).mockReturnValue({
    data: null,
    isPending: false,
    error: null,
    ...state,
  } as ReturnType<typeof authClient.useSession>)
}

const renderApp = (path = "/") =>
  renderWithQueries(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(getPlanRuns).mockResolvedValue([])
  vi.mocked(getPlans).mockResolvedValue([])
  window.history.replaceState(null, "", "/")
})
afterEach(cleanup)

it("offers Google sign-in to someone signed out", () => {
  givenSession({})
  vi.mocked(authClient.signIn.social).mockReturnValue(new Promise(() => {}))
  renderApp()

  fireEvent.click(screen.getByRole("button", { name: "Sign in with Google" }))

  expect(authClient.signIn.social).toHaveBeenCalledWith({
    provider: "google",
    callbackURL: "/",
    errorCallbackURL: "/",
    additionalData: { invite: undefined },
  })
  expect(screen.queryByRole("alert")).toBeNull()
})

it("lets someone signed in sign out", async () => {
  givenSession({ data: { user: { name: "Joshua" } } })
  vi.mocked(authClient.signOut).mockReturnValue(new Promise(() => {}))
  renderApp()

  fireEvent.click(screen.getByRole("button", { name: "Your account" }))
  fireEvent.click(await screen.findByRole("menuitem", { name: "Sign out" }))

  expect(authClient.signOut).toHaveBeenCalledOnce()
})

it("says so when sign-out failed", async () => {
  givenSession({ data: { user: { name: "Joshua" } } })
  vi.mocked(authClient.signOut).mockResolvedValue({ error: { status: 503 } })
  renderApp()

  fireEvent.click(screen.getByRole("button", { name: "Your account" }))
  fireEvent.click(await screen.findByRole("menuitem", { name: "Sign out" }))

  expect((await screen.findByRole("alert")).textContent).toMatch(/didn't work/)
})

it("shows neither page until it knows who is signed in", () => {
  givenSession({ isPending: true })
  renderApp()

  expect(screen.queryByRole("button")).toBeNull()
})

it("says so when sign-in failed at Google", () => {
  window.history.replaceState(null, "", "/?error=access_denied")
  givenSession({})
  renderApp()

  expect(screen.getByRole("alert").textContent).toMatch(/didn't work/)
})

it("explains that someone new needs an invite", () => {
  window.history.replaceState(null, "", "/?error=invite_only")
  givenSession({})
  renderApp()

  expect(screen.getByRole("alert").textContent).toMatch(/invite-only/)
})

it("says so when the server cannot be reached", () => {
  const refetch = vi.fn()
  givenSession({ error: { status: 503 }, refetch })
  renderApp()

  expect(screen.getByRole("alert").textContent).toMatch(/can't be reached/)
  expect(screen.queryByRole("button", { name: /Sign in/ })).toBeNull()
  fireEvent.click(screen.getByRole("button", { name: "Try again" }))
  expect(refetch).toHaveBeenCalled()
})

it("shows an invite before sign-in, and comes back to it after", async () => {
  givenSession({})
  vi.mocked(getInvite).mockResolvedValue({
    invitedBy: "Mei",
    planName: "New Testament",
  })
  vi.mocked(authClient.signIn.social).mockReturnValue(new Promise(() => {}))
  renderApp("/join/code")

  expect(await screen.findByText("Mei invited you to read")).toBeDefined()
  expect(screen.queryByRole("button", { name: "Join" })).toBeNull()
  fireEvent.click(screen.getByRole("button", { name: "Sign in with Google" }))
  expect(authClient.signIn.social).toHaveBeenCalledWith({
    provider: "google",
    callbackURL: "/join/code",
    errorCallbackURL: "/join/code",
    additionalData: { invite: "code" },
  })
})

it("joins the plan once signed in, then goes home", async () => {
  givenSession({ data: { user: { name: "Joshua" } } })
  vi.mocked(getInvite).mockResolvedValue({
    invitedBy: "Mei",
    planName: "New Testament",
  })
  vi.mocked(acceptInvite).mockResolvedValue({})
  renderApp("/join/code")

  fireEvent.click(await screen.findByRole("button", { name: "Join" }))

  expect(
    await screen.findByRole("heading", { name: "Choose a plan" }),
  ).toBeDefined()
  expect(acceptInvite).toHaveBeenCalledWith("code")
})

it("makes a link for a friend from the account menu", async () => {
  givenSession({ data: { user: { name: "Joshua" } } })
  vi.mocked(createAppInvite).mockResolvedValue({ code: "friend" })
  renderApp()

  fireEvent.click(screen.getByRole("button", { name: "Your account" }))
  fireEvent.click(
    await screen.findByRole("menuitem", { name: "Invite a friend" }),
  )
  fireEvent.click(await screen.findByRole("button", { name: "Get a link" }))

  expect(await screen.findByLabelText("Invite link")).toHaveProperty(
    "value",
    `${window.location.origin}/join/friend`,
  )
})

it("welcomes a friend who isn't signed in", async () => {
  givenSession({})
  vi.mocked(getInvite).mockResolvedValue({ invitedBy: "Mei", planName: null })
  renderApp("/join/friend")

  expect(await screen.findByText("Mei invited you to")).toBeDefined()
  expect(
    screen.getByRole("button", { name: "Sign in with Google" }),
  ).toBeDefined()
})

it("takes a friend who is signed in to the plans", async () => {
  givenSession({ data: { user: { name: "Joshua" } } })
  vi.mocked(getInvite).mockResolvedValue({ invitedBy: "Mei", planName: null })
  renderApp("/join/friend")

  expect(
    await screen.findByRole("heading", { name: "Choose a plan" }),
  ).toBeDefined()
})

it.each([
  ["signed out", {}],
  ["signed in", { data: { user: { name: "Joshua" } } }],
  ["offline from the server", { error: { status: 503 } }],
])("shows the privacy page to someone %s", (_, session) => {
  givenSession(session)
  renderApp("/privacy")

  expect(screen.getByRole("heading", { name: "Privacy" })).toBeDefined()
})

it("links to the privacy page before sign-in", () => {
  givenSession({})
  renderApp()

  fireEvent.click(screen.getByRole("link", { name: "Privacy" }))

  expect(screen.getByRole("heading", { name: "Privacy" })).toBeDefined()
})

it("links to the privacy page from the account menu", async () => {
  givenSession({ data: { user: { name: "Joshua" } } })
  renderApp()

  fireEvent.click(screen.getByRole("button", { name: "Your account" }))
  fireEvent.click(await screen.findByRole("menuitem", { name: "Privacy" }))

  expect(await screen.findByRole("heading", { name: "Privacy" })).toBeDefined()
})
