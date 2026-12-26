ALTER TABLE "plan_runs" ADD COLUMN "created_by" text;--> statement-breakpoint
ALTER TABLE "plan_runs" ADD CONSTRAINT "plan_runs_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
UPDATE "plan_runs" SET "created_by" = (SELECT "user_id" FROM "plan_run_participants" WHERE "plan_run_id" = "plan_runs"."id" ORDER BY "joined_at" LIMIT 1);
