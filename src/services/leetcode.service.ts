
import { redis } from "../config/redis.js";
import { supabase } from "../config/supabase.js";
import { invalidateActivityCache } from "./cache.service.js";
import {
  fetchLeetCodeData,
  type LeetCodeData,
} from "../adapters/leetcode.js";

const CACHE_TTL = 21600; // 6 hours

function getCacheKey(username: string) {
  return `coding-dashboard:leetcode:${username}`;
}

export async function refreshLeetCodeData(
  username: string
): Promise<LeetCodeData> {
  const data = await fetchLeetCodeData(username);

  // Save daily submission activity.
  if (data.submissionCalendar.length > 0) {
    const records = data.submissionCalendar.map((day) => ({
      username: data.username,
      activity_date: day.date,
      submissions: day.submissions,
      updated_at: new Date().toISOString(),
    }));

    const { error } = await supabase
      .from("leetcode_submission_days")
      .upsert(records, {
        onConflict: "username,activity_date",
      });

    if (error) {
      console.error("LeetCode submission history error:", error.message);
      throw new Error("Unable to save LeetCode submission history");
    }
  }

  // Save daily profile snapshot.
  const snapshotDate = new Date().toISOString().slice(0, 10);

  const { error: profileError } = await supabase
    .from("leetcode_profile_snapshots")
    .upsert(
      {
        username: data.username,
        total_solved: data.totalSolved,
        easy_solved: data.easySolved,
        medium_solved: data.mediumSolved,
        hard_solved: data.hardSolved,
        ranking: data.ranking,
        total_active_days: data.totalActiveDays,
        snapshot_date: snapshotDate,
      },
      {
        onConflict: "username,snapshot_date",
      }
    );

  if (profileError) {
    console.error("LeetCode profile history error:", profileError.message);
    throw new Error("Unable to save LeetCode profile history");
  }
  await invalidateActivityCache();

  // Update Redis after successful database writes.
  try {
    await redis.set(getCacheKey(username), data, {
      ex: CACHE_TTL,
    });
  } catch (error) {
    console.error("LeetCode Redis write failed:", error);
  }

  return data;
}

export async function getLeetCodeData(
  username: string
): Promise<LeetCodeData> {
  try {
    const cached = await redis.get<LeetCodeData>(
      getCacheKey(username)
    );

    if (cached) return cached;
  } catch (error) {
    console.error("LeetCode Redis read failed:", error);
  }

  return refreshLeetCodeData(username);
}

