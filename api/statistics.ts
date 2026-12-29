
import "dotenv/config";
import {
  getDashboardStatistics,
} from "../src/services/statistics.service.js";

export async function GET(): Promise<Response> {
  try {
    const statistics = await getDashboardStatistics();

    return Response.json({
      status: "ok",
      data: statistics,
    });
  } catch (error) {
    console.error("Statistics API error:", error);

    return Response.json(
      {
        status: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to fetch dashboard statistics",
      },
      { status: 502 }
    );
  }
}
