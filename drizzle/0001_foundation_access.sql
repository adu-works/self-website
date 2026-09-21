-- Runtime only reads the foundation marker; migration owner remains responsible for schema changes.
-- No business permissions are implied by this bootstrap grant.
REVOKE ALL ON SCHEMA app_private FROM PUBLIC;
--> statement-breakpoint
REVOKE ALL ON TABLE app_private.installation FROM PUBLIC;
--> statement-breakpoint
GRANT USAGE ON SCHEMA app_private TO self_runtime;
--> statement-breakpoint
GRANT SELECT ON TABLE app_private.installation TO self_runtime;
--> statement-breakpoint
CREATE POLICY foundation_runtime_read ON app_private.installation FOR SELECT TO self_runtime USING (true);
--> statement-breakpoint
INSERT INTO app_private.installation(id) VALUES (1);
