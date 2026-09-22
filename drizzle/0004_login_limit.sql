CREATE TABLE "app_private"."login_limit" (
	"id" smallint PRIMARY KEY NOT NULL,
	"window_started_at" timestamp with time zone NOT NULL,
	"attempts" smallint NOT NULL,
	CONSTRAINT "login_limit_singleton" CHECK ("app_private"."login_limit"."id" = 1),
	CONSTRAINT "login_limit_attempts" CHECK ("app_private"."login_limit"."attempts" >= 0 AND "app_private"."login_limit"."attempts" <= 11)
);
--> statement-breakpoint
ALTER TABLE "app_private"."login_limit" ENABLE ROW LEVEL SECURITY;