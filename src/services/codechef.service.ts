
import { redis } from "../config/redis.js";
import { supabase } from "../config/supabase.js";
import { invalidateActivityCache } from "./cache.service.js";
import {
  fetchCodeChefData,
  type CodeChefData,
} from "../adapters/codechef.js";

const CACHE_TTL = 43200; // 12 hours

function getCacheKey(username: string) {
  return `coding-dashboard:codechef:v3:${username}`;
}

// Fetch fresh data and save it to Supabase and Redis.
export async function refreshCodeChefData(
  username: string
): Promise<CodeChefData> {
  const data = await fetchCodeChefData(username);

  // Save daily submission activity.
  if (data.dailySubmissions.length > 0) {
    const submissionRecords = data.dailySubmissions.map((day) => ({
      username: data.username,
      activity_date: day.date,
      submissions: day.value,
      updated_at: new Date().toISOString(),
    }));

    const { error } = await supabase
      .from("codechef_submission_days")
      .upsert(submissionRecords, {
        onConflict: "username,activity_date",
      });

    if (error) {
      console.error("CodeChef submission history error:", error.message);
      throw new Error("Unable to save CodeChef submission history");
    }
  }

  // Save daily profile snapshot.
  const snapshotDate = new Date().toISOString().slice(0, 10);

  const { error: profileError } = await supabase
    .from("codechef_profile_snapshots")
    .upsert(
      {
        username: data.username,
        name: data.name,
        country: data.country,
        institution: data.institution,
        problems_solved: data.problemsSolved,
        snapshot_date: snapshotDate,
      },
      {
        onConflict: "username,snapshot_date",
      }
    );

  if (profileError) {
    console.error("CodeChef profile history error:", profileError.message);
    throw new Error("Unable to save CodeChef profile history");
  }
  await invalidateActivityCache();

  // Update Redis only after successful database writes.
  try {
    await redis.set(getCacheKey(username), data, {
      ex: CACHE_TTL,
    });
  } catch (error) {
    console.error("CodeChef Redis write failed:", error);
  }

  return data;
}

// Read cached data, falling back to a fresh fetch.
export async function getCodeChefData(
  username: string
): Promise<CodeChefData> {
  try {
    const cached = await redis.get<CodeChefData>(
      getCacheKey(username)
    );

    if (cached) return cached;
  } catch (error) {
    console.error("CodeChef Redis read failed:", error);
  }

  return refreshCodeChefData(username);
}
