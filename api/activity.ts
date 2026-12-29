
import "dotenv/config";
import { getUnifiedActivity } from "../src/services/activity.service.js";

export async function GET(request: Request): Promise<Response> {
  try {
    const github = process.env.GITHUB_USERNAME;
    const codechef = process.env.CODECHEF_USERNAME;
    const leetcode = process.env.LEETCODE_USERNAME;

    if (!github || !codechef || !leetcode) {
      return Response.json(
        {
          status: "error",
          message: "Platform usernames are not configured",
        },
        { status: 500 }
      );
    }

    const url = new URL(request.url);
    const requestedDays = Number(url.searchParams.get("days") ?? 365);

    if (
      !Number.isInteger(requestedDays) ||
      requestedDays < 1 ||
      requestedDays > 365
    ) {
      return Response.json(
        {
          status: "error",
          message: "days must be an integer between 1 and 365",
        },
        { status: 400 }
      );
    }

    const activity = await getUnifiedActivity(
      {
        github,
        codechef,
        leetcode,
      },
      requestedDays
    );

    return Response.json({
      status: "ok",
      totalDays: activity.length,
      activeDays: activity.filter((day) => day.active).length,
      totalActivity: activity.reduce(
        (sum, day) => sum + day.total,
        0
      ),
      data: activity,
    });
  } catch (error) {
    console.error("Activity API error:", error);

    return Response.json(
      {
        status: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to fetch activity",
      },
      { status: 500 }
    );
  }
}
