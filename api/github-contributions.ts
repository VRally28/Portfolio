
import "dotenv/config";

import {
  getGitHubContributions,
} from "../src/services/github-contributions.service.js";

export async function GET(_request: Request): Promise<Response> {
  try {
    const username = process.env.GITHUB_USERNAME;

    if (!username) {
      return Response.json(
        { status: "error", message: "GitHub username not configured" },
        { status: 500 }
      );
    }

    const data = await getGitHubContributions(username);

    return Response.json({
      status: "ok",
      source: "github-graphql",
      cachedFor: "6 hours",
      data,
    });
  } catch (error) {
    console.error("GitHub contribution error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Unknown error";

    return Response.json(
      {
        status: "error",
        source: "github-graphql",
        message,
      },
      { status: 502 }
    );
  }
}
