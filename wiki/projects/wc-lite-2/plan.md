# Plan — wc-lite-2

Part of [[index]]. Status: **planned by forge-plan, 2026-12-14, headless (ticket LOCAL-55); hardened by forge-harden `--auto`, 2026-12-14 (see Review); lock pending the owner's approval.** Every choice marked *assumed* is the recommended option taken under forge-principles rule 10; each is a two-way door.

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

### DX

```
TARGET DEVELOPER
Who:       the repo's owner, the tool's one user (brief "Who")
Context:   at the repo root, checking that a project started from a brief works: reads the README line, pastes its command, then runs `bun test tools/`
Tolerance: one pasted command; a command that fails as pasted, or an error line that names nothing, is where they stop
Expects:   Bun installed; the README line to say what to type; no `--help` (the brief puts flags out of scope)
```

- **First-run bar:** excellent, under a minute from a clone with Bun installed: one pasted command, nothing to install or configure. Phase 2's gate pins that command, as written, in the README line.
- **Magical moment:** the README's own command counts the README (`bun tools/wc-lite.ts Readme.md`), with no fixture to make. Vehicle: a copy-paste command in the README line, phase 2; a playground or a recording needs a surface the brief rules out ("No UI").

## Risk contracts

### Risk — `wc`'s definitions are what "line, word and character counts" mean
**Hypothesis:** counting `\n` characters, whitespace-separated runs and `text.length` gives the same three numbers as `wc -l -w -m` on every ASCII file, and the owner reads those numbers as the right ones.
**Falsification gate:** phase 1's gate runs the tool and `wc -l -w -m` on four ASCII fixtures chosen to separate the rules: a normal file, one with no final newline, an empty one, and one with runs of spaces, tabs and blank lines. Any difference in any of the three numbers disproves it. The owner's reading is checked when the owner reviews the phase 1 PR: a file with no final newline printing `0 2 3`.
**Fallback:** count a last line with no trailing newline (add 1 for a non-empty file that does not end in `\n`), dropping `wc` as the oracle for that case; recorded in [[projects/wc-lite-2/decisions/0002-counting-rules-and-cli-contract]].
**Trigger:** any difference from `wc` on the four fixtures, or the owner saying at review that `0 2 3` for `a b` is wrong.
**Last cheap decision phase:** Phase 1 — phase 2's test rows hard-code the numbers phase 1 prints; changing a rule after that edits the script and that table (the README line carries no counts).

## Phase 1 — The script
**Branch:** `phase/wc-lite-2-1-script`
**Goal:** `bun tools/wc-lite.ts <file>` prints the file's line, word and character counts on one line, and a file it cannot read, or no argument, prints one plain error line and exits 1.
**Risks retired:** `wc`'s definitions are what "line, word and character counts" mean
**Verifiable gate:** `bun tools/wc-lite.ts` prints `2 3 14`, `0 2 3`, `0 0 0` and `3 3 13` for the four fixtures below and exits 0, each line equal to `wc -l -w -m`, exits 1 with one stderr line and an empty stdout for a missing path, a directory, no argument and an empty one, and imports nothing but `readFileSync` from `node:fs`. From the repo root, with `D=$(mktemp -d)`; `printf 'one two\nthree\n' > $D/a.txt`; `printf 'a b' > $D/b.txt`; `: > $D/c.txt`; `printf '  a\t\tb  \n\n c\n' > $D/d.txt`:
- `for f in a b c d; do bun tools/wc-lite.ts $D/$f.txt; echo $?; done` prints exactly eight lines, `2 3 14`, `0`, `0 2 3`, `0`, `0 0 0`, `0`, `3 3 13`, `0` (each count line, then its exit code), and each count line equals `wc -l -w -m < $D/$f.txt | tr -s ' ' | sed 's/^ //'` (the pipeline strips GNU `wc`'s padding; checked with `wc` 9.4 on 2026-12-14).
- `bun tools/wc-lite.ts $D/nope.txt >$D/out 2>$D/err; echo $?` prints `1`; `$D/out` is empty and `$D/err` is exactly one line, `wc-lite: cannot read <D>/nope.txt`, with no stack trace. The same with `$D` itself (a directory) as the argument.
- `bun tools/wc-lite.ts >$D/out 2>$D/err; echo $?` prints `1`; `$D/out` is empty and `$D/err` is the one line `wc-lite: no file given`. The same with an empty argument, `bun tools/wc-lite.ts ""` (what `"$F"` passes when `F` is unset).
- `git diff --name-only origin/master...HEAD -- . ':!wiki'` prints only `tools/wc-lite.ts`, and `grep -cE '\b(import|require)\b' tools/wc-lite.ts` prints `1`, that line importing `readFileSync` from `node:fs`. The grep sees what the file list cannot: a bare package import, which Bun 1.4.4 auto-installs at run time in a fresh clone (no `node_modules`), and a `Bun.file` read, which imports nothing and so prints `0` (both checked 2026-12-14).
**Design:** none
**Owns:** `tools/wc-lite.ts` (new)
**Reads:** none
**Writes:** stdout line `<lines> <words> <chars>`, stderr lines `wc-lite: cannot read <path>` and `wc-lite: no file given`, exit code 0 or 1
**QA:** none
**Work:**
- Create `tools/wc-lite.ts`: top level only, no `export`, no `import` of project code, no dependency; takes `Bun.argv[2]`, reads it whole as UTF-8 with `readFileSync(path, "utf8")` from `node:fs` (the script's one import; not `Bun.file`, which turns an `s3://` argument into an S3 request signed with the environment's credentials), prints `<lines> <words> <chars>` with single spaces. Explicit types, no `any`, no `as`, no `!`, no `@ts-ignore`: `Bun.argv[2]` is `undefined` at run time with no argument, so annotate it `string | undefined` and check `path === undefined || path === ""` before the read (an empty argument names no file; read, it prints `wc-lite: cannot read ` with a blank path). [Brief: "A tiny Bun script, `tools/wc-lite.ts`, that reads a text file and prints its line, word and character counts"; "`bun tools/wc-lite.ts <file>` prints `lines words chars`"; strictness from [[projects/wc-lite-2/decisions/0001-one-script-black-box-tests]].]
- Lines = the `\n` characters, words = runs of non-whitespace, chars = `text.length`. [ADR 0002; brief names the three numbers, not their definitions.]
- A read that throws (`ENOENT` for a missing file, `EISDIR` for a directory, both checked in Bun 1.4.4 on 2026-12-14) prints `wc-lite: cannot read <path>` to stderr and exits 1; no argument, or an empty one, prints `wc-lite: no file given` and exits 1. One line each, no stack trace. The `try` wraps only the `readFileSync` call, so a counting bug shows its stack trace, not a false `cannot read`. [Brief: "A missing file prints one plain error line and exits 1"; ADR 0002 for stderr, the wording, the directory case and the no-argument case.]
- Ignore arguments after the first. [ADR 0002; brief "Not in scope": flags, stdin, globbing.]
- Run the Risk gate's `wc` comparison before opening the PR and paste its output into the build log.
**Decisions:** [[projects/wc-lite-2/decisions/0001-one-script-black-box-tests]], [[projects/wc-lite-2/decisions/0002-counting-rules-and-cli-contract]]

## Phase 2 — Tests and the README line
**Branch:** `phase/wc-lite-2-2-tests-readme`
**Goal:** `bun test tools/` runs a test file that fails when the tool's counts or its error contract change, and `Readme.md` names the tool and how to run it and its tests.
**Risks retired:** none
**Verifiable gate:** `bun test tools/` exits 0 with `6 pass` and `0 fail`, goes red on exactly one named test for each of three one-line breaks of the counting and the error contract, and `Readme.md` gains exactly the one line, a list item carrying both commands. From the repo root, with `D=$(mktemp -d)`:
- `bun test tools/ >$D/t 2>&1; echo $?` prints `0`, and `grep -x ' 6 pass' $D/t` and `grep -x ' 0 fail' $D/t` each print one line (Bun 1.4.4 writes the summary to stderr; checked 2026-12-14).
- Three breaks, each made alone in `tools/wc-lite.ts` and undone with `git checkout tools/wc-lite.ts` before the next; each makes `bun test tools/` exit 1 with exactly one `(fail)` line, the one named (Bun appends its timing in brackets): (1) the lines expression gains `+ 1` for a non-empty text not ending in `\n` → `(fail) counts "a b" as "0 2 3"`; (2) words become `text.trim().split(/\s+/).length` → the empty-file row, `(fail) counts "" as "0 0 0"`; (3) the missing-file branch exits 0 → `(fail) missing file`. All three checked against a prototype on 2026-12-14. Afterwards the first check passes again.
- `grep -c 'wc-lite' Readme.md` prints `1`, and that line starts with `- ` and contains both `bun tools/wc-lite.ts Readme.md` and `bun test tools/`; `git diff --numstat origin/master...HEAD -- Readme.md` prints `1	0	Readme.md` (one line added, none removed).
- `git diff --name-only origin/master...HEAD -- . ':!wiki'` prints exactly `Readme.md` and `tools/wc-lite.test.ts`.
**Design:** none
**Owns:** `tools/wc-lite.test.ts` (new), `Readme.md`
**Reads:** stdout line `<lines> <words> <chars>`, stderr lines `wc-lite: cannot read <path>` and `wc-lite: no file given`, exit code 0 or 1
**Writes:** none
**QA:** none
**Work:**
- Create `tools/wc-lite.test.ts` with `bun:test` and no helper library. A small function writes a temp file, runs `Bun.spawn([process.execPath, join(import.meta.dir, "wc-lite.ts"), path], { stdout: "pipe", stderr: "pipe" })`, awaits stdout, stderr and `exited` together, and returns `{ exitCode, stdout, stderr }`; the temp directory comes from `mkdtemp` once per run and is removed in `afterAll`. The script path comes from the test's own folder, not the working directory; `stderr: "pipe"` because `Bun.spawn` inherits stderr by default, leaving `proc.stderr` `undefined` and a "stderr empty" assertion vacuous (Bun 1.4.4, checked 2026-12-14). [Brief: "plus a test file for it", "`bun test tools/` passes"; ADR 0001 for black-box tests and `process.execPath`.]
- Four count cases, one `test.each` table titled `counts %p as %p`, so a failing row names its input and expected line: `one two\nthree\n` → `2 3 14`; `a b` → `0 2 3`; an empty file → `0 0 0`; `  a\t\tb  \n\n c\n` → `3 3 13`. Each row is one `toEqual` of the helper's result against `{ exitCode: 0, stdout: "<line>\n", stderr: "" }`, and the two error cases below take the same shape, so a red test prints all three fields, a crash's stack trace included; separate `expect`s stop at the exit code and hide stderr (checked against a prototype in Bun 1.4.4 on 2026-12-14). The expected strings came from `wc -l -w -m`, run once at planning and again in phase 1. [Brief: "prints `lines words chars` for the file"; ADR 0002 consequences.]
- One missing-file case titled `missing file`: exit 1, stdout empty, stderr exactly `wc-lite: cannot read <path>\n`. One no-argument case: exit 1, stdout empty, stderr exactly `wc-lite: no file given\n`. [Brief: "A missing file prints one plain error line and exits 1"; ADR 0002.] No other tests: no directory case (same code path as the missing file: `readFileSync` throws `EISDIR` inside the same `try`, and phase 1's gate checks it), no extra-arguments case.
- Append one line to `Readme.md` (it ends in a newline after `Test`): a `- ` list item giving the tool in one clause, then `bun tools/wc-lite.ts Readme.md` and `bun test tools/`. A plain line would render glued to the `Test` paragraph and a blank line before it would be a second line; a list item renders on its own (checked with Bun's Markdown renderer and `markdown-it` on 2026-12-14). `Readme.md` is in every clone, so the command runs as pasted from the root; a literal `<file>` is a bash syntax error. [Brief: "a README line"; DX in Assumptions.]
- Run the gate's three breaks before opening the PR and paste each red `(fail)` line into the build log.
**Decisions:** [[projects/wc-lite-2/decisions/0001-one-script-black-box-tests]], [[projects/wc-lite-2/decisions/0002-counting-rules-and-cli-contract]]

Release closure: n/a — local, single-user, no release path

## Review

**Lock status:** pending
**Size (before → after hardening):** phases 2→2 · risk contracts 1→1 · parts 3→3
**Mode:** --auto
**Personas run:** eng, security, dx, then the economy sweep. Design was skipped (`Surfaces: none`, no UI); scope was skipped (not requested, `--auto`).
**Adversarial reviewer:** none — Codex was picked (`wiki/.forge/config.yaml` `reviewer: auto`, the first installed CLI of another model family) but did not start: `~/.codex` points to a reviewer home that was never provisioned, so `codex exec` exited 1 with empty output; `agy` is not installed and `claude` is the driver's own family. The pass was skipped, not clean. In its place the orchestrator re-ran phase 2's summary capture, its three breaks and phase 1's import count on a throwaway prototype (Bun 1.4.4, 2026-12-14); each held as written.

### Findings fixed
- eng (H): phase 2's gate looked for `6 pass` / `0 fail` in a capture that never holds them. Bun 1.4.4 prints the test summary on stderr, so the gate now captures `2>&1`.
- eng (H): `Bun.spawn` inherits stderr by default, so every "stderr empty" assertion was vacuous. The Work now pipes stdout and stderr.
- eng (M): phase 2's mutation check is now three one-line breaks: an unterminated last line counted, words by `trim().split`, and a missing file exiting 0. Each fails exactly one test, named by the `counts %p as %p` / `missing file` titles.
- eng (M): the tests find the script with `join(import.meta.dir, …)`, not from the working directory.
- eng (M): the README check proves exactly one line was added (`git diff --numstat` = `1 0`).
- eng (M): phase 1's gate checks exit 0 on the four fixtures and spells out the `wc` pipeline.
- eng (L): the `try` wraps only the read, so a counting bug shows as a stack trace, not a false `cannot read`. The risk-contract and `Bun.argv` wording is corrected.
- security (low): the script reads with `node:fs` `readFileSync`, not `Bun.file`. Bun 1.4.4 turns an `s3://` argument into an S3 request signed with the environment's credentials. The architecture's Data flow now names the argument as the one trust boundary.
- security (low): phase 1's gate counts imports (`1`, `readFileSync` from `node:fs`). This catches a bare package import, which Bun auto-installs in a fresh clone, and a slide back to `Bun.file`.
- dx: an empty argument prints `wc-lite: no file given`, which costs one `|| path === ""`. [[projects/wc-lite-2/decisions/0002-counting-rules-and-cli-contract]] is updated.
- dx: each test is one `toEqual` on `{ exitCode, stdout, stderr }`, so a crash shows its stack trace.
- dx: the README line is a `- ` list item running `bun tools/wc-lite.ts Readme.md`. A literal `<file>` is a bash syntax error when pasted, and a plain line renders glued to `Test`.
- dx: Assumptions gains a `### DX` block (persona, first-run bar, magical moment) for forge-dx.

### Economy sweep — cuts
- Phase 1's `s3:/b/k` gate line (added by security): it only re-proved the import count, which `Bun.file` already fails because it needs no import. The control itself stays in Work.
- Phase 2's `(cd tools && bun test)` gate line (added by eng): the brief asks only for `bun test tools/` from the root. `import.meta.dir` stays in Work, where it costs nothing.
- Phase 2's line that ran the README command (added by dx): the contains-check, phase 1's gate and the tests already prove it.
- Phase 2's "that line is the last" check (added by dx): `numstat 1 0` already enforces one line.
- Phase 2's `git status --porcelain tools/` check (added by eng): a leftover break turns "the first check passes again" red, and a committed one shows in the file list.
- Prose trims across the three passes' additions. No obligation changed.

### Auto-decisions (--auto mode only)
- The eng and dx passes collided on the empty argument. eng accepted `wc-lite: cannot read ` with a blank path; dx made it `wc-lite: no file given`. → dx's version (principle 1: the truthful line for an argument that names no file, for one condition).
- Should phase 2 pin "the argument is a local path" in a seventh test (security)? → No. Phase 1's import count pins it, and phase 2's file list forbids touching the script (principle 1: fewest parts; inside this plan, principle 2 does not separate the options).
- Should `cannot read <path>` give the reason the read failed (dx)? → No, keep the one plain line (principle 4; the brief asks for "one plain error line", and the echoed path already shows a typo).
- Should `no file given` carry a usage hint (dx)? → No (principle 4; the README line is the one home for usage, and a second copy in the ADR, gate and test would drift).

### Open taste decisions
- None.

### User Challenges (never auto-decided)
- None. Every pass and the sweep checked the plan against the brief's own choices. Both phases are the brief's two tickets, and nothing beyond the ask adds a phase.

### Reviewer delta grades & disagreements
- Ungraded: the reviewer pass was skipped (above). The claimed deltas stand as the personas reported them:
  - eng: edges 8→9, idempotency 7→9, integrity 8→9, errors 8→9, tests 6→9, perf 9→9, gates 5→9, economy 9→9
  - security: trust boundary 5→9, supply chain 7→9, release closure 10→10
  - dx: 5-min path 7→9, errors 7→9, docs 5→9, output 9→9
  - sweep: economy 7→9
