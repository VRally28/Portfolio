
import * as cheerio from "cheerio";

export interface CodeChefData {
  username: string;
  name: string | null;
  country: string | null;
  institution: string | null;
  rating: number | null;
  stars: number;
  globalRank: number | null;
  countryRank: number | null;
  problemsSolved: number | null;
  ratingHistory: unknown[];
  dailySubmissions: { date: string; value: number }[];
  fetchedAt: string;
}

export async function fetchCodeChefData(
  username: string
): Promise<CodeChefData> {
  const response = await fetch(
    `https://www.codechef.com/users/${encodeURIComponent(username)}`,
    {
      headers: {
        "User-Agent": "Mozilla/5.0",
        Accept: "text/html",
      },
      signal: AbortSignal.timeout(15000),
    }
  );

  if (response.status === 404) {
    throw new Error("CodeChef profile not found");
  }

  if (!response.ok) {
    throw new Error(`CodeChef returned ${response.status}`);
  }

  const html = await response.text();
  const $ = cheerio.load(html);

  const text = (selector: string) =>
    $(selector).first().text().trim() || null;

  function extractJSON(name: string): unknown {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const match = html.match(
      new RegExp(
        `(?:var|let|const)\\s+${escaped}\\s*=\\s*(\\[[\\s\\S]*?\\]|\\{[\\s\\S]*?\\})\\s*;`
      )
    );

    if (!match?.[1]) return null;

    try {
      return JSON.parse(match[1]);
    } catch {
      return null;
    }
  }

  // Institution
  const institutionMatch = $("body")
    .text()
    .match(/Institution:\s*([^\n]+)/i);

  const institution = institutionMatch?.[1]?.trim() ?? null;

  // Rating information
  const ratingText = text(".rating-number");
  const starsText = text(".rating");

  const rankElements = $(".rating-ranks strong")
    .map((_, el) => $(el).text().replace(/,/g, "").trim())
    .get();

  // Rating history and submissions
  const ratingHistoryRaw = extractJSON("all_rating");
  const submissionsRaw = extractJSON("userDailySubmissionsStats");

  const ratingHistory = Array.isArray(ratingHistoryRaw)
    ? ratingHistoryRaw
    : [];

  const dailySubmissions = Array.isArray(submissionsRaw)
    ? submissionsRaw.map((item: any) => ({
        date: String(item.date),
        value: Number(item.value ?? 0),
      }))
    : [];

  // Problems solved
  const solvedMatch =
    html.match(
      /Total Problems Solved\s*<\/[^>]+>\s*<[^>]*>\s*(\d+)/i
    ) ||
    html.match(/Total Problems Solved[^0-9]{0,100}(\d+)/i);

  // Targeted debugging
  console.log("CodeChef rating HTML:", {
    ratingNumber: $(".rating-number").length,
    rating: $(".rating").length,
    rankStats: $(".rank-stats").text().trim(),
    ratingTitle: $(".rating-title-container").text().trim(),
  });

  return {
    username,
    name: text(".h2-style"),
    country: text(".user-country-name"),
    institution:
      institution && !/view details/i.test(institution)
        ? institution
        : null,
    rating: ratingText
      ? Number(ratingText.replace(/,/g, ""))
      : null,
    stars: starsText?.match(/\d+/)
      ? Number(starsText.match(/\d+/)![0])
      : 0,
    globalRank: rankElements[0]
      ? Number(rankElements[0])
      : null,
    countryRank: rankElements[1]
      ? Number(rankElements[1])
      : null,
    problemsSolved: solvedMatch
      ? Number(solvedMatch[1])
      : null,
    ratingHistory,
    dailySubmissions,
    fetchedAt: new Date().toISOString(),
  };
}
