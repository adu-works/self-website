CREATE SCHEMA "app_private";
--> statement-breakpoint
CREATE TABLE "app_private"."installation" (
	"id" smallint PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "installation_singleton" CHECK ("app_private"."installation"."id" = 1)
);
--> statement-breakpoint
ALTER TABLE "app_private"."installation" ENABLE ROW LEVEL SECURITY;