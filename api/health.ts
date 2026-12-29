import "dotenv/config";

import { supabase } from "../src/config/supabase.js";
import { redis } from "../src/config/redis.js";

export async function GET(): Promise<Response> {
  const checks = {
    backend: "ok",
    supabase: "unknown",
    redis: "unknown",
    platformConfiguration: "unknown",
  };

  // Check Supabase
  try {
    const { error } = await supabase
      .from("platform_profiles")
      .select("id")
      .limit(1);

    checks.supabase = error ? "error" : "ok";
  } catch {
    checks.supabase = "error";
  }

  // Check Redis
  try {
    await redis.ping();
    checks.redis = "ok";
  } catch {
    checks.redis = "error";
  }

  // Check platform environment variables
  const configured =
    Boolean(process.env.GITHUB_USERNAME) &&
    Boolean(process.env.CODECHEF_USERNAME) &&
    Boolean(process.env.LEETCODE_USERNAME);

  checks.platformConfiguration = configured ? "ok" : "error";

  const allHealthy = Object.values(checks).every(
    (value) => value === "ok"
  );

  return Response.json(
    {
      status: allHealthy ? "ok" : "degraded",
      service: "Coding Dashboard Backend",
      checks,
      checkedAt: new Date().toISOString(),
    },
    {
      status: allHealthy ? 200 : 503,
    }
  );
}