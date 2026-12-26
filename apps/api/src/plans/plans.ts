import { bibleBooks, type Db, planPassages, plans } from "@lifetogether/db"
import { asc, countDistinct, eq } from "drizzle-orm"
import { chaptersBySection } from "../bible/sections.ts"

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

/** One plan and what it covers. Returns null if there is no such plan. */
export async function findPlan(db: Db, id: string) {
  const [plan] = await db
    .select({
      id: plans.id,
      name: plans.name,
      description: plans.description,
    })
    .from(plans)
    .where(eq(plans.id, id))
  if (!plan) return null

  const passages = await db
    .select({
      day: planPassages.day,
      book: bibleBooks.position,
      startChapter: planPassages.startChapter,
      endChapter: planPassages.endChapter,
    })
    .from(planPassages)
    .innerJoin(bibleBooks, eq(bibleBooks.code, planPassages.book))
    .where(eq(planPassages.planId, id))

  return {
    ...plan,
    days: new Set(passages.map(({ day }) => day)).size,
    sections: chaptersBySection(passages),
  }
}
