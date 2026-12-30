# Vansh Rally | Portfolio

My personal portfolio. I'm a CS student at TIET Patiala working on full-stack and AI/ML projects. The repo holds the site and the serverless backend behind its live coding dashboard.

## Highlights

- **Interactive portrait:** a raw WebGL particle system builds my portrait, then reshapes it into project screenshots as you scroll.
- **Live coding dashboard:** GitHub, LeetCode and CodeChef activity pulled from my own API, with a saved snapshot if it is unreachable.
- **No front-end framework:** one `index.html` with inline CSS and JavaScript.
- **Accessible:** respects reduced-motion settings.

**Featured work:** OBSCURA, MATRIX 4.0 and LEAD.

## Tech stack

| Layer | Tools |
| --- | --- |
| Front end | HTML, CSS, JavaScript, WebGL, Canvas |
| API | TypeScript on Vercel Functions |
| Data | Supabase (Postgres), Upstash Redis |
| Scraping and parsing | Cheerio |

## Project structure

```
public/index.html   The portfolio site
api/                Serverless endpoints and cron jobs
src/adapters/       Platform data fetchers
src/services/       Caching, storage and analytics
src/config/         Supabase and Redis clients
vercel.json         Cron schedules, rewrites and headers
```

## Getting started

You need Node.js 20 or newer, a Supabase project and an Upstash Redis database.

```bash
git clone https://github.com/VRally28/Portfolio.git
cd Portfolio
npm install
cp .env.example .env
npx vercel dev
```

To preview only the front end, open `public/index.html` in a browser.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SECRET_KEY` | Supabase secret key (server only) |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST URL |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST token |
| `GITHUB_USERNAME` | GitHub profile to track |
| `GITHUB_TOKEN` | GitHub API token |
| `LEETCODE_USERNAME` | LeetCode profile to track |
| `CODECHEF_USERNAME` | CodeChef profile to track |
| `CRON_SECRET` | Protects the sync endpoints |

The database uses these tables: `platform_profiles`, `github_contribution_days`, `leetcode_profile_snapshots`, `leetcode_submission_days`, `codechef_profile_snapshots` and `codechef_submission_days`.

## API

| Endpoint | Returns |
| --- | --- |
| `GET /api/dashboard` | Combined data from all platforms |
| `GET /api/github` | GitHub profile data |
| `GET /api/github-contributions` | GitHub contribution history |
| `GET /api/leetcode` | LeetCode data |
| `GET /api/codechef` | CodeChef data |
| `GET /api/activity?days=365` | Unified daily activity (1 to 365 days) |
| `GET /api/statistics` | Dashboard statistics |
| `GET /api/analytics` | Dashboard analytics |
| `GET /api/health` | Database, Redis and configuration status |

## Scheduled syncs

Vercel Cron runs these daily (UTC). Each requires `Authorization: Bearer <CRON_SECRET>`.

| Job | Time |
| --- | --- |
| `/api/cron-github-sync` | 00:00 |
| `/api/cron-codechef-sync` | 00:30 |
| `/api/cron-leetcode-sync` | 01:00 |

## Deployment

1. Import the repository into Vercel.
2. Add the environment variables above.
3. Deploy.

## Contact

**Vansh Rally** · [GitHub](https://github.com/VRally28) · [vanshrally17@gmail.com](mailto:vanshrally17@gmail.com)
