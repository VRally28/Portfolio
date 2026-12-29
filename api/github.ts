
import "dotenv/config";
import { getGitHubData } from "../src/services/github.service.js";

export async function GET(_request: Request): Promise<Response> {
  try {
    const username = process.env.GITHUB_USERNAME;

    if (!username) {
      return Response.json(
        { status: "error", message: "GitHub username not configured" },
        { status: 500 }
      );
    }

    const data = await getGitHubData(username);

    return Response.json({
      status: "ok",
      source: "github",
      cachedFor: "15 minutes",
      data,
    });
  } catch (error) {
    console.error("GitHub API error:", error);

    const message =
      error instanceof Error ? error.message : "Unknown error";

    const statusCode = message === "GitHub user not found" ? 404 : 502;

    return Response.json(
      {
        status: "error",
        source: "github",
        message,
      },
      { status: statusCode }
    );
  }
}
