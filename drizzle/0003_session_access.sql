-- Backend runtime sees private session digests. This is not a per-visitor database identity.
-- Identity proof and owner authorization stay in the server service; no browser DB grants exist.
REVOKE ALL ON TABLE app_private.sessions FROM PUBLIC;
--> statement-breakpoint
GRANT SELECT ON TABLE app_private.sessions TO self_runtime;
--> statement-breakpoint
GRANT INSERT (token_hash, csrf_hash, subject, created_at, expires_at) ON app_private.sessions TO self_runtime;
--> statement-breakpoint
GRANT UPDATE (revoked_at) ON app_private.sessions TO self_runtime;
--> statement-breakpoint
CREATE POLICY sessions_runtime_read ON app_private.sessions FOR SELECT TO self_runtime USING (true);
--> statement-breakpoint
CREATE POLICY sessions_runtime_insert ON app_private.sessions FOR INSERT TO self_runtime WITH CHECK (revoked_at IS NULL);
--> statement-breakpoint
CREATE POLICY sessions_runtime_revoke ON app_private.sessions FOR UPDATE TO self_runtime USING (revoked_at IS NULL) WITH CHECK (revoked_at IS NOT NULL);
