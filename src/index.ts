#!/usr/bin/env node

import { resolve } from "node:path";
import { homedir } from "node:os";
import { findRepos } from "./scanner.js";
import { getAuthorEmail, getCommits } from "./commits.js";
import { formatOutput, formatDateHeading } from "./formatter.js";

/**
 * Whitelist of directory roots that the --path argument is allowed to resolve
 * into. Every entry must be an absolute, pre-resolved path. A candidate path
 * is accepted when it equals one of these roots or is a strict subdirectory of
 * one of them (i.e. the resolved path starts with "<root>/").
 */
const ALLOWED_PATHS: string[] = [
  homedir(),                        // e.g. /home/alice
  resolve(process.cwd(), ".."),     // parent of the cwd (the default scan root)
  process.cwd(),                    // the current working directory itself
];

/**
 * Returns true when `candidate` is equal to an allowed root or is nested
 * inside one.  Both arguments must already be absolute resolved paths.
 */
function isPathAllowed(candidate: string): boolean {
  return ALLOWED_PATHS.some(
    (allowed) =>
      candidate === allowed || candidate.startsWith(allowed + "/")
  );
}

function parseDateRange(period: string): { since: string; until: string; label: string } {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  switch (period) {
    case "yesterday": {
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      return {
        since: yesterday.toISOString(),
        until: today.toISOString(),
        label: "Yesterday",
      };
    }
    case "week": {
      const monday = new Date(today);
      monday.setDate(monday.getDate() - monday.getDay() + 1);
      return {
        since: monday.toISOString(),
        until: tomorrow.toISOString(),
        label: "This Week",
      };
    }
    case "today":
    default:
      return {
        since: today.toISOString(),
        until: tomorrow.toISOString(),
        label: "Today",
      };
  }
}

function parseArgs(args: string[]): { period: string; scanPath: string } {
  let period = "today";
  let scanPath = resolve(process.cwd(), "..");

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--path" && args[i + 1]) {
      const resolved = resolve(args[i + 1]);

      if (!isPathAllowed(resolved)) {
        console.error(
          `Error: path "${resolved}" is not within an allowed directory.\n` +
          `Allowed roots:\n` +
          ALLOWED_PATHS.map((p) => `  ${p}`).join("\n")
        );
        process.exit(1);
      }

      scanPath = resolved;
      i++;
    } else if (!args[i].startsWith("-")) {
      period = args[i];
    }
  }

  return { period, scanPath };
}

function main() {
  const args = process.argv.slice(2);
  const { period, scanPath } = parseArgs(args);
  const { since, until, label } = parseDateRange(period);

  const author = getAuthorEmail();
  const repos = findRepos(scanPath);

  const results = repos.map((repo) => ({
    repo: repo.name,
    commits: getCommits(repo.path, author, since, until),
  }));

  const heading = formatDateHeading(since, label);
  console.log(formatOutput(heading, results));
}

main();
