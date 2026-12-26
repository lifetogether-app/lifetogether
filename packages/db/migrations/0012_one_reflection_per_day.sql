-- Joins what someone wrote on the same day into their earliest reflection. The
-- result is only shared if all of it was, so nothing private is given away.
UPDATE "reflections" SET "body" = "joined"."body", "visibility" = "joined"."visibility", "edited_at" = now()
FROM (
	SELECT
		(array_agg("id" ORDER BY "created_at", "id"))[1] AS "id",
		string_agg("body", E'\n\n' ORDER BY "created_at", "id") AS "body",
		(CASE WHEN bool_and("visibility" = 'shared') THEN 'shared' ELSE 'private' END)::"visibility" AS "visibility"
	FROM "reflections"
	GROUP BY "plan_run_id", "day", "author_id"
	HAVING count(*) > 1
) AS "joined"
WHERE "reflections"."id" = "joined"."id";--> statement-breakpoint
DELETE FROM "reflections" USING "reflections" AS "earlier"
WHERE "reflections"."plan_run_id" = "earlier"."plan_run_id"
	AND "reflections"."day" = "earlier"."day"
	AND "reflections"."author_id" = "earlier"."author_id"
	AND ("reflections"."created_at", "reflections"."id") > ("earlier"."created_at", "earlier"."id");--> statement-breakpoint
DROP INDEX "reflections_plan_run_id_day_index";--> statement-breakpoint
ALTER TABLE "reflections" ADD CONSTRAINT "reflections_plan_run_id_day_author_id_unique" UNIQUE("plan_run_id","day","author_id");