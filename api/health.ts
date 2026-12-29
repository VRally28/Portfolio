import "dotenv/config";

import { supabase } from "../src/config/supabase.js";
import { redis } from "../src/config/redis.js";

async function checkDatabase(): Promise<Response> {
  try {
    const { data, error } = await supabase
      .from("platform_profiles")
      .select("id")
      .limit(1);

    if (error) {
      console.error("Supabase connection error:", error.message);

      return Response.json(
        { status: "error", message: "Database connection failed" },
        { status: 500 }
      );
    }

    return Response.json({
      status: "ok",
      message: "Supabase connected successfully",
      database: "reachable",
      recordsFound: data.length
    });
  } catch (error) {
    console.error("Database check failed:", error);

    return Response.json(
      { status: "error", message: "Database connection failed" },
      { status: 500 }
    );
  }
}

async function checkRedis(): Promise<Response> {
  try {
    const testKey = "coding-dashboard:connection-test";

    await redis.set(testKey, "Redis connected successfully", {
      ex: 60,
    });

    const result = await redis.get<string>(testKey);

    return Response.json({
      status: result === "Redis connected successfully" ? "ok" : "error",
      message: result,
      database: "reachable",
    });
  } catch (error) {
    console.error("Redis connection error:", error);

    return Response.json(
      {
        status: "error",
        message: "Redis connection failed",
      },
      { status: 500 }
    );
  }
}

export async function GET(request: Request): Promise<Response> {
  const check = new URL(request.url).searchParams.get("check");

  if (check === "database") {
    return checkDatabase();
  }
  if (check === "redis") {
    return checkRedis();
  }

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