import { randomBytes } from "node:crypto"
import {
  type Db,
  planRunInvites,
  planRunParticipants,
  planRuns,
  plans,
  users,
} from "@lifetogether/db"
import { and, eq, gt } from "drizzle-orm"
import { isFollowing } from "./plan-runs.ts"

const lifetime = 7 * 24 * 60 * 60 * 1000

/** Returns null if this person is not following the run. */
export async function createInvite(
  db: Db,
  run: { id: string; userId: string },
) {
  const [following] = await db
    .select({ id: planRunParticipants.planRunId })
    .from(planRunParticipants)
    .where(
      and(eq(planRunParticipants.planRunId, run.id), isFollowing(run.userId)),
    )
  if (!following) return null

  const code = randomBytes(16).toString("base64url")
  await db.insert(planRunInvites).values({
    code,
    planRunId: run.id,
    createdBy: run.userId,
    expiresAt: new Date(Date.now() + lifetime),
  })
  return { code }
}

/** What an invite is to. Returns null if it does not exist or has expired. */
export async function findInvite(db: Db, code: string) {
  const [invite] = await db
    .select({ invitedBy: users.name, planName: plans.name })
    .from(planRunInvites)
    .innerJoin(users, eq(users.id, planRunInvites.createdBy))
    .innerJoin(planRuns, eq(planRuns.id, planRunInvites.planRunId))
    .innerJoin(plans, eq(plans.id, planRuns.planId))
    .where(isCurrent(code))
  return invite ?? null
}

/** Joining a run again changes nothing, even for someone who has left it. */
export async function acceptInvite(
  db: Db,
  { code, userId }: { code: string; userId: string },
) {
  const [invite] = await db
    .select({ planRunId: planRunInvites.planRunId })
    .from(planRunInvites)
    .where(isCurrent(code))
  if (!invite) return "expired"

  const { planRunId } = invite
  await db
    .insert(planRunParticipants)
    .values({ planRunId, userId })
    .onConflictDoNothing()
  const [following] = await db
    .select({ id: planRunParticipants.planRunId })
    .from(planRunParticipants)
    .where(
      and(eq(planRunParticipants.planRunId, planRunId), isFollowing(userId)),
    )
  return following ? "joined" : "left"
}

const isCurrent = (code: string) =>
  and(eq(planRunInvites.code, code), gt(planRunInvites.expiresAt, new Date()))
