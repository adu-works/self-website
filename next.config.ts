import type { NextConfig } from "next";
import { parseServerEnv } from "./src/server/core/env";
// Fail before Next opens its HTTP listener; instrumentation alone can leave a failed worker alive.
parseServerEnv(process.env);
const config: NextConfig = { poweredByHeader: false };
export default config;
