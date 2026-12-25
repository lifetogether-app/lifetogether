ALTER TABLE "plans" ADD COLUMN "description" text;--> statement-breakpoint
UPDATE "plans" SET "description" = 'Read the New Testament from Matthew to Revelation.' WHERE "name" = 'New Testament';--> statement-breakpoint
ALTER TABLE "plans" ALTER COLUMN "description" SET NOT NULL;
