
import { getGitHubData } from "./github.service.js";
import {
  getGitHubContributions,
} from "./github-contributions.service.js";
import { getCodeChefData } from "./codechef.service.js";
import { getLeetCodeData } from "./leetcode.service.js";
import { getUnifiedActivity } from "./activity.service.js";

export async function getDashboardStatistics() {
  const githubUsername = process.env.GITHUB_USERNAME;
  const codechefUsername = process.env.CODECHEF_USERNAME;
  const leetcodeUsername = process.env.LEETCODE_USERNAME;

  if (!githubUsername || !codechefUsername || !leetcodeUsername) {
    throw new Error("Platform usernames are not configured");
  }

  const [
    github,
    githubContributions,
    codechef,
    leetcode,
    activity,
  ] = await Promise.all([
    getGitHubData(githubUsername),
    getGitHubContributions(githubUsername),
    getCodeChefData(codechefUsername),
    getLeetCodeData(leetcodeUsername),
    getUnifiedActivity({
      github: githubUsername,
      codechef: codechefUsername,
      leetcode: leetcodeUsername,
    }),
  ]);

  const totalProblemsSolved =
    codechef.problemsSolved !== null
      ? codechef.problemsSolved + leetcode.totalSolved
      : leetcode.totalSolved;

  const activeDays = activity.filter(
    (day) => day.active
  ).length;

  const totalActivity = activity.reduce(
    (sum, day) => sum + day.total,
    0
  );

  return {
    overview: {
      totalProblemsSolved,
      githubContributions: githubContributions.totalContributions,
      totalActiveDays: activeDays,
      totalActivity,
      githubRepositories: github.publicRepos,
      githubFollowers: github.followers,
    },

    platforms: {
      github: {
        username: github.username,
        repositories: github.publicRepos,
        followers: github.followers,
        following: github.following,
        totalContributions: githubContributions.totalContributions,
        currentStreak: githubContributions.currentStreak,
        longestStreak: githubContributions.longestStreak,
        profileUrl: github.profileUrl,
      },

      codechef: {
        username: codechef.username,
        problemsSolved: codechef.problemsSolved,
        rating: codechef.rating,
        stars: codechef.stars,
        globalRank: codechef.globalRank,
        countryRank: codechef.countryRank,
        profileUrl: `https://www.codechef.com/users/${codechef.username}`,
      },

      leetcode: {
        username: leetcode.username,
        ranking: leetcode.ranking,
        totalSolved: leetcode.totalSolved,
        easySolved: leetcode.easySolved,
        mediumSolved: leetcode.mediumSolved,
        hardSolved: leetcode.hardSolved,
        currentStreak: leetcode.currentStreak,
        longestStreak: leetcode.longestStreak,
        totalActiveDays: leetcode.totalActiveDays,
        profileUrl: `https://leetcode.com/u/${leetcode.username}/`,
      },
    },

    activity: {
      totalDays: activity.length,
      activeDays,
      totalActivity,
    },

    generatedAt: new Date().toISOString(),
  };
}
