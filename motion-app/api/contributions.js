// Live GitHub contributions for the home page skyline.
//
// Runs as a Vercel Function at /api/contributions. It asks GitHub for the last
// year of contributions and returns the same shape as public/data/contributions.json,
// so the page can use either. Vercel's edge cache keeps a copy for 5 minutes, so
// GitHub is asked at most about once every 5 minutes however many people visit.
//
// Needs one environment variable in the Vercel project settings:
//   GITHUB_TOKEN  a GitHub token with no scopes (read access to public data is enough)
// Optional:
//   GITHUB_LOGIN  whose contributions to show (defaults to abhiplay)

const QUERY = `
  query ($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount } }
        }
      }
    }
  }
`;

const json = (body, status, cache) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": cache },
  });

export async function GET() {
  const token = process.env.GITHUB_TOKEN;
  const login = process.env.GITHUB_LOGIN || "abhiplay";
  if (!token) return json({ error: "GITHUB_TOKEN is not set" }, 503, "no-store");

  try {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "portfolio-contributions",
      },
      body: JSON.stringify({ query: QUERY, variables: { login } }),
    });
    if (!res.ok) return json({ error: `GitHub responded ${res.status}` }, 502, "no-store");
    const body = await res.json();
    const calendar = body?.data?.user?.contributionsCollection?.contributionCalendar;
    if (!calendar) return json({ error: "No contribution calendar" }, 502, "no-store");

    const days = calendar.weeks
      .flatMap((w) => w.contributionDays)
      .map((d) => ({ date: d.date, count: d.contributionCount }));
    return json(
      { login, total: calendar.totalContributions, updatedAt: new Date().toISOString(), days, live: true },
      200,
      // fresh for 5 minutes at the edge; after that an old copy may be served for up to a day
      // while a new one is fetched in the background
      "public, max-age=0, s-maxage=300, stale-while-revalidate=86400",
    );
  } catch {
    return json({ error: "Could not reach GitHub" }, 502, "no-store");
  }
}
