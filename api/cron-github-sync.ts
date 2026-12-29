
import "dotenv/config";

import {
  refreshGitHubContributions,
} from "../src/services/github-contributions.service.js";

export async function GET(request: Request): Promise<Response> {
  const cronSecret = process.env.CRON_SECRET;

  const authorization = request.headers.get("authorization");

  if (
    !cronSecret ||
    authorization !== `Bearer ${cronSecret}`
  ) {
    return Response.json(
      { status: "error", message: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const username = process.env.GITHUB_USERNAME;

    if (!username) {
      return Response.json(
        { status: "error", message: "GitHub username not configured" },
        { status: 500 }
      );
    }

    const data = await refreshGitHubContributions(username);

    return Response.json({
      status: "ok",
      message: "GitHub contributions synced successfully",
      username: data.username,
      totalContributions: data.totalContributions,
      currentStreak: data.currentStreak,
      longestStreak: data.longestStreak,
      daysSynced: data.dailyContributions.length,
      syncedAt: data.fetchedAt,
    });
  } catch (error) {
    console.error("GitHub cron sync error:", error);

    return Response.json(
      {
        status: "error",
        message: error instanceof Error
          ? error.message
          : "Unknown error",
      },
      { status: 500 }
    );
  }
}

