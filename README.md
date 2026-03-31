# codelog

A personal CLI tool that scans your local git repositories and generates
standup-ready bullet-point summaries of your own commits.

Runs entirely on your machine. Nothing leaves your terminal.

---

## Usage

```bash
codelog              # today's commits (default)
codelog yesterday    # yesterday's commits
codelog week         # this week's commits (Monday → today)
codelog --path ~/projects   # scan a custom directory for repos
```

### Example output

```
Today — Tuesday, March 31, 2026

my-api (2 commits)
  - Fix auth token refresh on session expiry (a1b2c3d)
  - Add rate limiting to webhook endpoint (d4e5f6a)

my-frontend (1 commit)
  - Update login form validation (b7c8d9e)
```

Repos with no matching commits are omitted automatically.

---

## Quick Start

### Prerequisites

- **Node.js 18+** and **npm 8+**
- **Git 2.x** (used at runtime to read commit history)

### Install and run

```bash
# 1. Clone the repo
git clone <repository-url>
cd codelog-agent

# 2. Install dev dependencies
npm install

# 3. Run in development mode (no build step needed)
npm run dev -- today

# 4. (Optional) Install globally so you can run `codelog` anywhere
npm link
codelog today
```

> For a full walkthrough — including Node version management, how author
> filtering works, build instructions, and troubleshooting — see
> **[docs/setup.md](docs/setup.md)**.

---

## How It Works

`codelog` does three things:

1. **Scans** the target directory for immediate subdirectories that contain a
   `.git` folder.
2. **Queries** each repo with `git log --author=<your-email>` filtered to the
   requested time period.
3. **Formats** the results into a grouped, bullet-point report.

Your git identity (`git config user.email`) is used automatically to filter
commits — no additional configuration required.

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Run the CLI directly via `tsx` (no build step) |
| `npm run build` | Compile TypeScript source to `dist/` |
| `npm start` | Run the compiled output from `dist/` |

---

## Project Layout

```
src/
  index.ts       CLI entry point — argument parsing and orchestration
  scanner.ts     Finds git repos in a directory
  commits.ts     Reads commits via git log, filtered by author and date
  formatter.ts   Renders the bullet-point output string
bin/
  codelog.js     Executable shim used by npm link
```

---

## Developer Documentation

| Document | Description |
|----------|-------------|
| [docs/setup.md](docs/setup.md) | Full setup and installation guide for developers |
| [docs/superpowers/specs/2026-03-31-codelog-agent-design.md](docs/superpowers/specs/2026-03-31-codelog-agent-design.md) | Original design specification |

---

## Design Boundaries (v1)

- No server, no API, no database
- No team features or multi-user aggregation
- No config file — flags only
- No PR or issue references — commit message subjects only
