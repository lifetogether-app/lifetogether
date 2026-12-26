import { appInvites, type Db, users } from "@lifetogether/db"
import { and, eq, gt } from "drizzle-orm"
import { inviteExpiry, newInviteCode } from "./invite-codes.ts"

/** Makes a link to the app itself, rather than to a plan. */
export async function createAppInvite(db: Db, userId: string) {
  const code = newInviteCode()
  await db
    .insert(appInvites)
    .values({ code, createdBy: userId, expiresAt: inviteExpiry() })
  return { code }
}

/** Returns null if it does not exist or has expired. */
export async function findAppInvite(db: Db, code: string) {
  const [invite] = await db
    .select({ invitedBy: users.name })
    .from(appInvites)
    .innerJoin(users, eq(users.id, appInvites.createdBy))
    .where(and(eq(appInvites.code, code), gt(appInvites.expiresAt, new Date())))
  // There is no plan to join.
  return invite ? { ...invite, planName: null } : null
}
