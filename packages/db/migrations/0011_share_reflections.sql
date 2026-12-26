CREATE TYPE "public"."visibility" AS ENUM('private', 'shared');--> statement-breakpoint
ALTER TABLE "reflections" ADD COLUMN "visibility" "visibility" DEFAULT 'private' NOT NULL;