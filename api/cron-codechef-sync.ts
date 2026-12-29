
import "dotenv/config";

import {
  refreshCodeChefData,
} from "../src/services/codechef.service.js";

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
    const username = process.env.CODECHEF_USERNAME;

    if (!username) {
      return Response.json(
        {
          status: "error",
          message: "CodeChef username not configured",
        },
        { status: 500 }
      );
    }

    const data = await refreshCodeChefData(username);

    return Response.json({
      status: "ok",
      message: "CodeChef data synced successfully",
      username: data.username,
      problemsSolved: data.problemsSolved,
      submissionDaysSynced: data.dailySubmissions.length,
      syncedAt: data.fetchedAt,
    });
  } catch (error) {
    console.error("CodeChef cron sync error:", error);

    return Response.json(
      {
        status: "error",
        message:
          error instanceof Error
            ? error.message
            : "CodeChef sync failed",
      },
      { status: 500 }
    );
  }
}
