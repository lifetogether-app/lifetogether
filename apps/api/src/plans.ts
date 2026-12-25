import { type Db, planPassages, plans } from "@lifetogether/db"
import { asc, countDistinct, eq } from "drizzle-orm"

/** Every plan, with how many days it takes. */
export function listPlans(db: Db) {
  return db
    .select({
      id: plans.id,
      name: plans.name,
      days: countDistinct(planPassages.day),
    })
    .from(plans)
    .innerJoin(planPassages, eq(planPassages.planId, plans.id))
    .groupBy(plans.id)
    .orderBy(asc(plans.name))
}
