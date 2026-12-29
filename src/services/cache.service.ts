
import { redis } from "../config/redis.js";

const ACTIVITY_CACHE_PATTERN = "coding-dashboard:activity:*";

export async function invalidateActivityCache(): Promise<void> {
  try {
    let cursor = 0;

    do {
      const [nextCursor, keys] = await redis.scan(cursor, {
        match: ACTIVITY_CACHE_PATTERN,
        count: 100,
      });

      cursor = Number(nextCursor);

      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } while (cursor !== 0);

  } catch (error) {
    console.error("Activity cache invalidation failed:", error);
  }
}
