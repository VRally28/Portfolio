
import "dotenv/config";
import { getCodeChefData } from "../src/services/codechef.service.js";

export async function GET(): Promise<Response> {
  try {
    const username = process.env.CODECHEF_USERNAME;

    if (!username) {
      return Response.json(
        { status: "error", message: "CodeChef username not configured" },
        { status: 500 }
      );
    }

    const data = await getCodeChefData(username);

    return Response.json({
      status: "ok",
      source: "codechef-profile",
      cachedFor: "12 hours",
      data,
    });
  } catch (error) {
    console.error("CodeChef API error:", error);

    return Response.json(
      {
        status: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to fetch CodeChef data",
      },
      { status: 502 }
    );
  }
}
