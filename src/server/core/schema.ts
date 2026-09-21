/** Private migration sentinel only. F00 adds no article, account, order or AI tables.
 * A singleton makes readiness distinguish an empty database from an applied migration.
 */
import { sql } from "drizzle-orm";
import { pgSchema, smallint, timestamp, check } from "drizzle-orm/pg-core";
export const privateSchema = pgSchema("app_private");
export const installation = privateSchema
  .table(
    "installation",
    {
      id: smallint("id").primaryKey(),
      createdAt: timestamp("created_at", { withTimezone: true })
        .defaultNow()
        .notNull(),
    },
    (table) => [check("installation_singleton", sql`${table.id} = 1`)],
  )
  .enableRLS();
