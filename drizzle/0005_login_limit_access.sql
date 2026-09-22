-- One server-wide bucket. Runtime cannot create arbitrary counters or delete the row.
REVOKE ALL ON TABLE app_private.login_limit FROM PUBLIC;
--> statement-breakpoint
GRANT SELECT ON app_private.login_limit TO self_runtime;
--> statement-breakpoint
GRANT UPDATE (window_started_at, attempts) ON app_private.login_limit TO self_runtime;
--> statement-breakpoint
CREATE POLICY login_limit_read ON app_private.login_limit FOR SELECT TO self_runtime USING (true);
--> statement-breakpoint
CREATE POLICY login_limit_update ON app_private.login_limit FOR UPDATE TO self_runtime USING (true) WITH CHECK (true);
--> statement-breakpoint
INSERT INTO app_private.login_limit(id,window_started_at,attempts) VALUES (1, '1970-01-01T00:00:00Z', 0);
