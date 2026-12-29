
export interface LeetCodeData {
  username: string;
  name: string | null;
  ranking: number | null;
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  totalQuestions: number;
  easyTotal: number;
  mediumTotal: number;
  hardTotal: number;
  currentStreak: number;
  longestStreak: number;
  totalActiveDays: number;
  submissionCalendar: {
    date: string;
    submissions: number;
  }[];
  recentSubmissions: {
    title: string;
    titleSlug: string;
    timestamp: number;
  }[];
  fetchedAt: string;
}

const LEETCODE_GRAPHQL =
  "https://leetcode.com/graphql";

const PROFILE_QUERY = `
query userProfile($username: String!) {
  allQuestionsCount {
    difficulty
    count
  }

  matchedUser(username: $username) {
    username

    profile {
      realName
      ranking
    }

    submitStats {
      acSubmissionNum {
        difficulty
        count
      }
    }

    userCalendar {
      streak
      totalActiveDays
      submissionCalendar
    }
  }

  recentAcSubmissionList(username: $username, limit: 20) {
    title
    titleSlug
    timestamp
  }
}
`;

interface GraphQLResponse {
  data?: {
    allQuestionsCount: {
      difficulty: string;
      count: number;
    }[];

    matchedUser: {
      username: string;
      profile: {
        realName: string | null;
        ranking: number | null;
      };
      submitStats: {
        acSubmissionNum: {
          difficulty: string;
          count: number;
        }[];
      };
      userCalendar: {
        streak: number;
        totalActiveDays: number;
        submissionCalendar: string;
      };
    } | null;

    recentAcSubmissionList: {
      title: string;
      titleSlug: string;
      timestamp: string;
    }[];
  };

  errors?: {
    message: string;
  }[];
}

export async function fetchLeetCodeData(
  username: string
): Promise<LeetCodeData> {
  const response = await fetch(LEETCODE_GRAPHQL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "Mozilla/5.0",
      Referer: "https://leetcode.com",
    },
    body: JSON.stringify({
      query: PROFILE_QUERY,
      variables: { username },
    }),
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    throw new Error(
      `LeetCode returned HTTP ${response.status}`
    );
  }

  const result =
    (await response.json()) as GraphQLResponse;

  const user = result.data?.matchedUser;

  if (!user) {
    throw new Error(
      result.errors?.[0]?.message ??
      "LeetCode user not found"
    );
  }

  const solved = user.submitStats.acSubmissionNum;
  const totals = result.data?.allQuestionsCount ?? [];

  const getCount = (
    list: { difficulty: string; count: number }[],
    difficulty: string
  ) =>
    list.find((item) => item.difficulty === difficulty)
      ?.count ?? 0;

  let calendar: Record<string, number> = {};

  try {
    calendar = JSON.parse(
      user.userCalendar.submissionCalendar || "{}"
    );
  } catch {
    console.warn("Unable to parse LeetCode calendar");
  }

  const submissionCalendar = Object.entries(calendar)
    .map(([timestamp, submissions]) => ({
      date: new Date(Number(timestamp) * 1000)
        .toISOString()
        .slice(0, 10),
      submissions,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    username: user.username,
    name: user.profile.realName,
    ranking: user.profile.ranking,

    totalSolved: getCount(solved, "All"),
    easySolved: getCount(solved, "Easy"),
    mediumSolved: getCount(solved, "Medium"),
    hardSolved: getCount(solved, "Hard"),

    totalQuestions: getCount(totals, "All"),
    easyTotal: getCount(totals, "Easy"),
    mediumTotal: getCount(totals, "Medium"),
    hardTotal: getCount(totals, "Hard"),

    currentStreak: user.userCalendar.streak,
    longestStreak: 0,
    totalActiveDays: user.userCalendar.totalActiveDays,

    submissionCalendar,

    recentSubmissions:
      (result.data?.recentAcSubmissionList ?? []).map(
        (item) => ({
          title: item.title,
          titleSlug: item.titleSlug,
          timestamp: Number(item.timestamp),
        })
      ),

    fetchedAt: new Date().toISOString(),
  };
}
