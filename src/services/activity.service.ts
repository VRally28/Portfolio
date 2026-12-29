
import { redis } from "../config/redis.js";
import { supabase } from "../config/supabase.js";

export interface UnifiedActivityDay {
  date: string;
  github: number;
  codechef: number;
  leetcode: number;
  total: number;
  active: boolean;
}

const CACHE_TTL = 900; // 15 minutes

export async function getUnifiedActivity(
  username: {
    github: string;
    codechef: string;
    leetcode: string;
  },
  days = 365
): Promise<UnifiedActivityDay[]> {
  const cacheKey = [
    "coding-dashboard",
    "activity",
    username.github,
    username.codechef,
    username.leetcode,
    days,
  ].join(":");

  // Try Redis first.
  try {
    const cached = await redis.get<UnifiedActivityDay[]>(cacheKey);

    if (cached) {
      return cached;
    }
  } catch (error) {
    console.error("Activity Redis read failed:", error);
  }

  const startDate = new Date();
  startDate.setUTCHours(0, 0, 0, 0);
  startDate.setUTCDate(startDate.getUTCDate() - (days - 1));

  const start = startDate.toISOString().slice(0, 10);
  const end = new Date().toISOString().slice(0, 10);

  const [
    githubResult,
    codechefResult,
    leetcodeResult,
  ] = await Promise.all([
    supabase
      .from("github_contribution_days")
      .select("activity_date, contributions")
      .eq("username", username.github)
      .gte("activity_date", start)
      .lte("activity_date", end),

    supabase
      .from("codechef_submission_days")
      .select("activity_date, submissions")
      .eq("username", username.codechef)
      .gte("activity_date", start)
      .lte("activity_date", end),

    supabase
      .from("leetcode_submission_days")
      .select("activity_date, submissions")
      .eq("username", username.leetcode)
      .gte("activity_date", start)
      .lte("activity_date", end),
  ]);

  if (githubResult.error) {
    throw new Error("Unable to fetch GitHub activity");
  }

  if (codechefResult.error) {
    throw new Error("Unable to fetch CodeChef activity");
  }

  if (leetcodeResult.error) {
    throw new Error("Unable to fetch LeetCode activity");
  }

  const activityMap = new Map<string, UnifiedActivityDay>();

  for (let i = 0; i < days; i++) {
    const date = new Date(startDate);
    date.setUTCDate(date.getUTCDate() + i);

    const dateKey = date.toISOString().slice(0, 10);

    activityMap.set(dateKey, {
      date: dateKey,
      github: 0,
      codechef: 0,
      leetcode: 0,
      total: 0,
      active: false,
    });
  }

  for (const item of githubResult.data ?? []) {
    const day = activityMap.get(item.activity_date);
    if (day) day.github = item.contributions;
  }

  for (const item of codechefResult.data ?? []) {
    const day = activityMap.get(item.activity_date);
    if (day) day.codechef = item.submissions;
  }

  for (const item of leetcodeResult.data ?? []) {
    const day = activityMap.get(item.activity_date);
    if (day) day.leetcode = item.submissions;
  }

  const activity = Array.from(activityMap.values()).map((day) => {
    const total = day.github + day.codechef + day.leetcode;

    return {
      ...day,
      total,
      active: total > 0,
    };
  });

  // Cache the completed activity dataset.
  try {
    await redis.set(cacheKey, activity, {
      ex: CACHE_TTL,
    });
  } catch (error) {
    console.error("Activity Redis write failed:", error);
  }

  return activity;
}
