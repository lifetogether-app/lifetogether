CREATE TABLE "plan_run_invites" (
	"code" text PRIMARY KEY NOT NULL,
	"plan_run_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "plan_run_invites" ADD CONSTRAINT "plan_run_invites_plan_run_id_plan_runs_id_fk" FOREIGN KEY ("plan_run_id") REFERENCES "public"."plan_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_run_invites" ADD CONSTRAINT "plan_run_invites_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "plan_run_invites_plan_run_id_index" ON "plan_run_invites" USING btree ("plan_run_id");--> statement-breakpoint
CREATE INDEX "plan_run_invites_created_by_index" ON "plan_run_invites" USING btree ("created_by");