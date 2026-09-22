/** Thin Node HTTP entry; auth/runtime owns dependency wiring and safe responses. */
import { authRoute } from "../../../../server/auth/runtime";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function POST(request: Request) {
  return authRoute("logout", request);
}
