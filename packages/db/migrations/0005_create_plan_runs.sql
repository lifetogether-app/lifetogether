CREATE TABLE "plan_run_days" (
	"plan_run_id" uuid NOT NULL,
	"day" integer NOT NULL,
	"date" date NOT NULL,
	CONSTRAINT "plan_run_days_plan_run_id_day_pk" PRIMARY KEY("plan_run_id","day"),
	CONSTRAINT "plan_run_days_date_unique" UNIQUE("plan_run_id","date")
);
--> statement-breakpoint
CREATE TABLE "plan_run_participants" (
	"plan_run_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "plan_run_participants_plan_run_id_user_id_pk" PRIMARY KEY("plan_run_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "plan_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "plan_run_days" ADD CONSTRAINT "plan_run_days_plan_run_id_plan_runs_id_fk" FOREIGN KEY ("plan_run_id") REFERENCES "public"."plan_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_run_participants" ADD CONSTRAINT "plan_run_participants_plan_run_id_plan_runs_id_fk" FOREIGN KEY ("plan_run_id") REFERENCES "public"."plan_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_run_participants" ADD CONSTRAINT "plan_run_participants_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_runs" ADD CONSTRAINT "plan_runs_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "plan_run_participants_user_id_index" ON "plan_run_participants" USING btree ("user_id");