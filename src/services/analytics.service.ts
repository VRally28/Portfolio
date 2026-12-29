
import { getUnifiedActivity } from "./activity.service.js";

export async function getDashboardAnalytics() {
  const github = process.env.GITHUB_USERNAME;
  const codechef = process.env.CODECHEF_USERNAME;
  const leetcode = process.env.LEETCODE_USERNAME;

  if (!github || !codechef || !leetcode) {
    throw new Error("Platform usernames are not configured");
  }

  const activity = await getUnifiedActivity(
    { github, codechef, leetcode },
    365
  );

  const monthlyMap = new Map<
    string,
    {
      month: string;
      github: number;
      codechef: number;
      leetcode: number;
      total: number;
      activeDays: number;
    }
  >();

  for (const day of activity) {
    const month = day.date.slice(0, 7);

    if (!monthlyMap.has(month)) {
      monthlyMap.set(month, {
        month,
        github: 0,
        codechef: 0,
        leetcode: 0,
        total: 0,
        activeDays: 0,
      });
    }

    const record = monthlyMap.get(month)!;

    record.github += day.github;
    record.codechef += day.codechef;
    record.leetcode += day.leetcode;
    record.total += day.total;

    if (day.active) {
      record.activeDays++;
    }
  }

  const monthlyActivity = Array.from(monthlyMap.values());

  const totalByPlatform = {
    github: activity.reduce((sum, day) => sum + day.github, 0),
    codechef: activity.reduce((sum, day) => sum + day.codechef, 0),
    leetcode: activity.reduce((sum, day) => sum + day.leetcode, 0),
  };

  const totalActivity = activity.reduce(
    (sum, day) => sum + day.total,
    0
  );

  const activeDays = activity.filter(
    (day) => day.active
  ).length;

  const mostActiveDay = activity.reduce(
    (best, day) => day.total > best.total ? day : best,
    activity[0]!
  );

  const mostActiveMonth = monthlyActivity.reduce(
    (best, month) => month.total > best.total ? month : best,
    monthlyActivity[0]!
  );

  return {
    summary: {
      totalActivity,
      activeDays,
      inactiveDays: activity.length - activeDays,
      averageActivityPerActiveDay:
        activeDays > 0
          ? Number((totalActivity / activeDays).toFixed(2))
          : 0,
      mostActiveDay,
      mostActiveMonth,
    },

    platformDistribution: {
      ...totalByPlatform,
      percentages: {
        github: totalActivity
          ? Number((totalByPlatform.github / totalActivity * 100).toFixed(1))
          : 0,
        codechef: totalActivity
          ? Number((totalByPlatform.codechef / totalActivity * 100).toFixed(1))
          : 0,
        leetcode: totalActivity
          ? Number((totalByPlatform.leetcode / totalActivity * 100).toFixed(1))
          : 0,
      },
    },

    monthlyActivity,
    generatedAt: new Date().toISOString(),
  };
}
