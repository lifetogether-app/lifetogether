import { Avatar } from "@base-ui/react/avatar"
import { Menu } from "@base-ui/react/menu"
import { useState } from "react"
import { Link } from "react-router"
import { ErrorMessage } from "@/components/error-message"
import { authClient } from "@/lib/auth"

const item =
  "flex min-h-11 cursor-pointer items-center rounded-lg px-3 outline-none data-highlighted:bg-background"

export type User = { name: string; image?: string | null }

export function AccountMenu({ user }: { user: User }) {
  const [failed, setFailed] = useState(false)

  async function signOut() {
    setFailed(false)
    const { error } = await authClient.signOut()
    setFailed(error !== null)
  }

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label="Your account"
        className="-mr-1 cursor-pointer rounded-full p-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Avatar.Root className="flex size-9 items-center justify-center overflow-hidden rounded-full bg-navy font-medium text-white">
          {/* Google refuses some photo requests that say which site they are for. */}
          <Avatar.Image
            src={user.image ?? undefined}
            alt=""
            referrerPolicy="no-referrer"
            className="size-full object-cover"
          />
          <Avatar.Fallback>{user.name.charAt(0).toUpperCase()}</Avatar.Fallback>
        </Avatar.Root>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={6}>
          <Menu.Popup className="w-56 rounded-xl bg-popover p-1.5 shadow-lg outline-none ring-1 ring-foreground/10">
            <Menu.Group>
              <Menu.GroupLabel className="truncate px-3 py-2 font-medium">
                {user.name}
              </Menu.GroupLabel>
              <Menu.LinkItem
                closeOnClick
                render={<Link to="/invite-friend" />}
                className={item}
              >
                Invite a friend
              </Menu.LinkItem>
              <Menu.LinkItem
                closeOnClick
                render={<Link to="/privacy" />}
                className={item}
              >
                Privacy
              </Menu.LinkItem>
              {/* Stays open so that a failed sign-out can be seen. */}
              <Menu.Item
                closeOnClick={false}
                onClick={signOut}
                className={item}
              >
                Sign out
              </Menu.Item>
            </Menu.Group>
            {failed && (
              <ErrorMessage className="px-3 py-2">
                Sign-out didn't work. Please try again.
              </ErrorMessage>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
