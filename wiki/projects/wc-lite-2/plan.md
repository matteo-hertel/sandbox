# Plan — wc-lite-2

Part of [[index]]. Status: **planned by forge-plan, 2026-12-14, headless (ticket LOCAL-55); not yet hardened.** Every choice marked *assumed* is the recommended option taken under forge-principles rule 10; each is a two-way door.

**Base branch:** `master`
**Discipline:** each phase runs on `phase/wc-lite-2-<n>-<name>`; squash-merges back as ONE
commit after its verifiable gate is green; one [[projects/wc-lite-2/build-log]] entry per phase.

Shape: one Bun file, `tools/wc-lite.ts`, tested from outside by a second, `tools/wc-lite.test.ts` ([[projects/wc-lite-2/decisions/0001-one-script-black-box-tests]]). What a line, a word and a char are, and the exact output and error lines: [[projects/wc-lite-2/decisions/0002-counting-rules-and-cli-contract]]. Parts and boundaries: [[projects/wc-lite-2/architecture]].

Two phases, the brief's two tickets ("the script, then its tests and a README line"): phase 1 is the whole working tool, thin and end to end, with its counting rules checked against `wc`; phase 2 pins the behaviour in tests and adds the README line. Nothing else is planned: the brief's "Not in scope" (flags, stdin, globbing, Unicode edge cases) stays out.

## Assumptions

- *Assumed:* "line, word and character counts" mean what `wc -l -w -m` prints, so an unterminated last line is not a line ([[projects/wc-lite-2/decisions/0002-counting-rules-and-cli-contract]]).
- *Assumed:* the missing-file error goes to stderr and the output is `3 9 42`-style single-spaced numbers with no filename (same ADR).
- *Assumed:* "the README" is the repo root's `Readme.md`, the only one; the line is appended after its last line.
- *Assumed:* "Nothing outside `tools/` and the README" governs code; the wiki record under `wiki/` and the build log are the forge's own and are not counted against it.
- *Assumed:* no human-evidence gate. The brief's user is the owner proving that a project starts from a written brief, not an unwatched audience; the smallest useful version is the whole tool, and the Risk gate below is its check.
- Type checking is not planned: `typescript` is not installed and "No dependencies" rules out adding it ([[projects/wc-lite-2/decisions/0001-one-script-black-box-tests]] Consequences).

## Risk contracts

### Risk — `wc`'s definitions are what "line, word and character counts" mean
**Hypothesis:** counting `\n` characters, whitespace-separated runs and `text.length` gives the same three numbers as `wc -l -w -m` on every ASCII file, and the owner reads those numbers as the right ones.
**Falsification gate:** phase 1's gate runs the tool and `wc -l -w -m` on four ASCII fixtures chosen to separate the rules: a normal file, one with no final newline, an empty one, and one with runs of spaces, tabs and blank lines. Any difference in any of the three numbers disproves it. The owner's reading is checked when the owner reviews the phase 1 PR: a file with no final newline printing `0 2 3`.
**Fallback:** count a last line with no trailing newline (add 1 for a non-empty file that does not end in `\n`), dropping `wc` as the oracle for that case; recorded in [[projects/wc-lite-2/decisions/0002-counting-rules-and-cli-contract]].
**Trigger:** any difference from `wc` on the four fixtures, or the owner saying at review that `0 2 3` for `a b` is wrong.
**Last cheap decision phase:** Phase 1 — phase 2's test rows hard-code the numbers phase 1 prints; changing a rule after that edits the script, the table and the README line.

## Phase 1 — The script
**Branch:** `phase/wc-lite-2-1-script`
**Goal:** `bun tools/wc-lite.ts <file>` prints the file's line, word and character counts on one line, and a file it cannot read, or no argument, prints one plain error line and exits 1.
**Risks retired:** `wc`'s definitions are what "line, word and character counts" mean
**Verifiable gate:** `bun tools/wc-lite.ts` prints `2 3 14`, `0 2 3`, `0 0 0` and `3 3 13` for the four fixtures below, each equal to `wc -l -w -m`, and exits 1 with one stderr line and an empty stdout for a missing path, a directory and no argument. From the repo root, with `D=$(mktemp -d)`; `printf 'one two\nthree\n' > $D/a.txt`; `printf 'a b' > $D/b.txt`; `: > $D/c.txt`; `printf '  a\t\tb  \n\n c\n' > $D/d.txt`:
- `for f in a b c d; do bun tools/wc-lite.ts $D/$f.txt; done` prints exactly `2 3 14`, `0 2 3`, `0 0 0`, `3 3 13`, one per line, and each line equals `wc -l -w -m < $D/$f.txt` with its padding squeezed out (`tr -s ' '`, leading space trimmed).
- `bun tools/wc-lite.ts $D/nope.txt >$D/out 2>$D/err; echo $?` prints `1`; `$D/out` is empty and `$D/err` is exactly one line, `wc-lite: cannot read <D>/nope.txt`, with no stack trace. The same with `$D` itself (a directory) as the argument.
- `bun tools/wc-lite.ts >$D/out 2>$D/err; echo $?` prints `1`; `$D/out` is empty and `$D/err` is the one line `wc-lite: no file given`.
- `git diff --name-only origin/master...HEAD -- . ':!wiki'` prints only `tools/wc-lite.ts`.
**Design:** none
**Owns:** `tools/wc-lite.ts` (new)
**Reads:** none
**Writes:** stdout line `<lines> <words> <chars>`, stderr lines `wc-lite: cannot read <path>` and `wc-lite: no file given`, exit code 0 or 1
**QA:** none
**Work:**
- Create `tools/wc-lite.ts`: top level only, no `export`, no `import` of project code, no dependency; takes `Bun.argv[2]`, reads it whole as UTF-8 with `Bun.file(path).text()`, prints `<lines> <words> <chars>` with single spaces. Explicit types, no `any`, no `as`, no `!`, no `@ts-ignore`: `Bun.argv[2]` is `string | undefined` and the script handles the `undefined`. [Brief: "A tiny Bun script, `tools/wc-lite.ts`, that reads a text file and prints its line, word and character counts"; "`bun tools/wc-lite.ts <file>` prints `lines words chars`"; strictness from [[projects/wc-lite-2/decisions/0001-one-script-black-box-tests]].]
- Lines = the `\n` characters, words = runs of non-whitespace, chars = `text.length`. [ADR 0002; brief names the three numbers, not their definitions.]
- A read that throws (`ENOENT` for a missing file, `EISDIR` for a directory, both checked in Bun 1.4.4) prints `wc-lite: cannot read <path>` to stderr and exits 1; no argument prints `wc-lite: no file given` and exits 1. One line each, no stack trace. [Brief: "A missing file prints one plain error line and exits 1"; ADR 0002 for stderr, the wording, the directory case and the no-argument case.]
- Ignore arguments after the first. [ADR 0002; brief "Not in scope": flags, stdin, globbing.]
- Run the Risk gate's `wc` comparison before opening the PR and paste its output into the build log.
**Decisions:** [[projects/wc-lite-2/decisions/0001-one-script-black-box-tests]], [[projects/wc-lite-2/decisions/0002-counting-rules-and-cli-contract]]

## Phase 2 — Tests and the README line
**Branch:** `phase/wc-lite-2-2-tests-readme`
**Goal:** `bun test tools/` runs a test file that fails when the tool's counts or its error contract change, and `Readme.md` names the tool and how to run it and its tests.
**Risks retired:** none
**Verifiable gate:** `bun test tools/` exits 0 with `6 pass` and `0 fail`, goes red when the counting or the error contract is broken, and `Readme.md` carries the one line. From the repo root:
- `bun test tools/` exits 0 and its summary reads `6 pass` and `0 fail`.
- With `tools/wc-lite.ts` changed so a file with no final newline counts its last line (the lines expression gains `+ 1` for a non-empty text not ending in `\n`), `bun test tools/` exits 1 and names the `a b` case as failing; `git checkout tools/wc-lite.ts` restores it and the first check passes again. A second change that makes the missing-file error exit 0 turns the missing-file test red.
- `grep -c 'wc-lite' Readme.md` prints `1`, and that line contains both `bun tools/wc-lite.ts <file>` and `bun test tools/`.
- `git diff --name-only origin/master...HEAD -- . ':!wiki'` prints exactly `Readme.md` and `tools/wc-lite.test.ts`.
**Design:** none
**Owns:** `tools/wc-lite.test.ts` (new), `Readme.md`
**Reads:** stdout line `<lines> <words> <chars>`, stderr lines `wc-lite: cannot read <path>` and `wc-lite: no file given`, exit code 0 or 1
**Writes:** none
**QA:** none
**Work:**
- Create `tools/wc-lite.test.ts` with `bun:test` and no helper library. A small function writes a temp file, runs `Bun.spawn([process.execPath, "tools/wc-lite.ts", path])` and returns the exit code, stdout and stderr; the temp directory is removed in `afterAll`. [Brief: "plus a test file for it", "`bun test tools/` passes"; ADR 0001 for black-box tests and `process.execPath`.]
- Four count cases, one `test.each` table: `one two\nthree\n` → `2 3 14`; `a b` → `0 2 3`; an empty file → `0 0 0`; `  a\t\tb  \n\n c\n` → `3 3 13`. Each asserts exit 0, stdout exactly the line plus a newline and stderr empty. The expected strings came from `wc -l -w -m`, run once at planning and again in phase 1. [Brief: "prints `lines words chars` for the file"; ADR 0002 consequences.]
- One missing-file case: exit 1, stdout empty, stderr exactly `wc-lite: cannot read <path>\n`. One no-argument case: exit 1, stdout empty, stderr exactly `wc-lite: no file given\n`. [Brief: "A missing file prints one plain error line and exits 1"; ADR 0002.] No other tests: no directory case (same code path as the missing file), no extra-arguments case.
- Append one line to `Readme.md` (it ends in a newline after `Test`): the tool in one clause, then `bun tools/wc-lite.ts <file>` and `bun test tools/`. [Brief: "a README line".]
- Run the gate's mutations by hand before opening the PR and paste the red output into the build log.
**Decisions:** [[projects/wc-lite-2/decisions/0001-one-script-black-box-tests]], [[projects/wc-lite-2/decisions/0002-counting-rules-and-cli-contract]]

Release closure: n/a — local, single-user, no release path
