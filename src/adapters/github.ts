
const GITHUB_API = "https://api.github.com";

interface GitHubProfileResponse {
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  bio: string | null;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string;
}

interface GitHubRepositoryResponse {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  updated_at: string;
  fork: boolean;
}

export interface GitHubData {
  username: string;
  name: string | null;
  avatarUrl: string;
  profileUrl: string;
  bio: string | null;
  publicRepos: number;
  followers: number;
  following: number;
  accountCreatedAt: string;
  repositories: {
    id: number;
    name: string;
    fullName: string;
    url: string;
    description: string | null;
    language: string | null;
    stars: number;
    forks: number;
    updatedAt: string;
    isFork: boolean;
  }[];
  fetchedAt: string;
}

async function githubFetch<T>(endpoint: string): Promise<T> {
  const response = await fetch(`${GITHUB_API}${endpoint}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "coding-dashboard-backend",
    },
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error("GitHub user not found");
    }

    if (response.status === 403 || response.status === 429) {
      throw new Error("GitHub API rate limit exceeded");
    }

    throw new Error(`GitHub API error: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export async function fetchGitHubData(
  username: string
): Promise<GitHubData> {
  const [profile, repositories] = await Promise.all([
    githubFetch<GitHubProfileResponse>(
      `/users/${encodeURIComponent(username)}`
    ),
    githubFetch<GitHubRepositoryResponse[]>(
      `/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=10`
    ),
  ]);

  return {
    username: profile.login,
    name: profile.name,
    avatarUrl: profile.avatar_url,
    profileUrl: profile.html_url,
    bio: profile.bio,
    publicRepos: profile.public_repos,
    followers: profile.followers,
    following: profile.following,
    accountCreatedAt: profile.created_at,

    repositories: repositories.map((repo) => ({
      id: repo.id,
      name: repo.name,
      fullName: repo.full_name,
      url: repo.html_url,
      description: repo.description,
      language: repo.language,
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      updatedAt: repo.updated_at,
      isFork: repo.fork,
    })),

    fetchedAt: new Date().toISOString(),
  };
}
