/** Cheap process liveness only. No DB queries, credentials or dependency diagnostics are exposed.
 * Database readiness remains the private db:check CLI; this endpoint does not claim business readiness.
 */
export const runtime = "nodejs";
export function GET() {
  return Response.json(
    { status: "ok" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
