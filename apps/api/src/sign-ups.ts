import type { Db } from "@lifetogether/db"
import { findAppInvite } from "./app-invites.ts"
import { findInvite } from "./plans/invites.ts"

export type SignUps = {
  /** Lets anyone create an account. */
  open: boolean
  /** In lower case. These people need no invite. */
  approvedEmails: string[]
}

/** Whether someone who isn't a user yet may become one. */
export async function maySignUp(
  db: Db,
  { open, approvedEmails }: SignUps,
  person: { email?: string; emailVerified?: boolean; inviteCode: unknown },
) {
  if (open) return true

  const { email, emailVerified, inviteCode } = person
  if (email && emailVerified && approvedEmails.includes(email.toLowerCase())) {
    return true
  }
  // It comes from the browser, so it could be anything.
  if (typeof inviteCode !== "string") return false
  const invite =
    (await findInvite(db, inviteCode)) ?? (await findAppInvite(db, inviteCode))
  return invite !== null
}
