import { execSync } from "node:child_process";

export interface Commit {
  hash: string;
  subject: string;
}

export function getAuthorEmail(): string {
  return execSync("git config user.email", { encoding: "utf-8" }).trim();
}

export function getCommits(
  repoPath: string,
  author: string,
  since: string,
  until: string
): Commit[] {
  try {
    const output = execSync(
      `git log --author="${author}" --since="${since}" --until="${until}" --format="%h|%s"`,
      { cwd: repoPath, encoding: "utf-8", stdio: ["pipe", "pipe", "pipe"] }
    );

    if (!output.trim()) return [];

    return output
      .trim()
      .split("\n")
      .map((line) => {
        const sep = line.indexOf("|");
        return {
          hash: line.slice(0, sep),
          subject: line.slice(sep + 1),
        };
      });
  } catch {
    return [];
  }
}
