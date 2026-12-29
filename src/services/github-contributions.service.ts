
import { redis } from "../config/redis.js";
import { supabase } from "../config/supabase.js";
import { invalidateActivityCache } from "./cache.service.js";
import {
  fetchGitHubContributions,
  type GitHubContributionData,
} from "../adapters/github-contributions.js";

const CACHE_TTL = 21600;

export async function refreshGitHubContributions(
  username: string
): Promise<GitHubContributionData> {
  // Always fetch fresh data from GitHub
  const data = await fetchGitHubContributions(username);

  const records = data.dailyContributions.map((day) => ({
    username: data.username,
    activity_date: day.date,
    contributions: day.contributions,
    contribution_level: day.level,
    updated_at: new Date().toISOString(),
  }));

  // Save/update Supabase records
  const { error } = await supabase
    .from("github_contribution_days")
    .upsert(records, {
      onConflict: "username,activity_date",
    });

  if (error) {
    console.error("Supabase error:", error.message);
    throw new Error("Unable to save GitHub contribution history");
  }
  await invalidateActivityCache();

  // Update Redis only after successful database storage
  const cacheKey =
    `coding-dashboard:github:contributions:${username}`;

  await redis.set(cacheKey, data, {
    ex: CACHE_TTL,
  });

  return data;
}

export async function getGitHubContributions(
  username: string
): Promise<GitHubContributionData> {
  const cacheKey =
    `coding-dashboard:github:contributions:${username}`;

  const cached =
    await redis.get<GitHubContributionData>(cacheKey);

  if (cached) {
    return cached;
  }

  return refreshGitHubContributions(username);
}
