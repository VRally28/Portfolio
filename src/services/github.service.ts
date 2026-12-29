
import { redis } from "../config/redis.js";
import {
  fetchGitHubData,
  type GitHubData,
} from "../adapters/github.js";

const CACHE_TTL = 900; // 15 minutes

export async function getGitHubData(
  username: string
): Promise<GitHubData> {
  const cacheKey = `coding-dashboard:github:${username}`;

  // Try Redis first
  const cachedData = await redis.get<GitHubData>(cacheKey);

  if (cachedData) {
    return cachedData;
  }

  // Fetch fresh data from GitHub
  const githubData = await fetchGitHubData(username);

  // Store the result in Redis
  await redis.set(cacheKey, githubData, {
    ex: CACHE_TTL,
  });

  return githubData;
}
