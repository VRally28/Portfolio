
import "dotenv/config";
import { getLeetCodeData } from "../src/services/leetcode.service.js";

export async function GET(): Promise<Response> {
  try {
    const username = process.env.LEETCODE_USERNAME;

    if (!username) {
      return Response.json(
        {
          status: "error",
          message: "LeetCode username not configured",
        },
        { status: 500 }
      );
    }

    const data = await getLeetCodeData(username);

    return Response.json({
      status: "ok",
      source: "leetcode-graphql",
      cachedFor: "6 hours",
      data,
    });
  } catch (error) {
    console.error("LeetCode API error:", error);

    return Response.json(
      {
        status: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to fetch LeetCode data",
      },
      { status: 502 }
    );
  }
}
