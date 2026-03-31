import type { Commit } from "./commits.js";

export interface RepoCommits {
  repo: string;
  commits: Commit[];
}

export function formatDateHeading(since: string, label: string): string {
  const date = new Date();
  const formatted = date.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return `${label} — ${formatted}`;
}

export function formatOutput(
  heading: string,
  results: RepoCommits[]
): string {
  const active = results.filter((r) => r.commits.length > 0);

  if (active.length === 0) {
    return `${heading}\n\n  No commits found.\n`;
  }

  const sections = active.map((r) => {
    const count = r.commits.length;
    const label = count === 1 ? "1 commit" : `${count} commits`;
    const bullets = r.commits
      .map((c) => `  - ${c.subject} (${c.hash})`)
      .join("\n");
    return `${r.repo} (${label})\n${bullets}`;
  });

  return `${heading}\n\n${sections.join("\n\n")}\n`;
}
