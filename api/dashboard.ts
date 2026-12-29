
import "dotenv/config";

import { getGitHubData } from "../src/services/github.service.js";
import {
  getGitHubContributions,
} from "../src/services/github-contributions.service.js";
import { getCodeChefData } from "../src/services/codechef.service.js";
import { getLeetCodeData } from "../src/services/leetcode.service.js";

async function getPlatformData<T>(
  fetcher: () => Promise<T>
) {
  try {
    return {
      status: "ok",
      data: await fetcher(),
    };
  } catch (error) {
    console.error("Dashboard platform error:", error);

    return {
      status: "error",
      data: null,
      message:
        error instanceof Error
          ? error.message
          : "Unable to fetch platform data",
    };
  }
}

export async function GET(): Promise<Response> {
  const {
    GITHUB_USERNAME,
    CODECHEF_USERNAME,
    LEETCODE_USERNAME,
  } = process.env;

  if (!GITHUB_USERNAME || !CODECHEF_USERNAME || !LEETCODE_USERNAME) {
    return Response.json(
      {
        status: "error",
        message: "One or more platform usernames are not configured",
      },
      { status: 500 }
    );
  }

  const [
    github,
    githubContributions,
    codechef,
    leetcode,
  ] = await Promise.all([
    getPlatformData(() => getGitHubData(GITHUB_USERNAME)),
    getPlatformData(() => getGitHubContributions(GITHUB_USERNAME)),
    getPlatformData(() => getCodeChefData(CODECHEF_USERNAME)),
    getPlatformData(() => getLeetCodeData(LEETCODE_USERNAME)),
  ]);

  const platformResults = [
  {
    name: "github",
    status:
      github.status === "ok" &&
      githubContributions.status === "ok"
        ? "ok"
        : "error",
  },
  { name: "codechef", status: codechef.status },
  { name: "leetcode", status: leetcode.status },
];

const successfulRequests = platformResults.filter(
  (platform) => platform.status === "ok"
).length;

  return Response.json({
    status: successfulRequests === platformResults.length ? "ok" : "partial",
    platformsAvailable: successfulRequests,
    totalPlatforms: platformResults.length,
    fetchedAt: new Date().toISOString(),

    data: {
      github: {
        profile: github,
        contributions: githubContributions,
      },
      codechef,
      leetcode,
    },
  });
}
