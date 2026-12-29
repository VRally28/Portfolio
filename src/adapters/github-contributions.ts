
const GITHUB_GRAPHQL_URL = "https://api.github.com/graphql";

interface ContributionDay {
  date: string;
  contributionCount: number;
  contributionLevel: string;
  weekday: number;
}

interface ContributionWeek {
  contributionDays: ContributionDay[];
}

interface GitHubGraphQLResponse {
  data?: {
    user: {
      login: string;
      contributionsCollection: {
        contributionCalendar: {
          totalContributions: number;
          weeks: ContributionWeek[];
        };
      };
    } | null;
  };
  errors?: Array<{ message: string }>;
}

export interface DailyContribution {
  date: string;
  contributions: number;
  level: number;
}

export interface GitHubContributionData {
  username: string;
  totalContributions: number;
  currentStreak: number;
  longestStreak: number;
  dailyContributions: DailyContribution[];
  fetchedAt: string;
}

// GitHub contribution level mapping
const contributionLevels: Record<string, number> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

function getStreaks(days: DailyContribution[]) {
  const activeDates = new Set(
    days
      .filter((day) => day.contributions > 0)
      .map((day) => day.date)
  );

  const sortedDates = [...activeDates].sort();

  let longestStreak = 0;
  let streak = 0;
  let previousDate: Date | null = null;

  for (const dateString of sortedDates) {
    const currentDate = new Date(`${dateString}T00:00:00Z`);

    if (
      previousDate &&
      currentDate.getTime() - previousDate.getTime() === 86400000
    ) {
      streak++;
    } else {
      streak = 1;
    }

    longestStreak = Math.max(longestStreak, streak);
    previousDate = currentDate;
  }

  const today = new Date().toISOString().slice(0, 10);

  const yesterday = new Date(Date.now() - 86400000)
    .toISOString()
    .slice(0, 10);

  let currentStreak = 0;

  const lastActiveDate = activeDates.has(today)
    ? today
    : activeDates.has(yesterday)
      ? yesterday
      : null;

  if (lastActiveDate) {
    let cursor = new Date(`${lastActiveDate}T00:00:00Z`);

    while (activeDates.has(cursor.toISOString().slice(0, 10))) {
      currentStreak++;

      cursor = new Date(cursor.getTime() - 86400000);
    }
  }

  return { currentStreak, longestStreak };
}

export async function fetchGitHubContributions(
  username: string
): Promise<GitHubContributionData> {
  const token = process.env.GITHUB_TOKEN;

  if (!token) {
    throw new Error("GITHUB_TOKEN is not configured");
  }

  const to = new Date();
  const from = new Date(to);

  from.setUTCDate(from.getUTCDate() - 364);

  const query = `
    query ContributionCalendar(
      $username: String!
      $from: DateTime!
      $to: DateTime!
    ) {
      user(login: $username) {
        login
        contributionsCollection(from: $from, to: $to) {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
                weekday
              }
            }
          }
        }
      }
    }
  `;

  const response = await fetch(GITHUB_GRAPHQL_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "coding-dashboard-backend",
    },
    body: JSON.stringify({
      query,
      variables: {
        username,
        from: from.toISOString(),
        to: to.toISOString(),
      },
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`GitHub GraphQL error: ${response.status}`);
  }

  const result =
    await response.json() as GitHubGraphQLResponse;

  const firstError = result.errors?.[0];

  if (firstError) {
    throw new Error(firstError.message);
  }

  const user = result.data?.user;

  if (!user) {
    throw new Error("GitHub user not found");
  }

  const calendar =
    user.contributionsCollection.contributionCalendar;

  const dailyContributions: DailyContribution[] =
    calendar.weeks.flatMap((week) =>
      week.contributionDays.map((day) => ({
        date: day.date,
        contributions: day.contributionCount,
        level: contributionLevels[day.contributionLevel] ?? 0,
      }))
    );

  const streaks = getStreaks(dailyContributions);

  return {
    username: user.login,
    totalContributions: calendar.totalContributions,
    ...streaks,
    dailyContributions,
    fetchedAt: new Date().toISOString(),
  };
}
