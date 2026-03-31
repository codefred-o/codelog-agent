import { readdirSync, statSync, existsSync } from "node:fs";
import { join, basename } from "node:path";

export interface RepoInfo {
  name: string;
  path: string;
}

export function findRepos(rootDir: string): RepoInfo[] {
  const entries = readdirSync(rootDir);
  const repos: RepoInfo[] = [];

  for (const entry of entries) {
    const fullPath = join(rootDir, entry);
    const gitPath = join(fullPath, ".git");

    try {
      if (statSync(fullPath).isDirectory() && existsSync(gitPath)) {
        repos.push({ name: basename(fullPath), path: fullPath });
      }
    } catch {
      // skip entries we can't read
    }
  }

  return repos.sort((a, b) => a.name.localeCompare(b.name));
}
