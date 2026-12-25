CREATE TABLE "bible_books" (
	"code" text PRIMARY KEY NOT NULL,
	"position" integer NOT NULL,
	"name" text NOT NULL,
	"chapters" integer NOT NULL,
	CONSTRAINT "bible_books_position_unique" UNIQUE("position"),
	CONSTRAINT "bible_books_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "plan_passages" (
	"plan_id" uuid NOT NULL,
	"day" integer NOT NULL,
	"order_in_day" integer NOT NULL,
	"book" text NOT NULL,
	"start_chapter" integer NOT NULL,
	"start_verse" integer,
	"end_chapter" integer NOT NULL,
	"end_verse" integer,
	CONSTRAINT "plan_passages_plan_id_day_order_in_day_pk" PRIMARY KEY("plan_id","day","order_in_day"),
	CONSTRAINT "plan_passages_day_check" CHECK ("plan_passages"."day" >= 1),
	CONSTRAINT "plan_passages_order_in_day_check" CHECK ("plan_passages"."order_in_day" >= 1),
	CONSTRAINT "plan_passages_start_check" CHECK ("plan_passages"."start_chapter" >= 1 and "plan_passages"."start_verse" >= 1),
	CONSTRAINT "plan_passages_end_check" CHECK ("plan_passages"."end_verse" >= 1 and ("plan_passages"."end_chapter" > "plan_passages"."start_chapter" or ("plan_passages"."end_chapter" = "plan_passages"."start_chapter" and ("plan_passages"."start_verse" is null or "plan_passages"."end_verse" is null or "plan_passages"."end_verse" >= "plan_passages"."start_verse"))))
);
--> statement-breakpoint
CREATE TABLE "plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "plan_passages" ADD CONSTRAINT "plan_passages_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_passages" ADD CONSTRAINT "plan_passages_book_bible_books_code_fk" FOREIGN KEY ("book") REFERENCES "public"."bible_books"("code") ON DELETE no action ON UPDATE no action;