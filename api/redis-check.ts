
import { redis } from "../src/config/redis.js";

export async function GET(_request: Request): Promise<Response> {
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
