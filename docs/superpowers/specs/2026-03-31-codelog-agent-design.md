# codelog-agent Design Spec

## Purpose

A personal CLI tool that scans local git repos for your commits and generates standup-ready bullet points. Runs locally, only reads your own commits, nothing leaves your machine.

## Usage

```bash
codelog              # today's commits
codelog yesterday    # yesterday's commits
codelog week         # this week's commits
codelog --path ~/x   # scan a different directory
```

## Output Format

```
Today — March 31, 2026

orgn (3 commits)
  - Fix auth token refresh on session expiry (a1b2c3d)
  - Add rate limiting to webhook endpoint (d4e5f6a)
  - Update user schema migration (b7c8d9e)

deno.stealth.server (1 commit)
  - Handle graceful shutdown on SIGTERM (f0a1b2c)
```

Grouped by repo. Each bullet is the commit message subject line with short hash. Repos with no matching commits are omitted.

## Architecture

Single-file CLI entry point with a few focused modules:

```
src/
  index.ts          # CLI entry point, arg parsing
  scanner.ts        # Find git repos in a directory
  commits.ts        # Get commits for a repo filtered by author/date
  formatter.ts      # Format commits into bullet output
```

### scanner.ts
- Takes a root directory path
- Finds immediate subdirectories that contain a `.git` folder
- Returns list of `{ name: string, path: string }`
- Non-recursive (only top-level children, not nested repos)

### commits.ts
- Takes a repo path, author email, and date range (since/until)
- Spawns `git log --author=<email> --since=<since> --until=<until> --format="%h|%s" <path>`
- Parses output into `{ hash: string, subject: string }[]`
- Gets author email from `git config user.email` if not provided

### formatter.ts
- Takes grouped results: `{ repo: string, commits: { hash, subject }[] }[]`
- Outputs formatted string matching the output format above
- Skips repos with zero commits

### index.ts
- Parses positional arg: `today` (default), `yesterday`, `week`
- Parses `--path` flag (defaults to parent of cwd, or configurable)
- Orchestrates: scan -> get commits -> format -> print

## Tech Stack

- TypeScript
- `tsx` for running without build step
- Zero runtime dependencies (uses `child_process.execSync` for git)
- `package.json` with `bin` field for `npm link` global install

## Scope Boundaries

- No server, no API, no database
- No team features, no aggregation across users
- No config file (flags only, for now)
- No PR/issue references in v1 (commit messages only)
