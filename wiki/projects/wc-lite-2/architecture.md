# Architecture — wc-lite-2

Part of [[index]]. Status: **v1 written by `forge-plan`, 2026-12-14; reconciled by `forge-ship` every phase.** Lives in the project folder because the line restricts writes to `wiki/projects/wc-lite-2/`; the forge default is `wiki/architecture.md`.

```
tools/                                   (new, repo root)
  wc-lite.ts ── argv[2] ─► read file as UTF-8 ─► count ─► stdout "<lines> <words> <chars>"   exit 0
        │                      │ cannot read / no argument
        │                      └──────────────────────────► stderr one line                    exit 1
        ▲
        │ spawned as a child process: process.execPath <import.meta.dir>/wc-lite.ts <tmp file>, stdout + stderr piped
  wc-lite.test.ts ── bun:test, temp files, asserts exit code + stdout + stderr
Readme.md ── one line: what the tool is and the two commands
```

## Components & boundaries

- **`tools/wc-lite.ts` | `tools/wc-lite.test.ts`.** The tests see the script only as a process: arguments in, exit code and two streams out. Isolates a rewrite of the counting code from the tests, and keeps any `export` that only a test would call out of the script ([[projects/wc-lite-2/decisions/0001-one-script-black-box-tests]]).
- **`tools/` | the rest of the repo.** The tool and its tests live in one new folder and touch nothing else but one README line. Isolates this proof of concept from the repo's other folders, as the brief's "Nothing outside `tools/` and the README" requires.

## Data flow

`Bun.argv[2]` names the file. It is the tool's one trust boundary: it comes from the person running the tool, who can already read what it names, and it is always opened as a local path with `node:fs` `readFileSync`, not `Bun.file`, which sends an `s3://` argument to S3 signed with any `AWS_*` or `S3_*` credentials in the environment (Bun 1.4.4, checked 2026-12-14; phase 1's import check pins it). The script reads the file whole as UTF-8, derives the three numbers from the one string and prints them on one line. Any read failure, or no argument (or an empty one), prints one line on stderr and exits 1. Nothing is stored, sent, or kept between runs; the script holds no state, so running it twice on one file prints the same line twice. The rules for each number and each message are [[projects/wc-lite-2/decisions/0002-counting-rules-and-cli-contract]].

## The central bet

That `wc`'s definitions (newline count, whitespace-separated words, string length) are what the owner means by "line, word and character counts". Evidence that would revisit it: the Risk gate in [[projects/wc-lite-2/plan]] disagrees with `wc` on an ASCII fixture, or the owner wants an unterminated last line counted (then add 1 for a non-empty file with no final `\n`).

## Scale assumptions

One user, one file per run, no storage. The only quantity that grows is the file: it is read whole into one string, so memory is the file's size plus the word split. A 10× or 100× larger file only costs time and memory until it no longer fits; the brief's "a text file" does not need streaming, and no phase addresses it.

## Parts list

- `tools/wc-lite.ts`: the script (brief: "A tiny Bun script, `tools/wc-lite.ts`").
- `tools/wc-lite.test.ts`: black-box tests of the script (brief: "plus a test file for it", "`bun test tools/` passes").
- One line in `Readme.md`: the tool and its commands (brief: "a README line").
- Left out on purpose, with the brief clause that excludes each: `package.json`, `tsconfig.json`, any dependency, `@types/bun` ("No dependencies"); a `count` export or a second source file ([[projects/wc-lite-2/decisions/0001-one-script-black-box-tests]]); flags, stdin, globbing, Unicode handling ("Not in scope"); any UI ("No UI"; `Surfaces: none`).
