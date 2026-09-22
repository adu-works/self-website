CREATE TABLE "app_private"."sessions" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"csrf_hash" text NOT NULL,
	"subject" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "session_token_hash" CHECK ("app_private"."sessions"."token_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "session_csrf_hash" CHECK ("app_private"."sessions"."csrf_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "session_lifetime" CHECK ("app_private"."sessions"."expires_at" > "app_private"."sessions"."created_at" AND "app_private"."sessions"."expires_at" <= "app_private"."sessions"."created_at" + interval '1 hour'),
	CONSTRAINT "session_revocation" CHECK ("app_private"."sessions"."revoked_at" IS NULL OR "app_private"."sessions"."revoked_at" >= "app_private"."sessions"."created_at")
);
--> statement-breakpoint
ALTER TABLE "app_private"."sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "sessions_expires_idx" ON "app_private"."sessions" USING btree ("expires_at");