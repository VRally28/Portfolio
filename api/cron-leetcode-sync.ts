
import "dotenv/config";

import {
  refreshLeetCodeData,
} from "../src/services/leetcode.service.js";

export async function GET(request: Request): Promise<Response> {
  const cronSecret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");

  if (!cronSecret || authorization !== `Bearer ${cronSecret}`) {
    return Response.json(
      {
        status: "error",
        message: "Unauthorized",
      },
      { status: 401 }
    );
  }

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

    const data = await refreshLeetCodeData(username);

    return Response.json({
      status: "ok",
      message: "LeetCode data synced successfully",
      username: data.username,
      totalSolved: data.totalSolved,
      submissionDaysSynced: data.submissionCalendar.length,
      syncedAt: data.fetchedAt,
    });
  } catch (error) {
    console.error("LeetCode cron sync error:", error);

    return Response.json(
      {
        status: "error",
        message:
          error instanceof Error
            ? error.message
            : "LeetCode sync failed",
      },
      { status: 500 }
    );
  }
}
