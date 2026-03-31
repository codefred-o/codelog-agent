# Setup and Installation Guide

This guide covers everything you need to get `codelog` running locally for
development — from prerequisites through day-to-day workflow.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Clone the Repository](#clone-the-repository)
3. [Install Dependencies](#install-dependencies)
4. [Project Structure](#project-structure)
5. [Development Workflow](#development-workflow)
6. [Global Installation via npm link](#global-installation-via-npm-link)
7. [Build for Production](#build-for-production)
8. [TypeScript Configuration](#typescript-configuration)
9. [Verifying Your Setup](#verifying-your-setup)
10. [Troubleshooting](#troubleshooting)

---

## Prerequisites

Before you begin, make sure the following tools are installed and available in
your `PATH`.

### Required

| Tool | Minimum Version | Purpose |
|------|----------------|---------|
| [Node.js](https://nodejs.org/) | **18.x** or later | Runtime and package manager |
| [npm](https://docs.npmjs.com/) | **8.x** or later | Dependency management and scripts |
| [Git](https://git-scm.com/) | **2.x** or later | Required at runtime — `codelog` shells out to `git log` and `git config` |

> **Why Node 18+?**  
> The project uses ESM (`"type": "module"` in `package.json`), `NodeNext` module
> resolution in TypeScript, and native Node.js APIs (`node:fs`, `node:path`,
> `node:child_process`). These require Node 18 or later for full ESM support.

### Verify installed versions

```bash
node --version   # should print v18.x.x or higher
npm --version    # should print 8.x.x or higher
git --version    # should print git version 2.x.x or higher
```

### Recommended

| Tool | Purpose |
|------|---------|
| [nvm](https://github.com/nvm-sh/nvm) or [fnm](https://github.com/Schniz/fnm) | Manage multiple Node.js versions without conflicts |
| A TypeScript-aware editor (VS Code, WebStorm, etc.) | Inline type checking and auto-complete |

#### Using nvm to install the correct Node version

```bash
# Install nvm (if you don't have it)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash

# Install and use the LTS version of Node.js
nvm install --lts
nvm use --lts
```

---

## Clone the Repository

```bash
git clone <repository-url>
cd codelog-agent
```

Replace `<repository-url>` with the actual URL of this repository.

---

## Install Dependencies

The project has **no runtime dependencies**. All three packages listed in
`package.json` are `devDependencies` used only during development.

```bash
npm install
```

This installs:

| Package | Version | Purpose |
|---------|---------|---------|
| `typescript` | `^5.4.0` | TypeScript compiler (`tsc`) |
| `tsx` | `^4.7.0` | Run TypeScript files directly without a separate compile step |
| `@types/node` | `^20.11.0` | Type definitions for Node.js built-in modules |

After installation, verify that `node_modules/.bin/tsx` and
`node_modules/.bin/tsc` exist:

```bash
./node_modules/.bin/tsx --version
./node_modules/.bin/tsc --version
```

---

## Project Structure

```
codelog-agent/
├── bin/
│   └── codelog.js        # Executable shim — bootstraps tsx at runtime so the
│                         # globally-linked binary can run TypeScript source directly
├── docs/
│   ├── setup.md          # This file
│   └── superpowers/
│       └── specs/
│           └── 2026-03-31-codelog-agent-design.md  # Original design specification
├── src/
│   ├── index.ts          # CLI entry point: argument parsing and orchestration
│   ├── scanner.ts        # Discovers git repos in a directory
│   ├── commits.ts        # Reads commits from a repo via git log
│   └── formatter.ts      # Formats commit data into human-readable output
├── dist/                 # Compiled output (created by `npm run build`, git-ignored)
├── package.json          # Project manifest, scripts, and devDependencies
└── tsconfig.json         # TypeScript compiler options
```

### Module responsibilities at a glance

| File | Responsibility |
|------|---------------|
| `src/index.ts` | Parses CLI args (`today` / `yesterday` / `week`, `--path`), wires all modules together, prints final output |
| `src/scanner.ts` | Reads a root directory and returns all immediate subdirectories that contain a `.git` folder |
| `src/commits.ts` | Reads `git config user.email` to identify the author, then runs `git log` with author + date filters |
| `src/formatter.ts` | Renders the grouped, bullet-point output string |

---

## Development Workflow

### Run the CLI without building

`tsx` executes TypeScript source directly, so there is no compile step during
development.

```bash
npm run dev
# equivalent to: tsx src/index.ts
```

Pass CLI arguments after `--` to avoid npm swallowing them:

```bash
npm run dev -- today
npm run dev -- yesterday
npm run dev -- week
npm run dev -- --path ~/projects
npm run dev -- week --path ~/work/repos
```

#### What `--path` does

By default, `codelog` scans the **parent of the current working directory** for
git repositories. This is intentional — it assumes you run the tool from inside
one of your repos and want to see all sibling repos.

```
~/projects/
  ├── codelog-agent/    ← you are here (cwd)
  ├── my-api/           ← scanned
  ├── my-frontend/      ← scanned
  └── scripts/          ← scanned (if it contains a .git folder)
```

Use `--path` to override this when your repos live elsewhere:

```bash
npm run dev -- --path ~/work/repos
```

#### How author filtering works

The tool identifies you by running `git config user.email` in the current
shell. This must be set in your global or local git configuration:

```bash
# Check your current value
git config user.email

# Set it globally if it is missing
git config --global user.email "you@example.com"
```

---

## Global Installation via npm link

`npm link` installs the package globally on your machine and wires up the
`codelog` binary so you can run it from anywhere in your terminal.

```bash
# From the project root
npm link
```

This creates a symlink in your global npm bin directory (e.g.,
`~/.nvm/versions/node/<version>/bin/codelog` or `/usr/local/bin/codelog`)
pointing to `bin/codelog.js`.

### How the binary works

`bin/codelog.js` is a thin shim that registers `tsx` as an ESM loader and then
imports `src/index.ts` at runtime. This means the globally-linked `codelog`
command runs your TypeScript source directly — **no build step is required**
even after linking.

```js
#!/usr/bin/env node
import("tsx/esm/api").then(({ register }) => {
  register();
  import("../src/index.ts");
});
```

### Verify global install

```bash
which codelog          # should print a path to the linked binary
codelog                # today's commits
codelog yesterday
codelog week
codelog --path ~/projects
```

### Unlink

```bash
npm unlink -g codelog-agent
```

---

## Build for Production

When you want a compiled, distributable version (e.g., for publishing to npm or
shipping without `tsx` as a dev dependency):

```bash
npm run build
# equivalent to: tsc
```

TypeScript compiles `src/` into `dist/` using the settings in `tsconfig.json`.
The output targets **ES2022** with **NodeNext** modules and includes `.d.ts`
declaration files.

Run the compiled output:

```bash
npm start
# equivalent to: node dist/index.js
```

> **Note:** The `dist/` directory is produced by the build and is not committed
> to the repository. Re-run `npm run build` whenever you want a fresh compiled
> output.

---

## TypeScript Configuration

`tsconfig.json` at a glance:

| Option | Value | Why |
|--------|-------|-----|
| `target` | `ES2022` | Enables modern JS features supported by Node 18+ |
| `module` | `NodeNext` | Matches Node's native ESM semantics with `.js` extensions in imports |
| `moduleResolution` | `NodeNext` | Required companion to `module: NodeNext` |
| `rootDir` | `src` | All source files live under `src/` |
| `outDir` | `dist` | Compiled output goes to `dist/` |
| `strict` | `true` | Enables the full suite of strict type checks |
| `esModuleInterop` | `true` | Allows default imports from CommonJS modules |
| `declaration` | `true` | Emits `.d.ts` files alongside compiled JS |

### Import extensions

Because `module` is set to `NodeNext`, TypeScript requires `.js` extensions in
import paths — even though the source files are `.ts`. This is intentional
and correct:

```ts
// src/index.ts
import { findRepos } from "./scanner.js";   // ✓ correct
import { findRepos } from "./scanner.ts";   // ✗ will not compile
import { findRepos } from "./scanner";      // ✗ will not resolve at runtime
```

---

## Verifying Your Setup

Run through this checklist after cloning and installing:

```bash
# 1. Dependencies are installed
ls node_modules/.bin/tsx && echo "tsx present"
ls node_modules/.bin/tsc && echo "tsc present"

# 2. TypeScript compiles without errors
npm run build

# 3. Development mode runs without errors
npm run dev -- today

# 4. Your git email is configured (required for author filtering)
git config user.email

# 5. (Optional) Global link works
npm link
codelog today
```

Expected output from `codelog today` (or `npm run dev -- today`) when commits
are present:

```
Today — Tuesday, March 31, 2026

my-repo (2 commits)
  - Fix session timeout edge case (a1b2c3d)
  - Refactor token validation logic (d4e5f6a)
```

If no commits are found for the period and path:

```
Today — Tuesday, March 31, 2026

  No commits found.
```

---

## Troubleshooting

### `tsx: command not found` or `tsc: command not found`

The devDependencies are not installed. Run:

```bash
npm install
```

If you are using `npm link` globally and the binary still cannot find `tsx`,
make sure your `node_modules/.bin` is reachable from the linked binary's
location. Running `npm link` from the project root (which installs deps first)
is the safest approach.

---

### `Error: git config user.email` returns empty or fails

`codelog` reads `git config user.email` to know whose commits to show. If this
is not set, the tool will fail silently (returning no commits) or throw.

```bash
# Check
git config user.email

# Fix globally
git config --global user.email "you@example.com"
```

---

### No commits appear even though I made commits today

Check the following:

1. **`--path` points to the right directory.**  
   By default the tool scans the *parent* of your current working directory.
   Run `npm run dev -- today --path /absolute/path/to/your/repos` to be explicit.

2. **Your git email matches the commits.**  
   The author filter uses `git config user.email`. Verify it matches the email
   on your commits:
   ```bash
   git log --format="%ae" -5   # shows author email of last 5 commits
   git config user.email       # shows the configured identity
   ```

3. **The repos are immediate subdirectories of the scanned path.**  
   `scanner.ts` only searches one level deep. Nested repos (e.g.,
   `~/repos/org/project/.git`) are not discovered.

---

### TypeScript errors after pulling changes

If new TypeScript errors appear after a `git pull`, regenerate your compiled
output:

```bash
npm install          # in case devDependencies changed
npm run build        # recompile
```

---

### `SyntaxError: Cannot use import statement` when running `node dist/index.js`

This means the build output is being run with a version of Node that does not
support ESM, or `dist/` is stale. Ensure:

- You are on Node 18 or later: `node --version`
- You have run a fresh build: `npm run build`

---

### Port / network issues

There are none. `codelog` is a purely local CLI tool with no server, no network
calls, and no ports. Everything runs in your terminal.
