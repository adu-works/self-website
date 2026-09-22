import type { NextConfig } from "next";
import { parseDeploymentEnv } from "./src/server/core/deployment";
import { parseServerEnv } from "./src/server/core/env";
// Fail before Next opens its HTTP listener; instrumentation alone can leave a failed worker alive.
parseServerEnv(process.env);
// Next has loaded dotenv here; reject migration credentials introduced after the launcher check.
if (process.env.DEPLOYMENT_MODE === "node") parseDeploymentEnv(process.env);
const config: NextConfig = { poweredByHeader: false };
export default config;
