#!/usr/bin/env node

import { resolve, dirname } from "node:path";
import { findRepos } from "./scanner.js";
import { getAuthorEmail, getCommits } from "./commits.js";
import { formatOutput, formatDateHeading } from "./formatter.js";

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
      scanPath = resolve(args[i + 1]);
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
