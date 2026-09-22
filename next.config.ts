import type { NextConfig } from "next";
import { parseDeploymentEnv } from "./src/server/core/deployment";
import { parseServerEnv } from "./src/server/core/env";
// Fail before Next opens its HTTP listener; instrumentation alone can leave a failed worker alive.
parseServerEnv(process.env);
// Next has loaded dotenv here; reject migration credentials introduced after the launcher check.
if (process.env.DEPLOYMENT_MODE === "node") parseDeploymentEnv(process.env);
const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/admin/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
          {
            key: "Content-Security-Policy",
            value:
              "frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'",
          },
        ],
      },
    ];
  },
};
export default config;
