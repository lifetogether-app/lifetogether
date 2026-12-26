CREATE TABLE "completed_days" (
	"plan_run_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"day" integer NOT NULL,
	"completed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "completed_days_plan_run_id_user_id_day_pk" PRIMARY KEY("plan_run_id","user_id","day")
);
--> statement-breakpoint
ALTER TABLE "completed_days" ADD CONSTRAINT "completed_days_plan_run_id_plan_runs_id_fk" FOREIGN KEY ("plan_run_id") REFERENCES "public"."plan_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "completed_days" ADD CONSTRAINT "completed_days_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "completed_days_user_id_index" ON "completed_days" USING btree ("user_id");