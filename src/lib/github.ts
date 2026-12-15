// src/lib/github.ts — the latest public commit, for S6 (Currently)
//
// Server-only. Two small requests, cached by Next for 10 minutes (ISR), so a
// visitor never waits on GitHub and the API's anonymous limit (60/h) is never
// close:
//   1. the most recently pushed public, non-fork repository
//   2. its newest commit
// Set GITHUB_TOKEN (server env, read-only, no scopes needed) to raise the
// limit; it is optional. Any failure returns null and the cell hides.

const USER = "tanishj2006";
const REVALIDATE = 600;

export type LatestCommit = {
  repo: string;
  message: string;
  url: string;
  date: string; // ISO
};

function headers(): HeadersInit {
  const h: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "tanishj.dev",
  };
  if (process.env.GITHUB_TOKEN) h.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

type Repo = { name: string; fork: boolean; private: boolean; pushed_at: string };
type Commit = {
  html_url: string;
  commit: { message: string; author: { date: string } | null; committer: { date: string } | null };
};

export async function getLatestCommit(): Promise<LatestCommit | null> {
  try {
    const res = await fetch(`https://api.github.com/users/${USER}/repos?sort=pushed&per_page=10`, {
      headers: headers(),
      next: { revalidate: REVALIDATE },
    });
    if (!res.ok) return null;
    const repos = (await res.json()) as Repo[];
    const repo = Array.isArray(repos) ? repos.find((r) => !r.fork && !r.private) : undefined;
    if (!repo) return null;

    const cres = await fetch(`https://api.github.com/repos/${USER}/${repo.name}/commits?per_page=1`, {
      headers: headers(),
      next: { revalidate: REVALIDATE },
    });
    if (!cres.ok) return null;
    const [c] = (await cres.json()) as Commit[];
    if (!c) return null;

    return {
      repo: repo.name,
      // First line only: the subject, not the body.
      message: c.commit.message.split("\n")[0].trim(),
      url: c.html_url,
      date: c.commit.committer?.date ?? c.commit.author?.date ?? repo.pushed_at,
    };
  } catch {
    return null;
  }
}
