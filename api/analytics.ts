
import "dotenv/config";

import {
  getDashboardAnalytics,
} from "../src/services/analytics.service.js";

export async function GET(): Promise<Response> {
  try {
    const analytics = await getDashboardAnalytics();

    return Response.json({
      status: "ok",
      data: analytics,
    });
  } catch (error) {
    console.error("Analytics API error:", error);

    return Response.json(
      {
        status: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to fetch analytics",
      },
      { status: 502 }
    );
  }
}
