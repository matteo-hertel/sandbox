# ADR 0001 — one script file, tested from outside

Part of [[index]]. Status: **accepted (assumed), 2026-12-14, project wc-lite-2.** Taken headless under forge-principles rule 10: no one was available, so the recommended option is locked. Two-way door. Lives here because the line restricts writes to `wiki/projects/wc-lite-2/`; promote to `wiki/decisions/` when that path is open.

## Context

[[projects/wc-lite-2/brief]]: "A tiny Bun script, `tools/wc-lite.ts` ... plus a test file for it"; "No dependencies. No UI. Nothing outside `tools/` and the README"; "Two tickets at most: the script, then its tests and a README line". The repo has no `tools/` folder, no root `tsconfig.json`, no `typescript` or `@types/bun` in `node_modules`, and a three-line `Readme.md`. Bun 1.4.4 is installed; `bun test tools/` with no test file exits 1, and with one prints `N pass` / `0 fail`.

## Decision

Approach A, the minimal viable. Two new files and one README line:

- `tools/wc-lite.ts`: the whole tool, top level, no `export`, no `import` of its own code.
- `tools/wc-lite.test.ts`: black-box tests. Each test writes a file under the OS temp dir, runs `process.execPath <import.meta.dir>/wc-lite.ts <file>` with `Bun.spawn` (stdout and stderr piped; the script path taken from the test file's folder so the suite does not depend on the working directory; harden, 2026-12-14), and asserts the exit code, stdout and stderr.
- `Readme.md`: one line naming the tool and its two commands.

## Why

- Fewest parts that deliver the brief: one file is "a tiny Bun script", and the brief names one script and one test file.
- Black-box tests need no `export count` and no `import.meta.main` guard in the script. An export that only a test calls is a surface shipped to test yourself; the spawned process is the interface the brief's "What done looks like" lists (`bun tools/wc-lite.ts <file>` prints, a missing file exits 1).
- `process.execPath` is the running Bun binary, so the test does not depend on `bun` being on `PATH`.

## Alternatives considered

**A: minimal viable (chosen).** Effort S. Reuses nothing (the folder is new). Pros: one file, no export surface, the tests exercise exactly what the owner runs. Cons: each test pays a process start; a counting rule cannot be tested without a file on disk.

**B: ideal architecture.** Effort M. `tools/count.ts` (a pure `count(text)`), `tools/wc-lite.ts` (the shell that reads, prints and exits), unit tests for `count` plus a CLI test, and a strict `tools/tsconfig.json`. Pros: the rules testable with strings, a clear seam if a second caller ever appears. Cons: two source files and an export for a 15-line tool, and the brief has no second caller; a strict `tsconfig.json` cannot run without installing `typescript`, which "No dependencies" rules out.

**C: lateral, wrap `wc`.** Effort S. `tools/wc-lite.ts` shells out to the system `wc -l -w -m` and reformats. Pros: counts match `wc` by construction. Cons: the tool stops being self-contained (it needs `wc` on `PATH`, absent on a bare Windows host), the brief says a Bun script that "reads a text file", and the missing-file error would be `wc`'s text, not one plain line the tool owns.

## Consequences

- No type checker runs: with no `typescript` installed and "No dependencies" in force, `tsc` is unavailable. The strictness is in the source (explicit types, no `any`, no `as`, no non-null `!`, no `@ts-ignore`) and in the tests. **Evidence that would change this:** the owner allows one devDependency, or a defect the tests missed that a checker would have caught.
- If a second caller ever needs the counts, B is a small move: lift the three expressions into `tools/count.ts` and import it from both. Until then a second file has no brief clause behind it.
- The suite's runtime is dominated by process starts; with six small tests that is a cost to measure at phase 2, not to plan around.
