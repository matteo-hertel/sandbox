# ADR 0002 — counting rules and the command-line contract

Part of [[index]]. Status: **accepted (assumed), 2026-12-14, project wc-lite-2.** Taken headless under forge-principles rule 10: no one was available, so the recommended option is locked. Two-way door: every rule below is one expression. Lives here because the line restricts writes to `wiki/projects/wc-lite-2/`; promote to `wiki/decisions/` when that path is open.

## Context

[[projects/wc-lite-2/brief]] says the tool "prints `lines words chars` for the file" and that "A missing file prints one plain error line and exits 1". It does not say what a line, a word or a char is, how the three numbers are separated, which stream the error goes to, or what happens with no argument or a path that is not a readable file. "Flags, stdin, globbing, Unicode edge cases" are out of scope. The tool is called `wc-lite`, and GNU `wc` 9.4 is installed here as an independent oracle.

## Decision

- **Lines** are the newline characters (`\n`) in the file, as `wc -l` counts them. A last line with no trailing newline is not counted: `a b` is `0 2 3`.
- **Words** are runs of non-whitespace characters, as `wc -w` counts them. An empty or whitespace-only file has none.
- **Chars** are `text.length` of the file decoded as UTF-8 (UTF-16 code units). For ASCII this is `wc -m`; beyond the Basic Multilingual Plane (an emoji) it differs, and the brief puts that out of scope.
- **Output** is the three numbers separated by single spaces on one line of stdout, `<lines> <words> <chars>`: no filename, no padding, no labels.
- **Errors** are one line on stderr, nothing on stdout, exit code 1: `wc-lite: cannot read <path>` for any path that cannot be read (missing, a directory, no permission), `wc-lite: no file given` when there is no argument or it is empty (`""`, what `"$F"` passes when `F` is unset; harden dx, 2026-12-14). No stack trace.
- **Arguments:** the first one is the file; any others are ignored (flags, stdin and globbing are out of scope, so there is nothing to parse).

## Why

- Matching `wc` on the three counts is the least surprising reading of "wc-lite", and it gives the build an oracle that shares no code with the tool: the plan's Risk gate compares against `wc -l -w -m`.
- Single spaces and no filename are the brief's literal `lines words chars`; `wc`'s padded columns and trailing filename are decoration the brief did not ask for.
- stderr for the error keeps stdout clean for the one thing the tool prints. One message per cause, both truthful: a directory is not "missing", so the message says "cannot read".
- No argument is the missing-file case in another form; without a branch, `Bun.argv[2]` is `undefined` and the read would throw a stack trace, which breaks "one plain error line". An empty argument names no file either; sent to the read it prints `wc-lite: cannot read ` with a blank path, a line that names nothing.

## Alternatives considered

**`wc` semantics (chosen).** Pros: a known reference; an independent oracle; `printf 'a b'` gives the same `0 2 3` as `wc`. Cons: an unterminated last line is not counted, which surprises someone who thinks "lines" means text lines.

**Text lines (count the last unterminated line).** Pros: `a b` reads as 1 line. Cons: departs from `wc`, so no oracle; an empty file needs a special case to stay `0`. The fallback in the plan's Risk contract if the owner prefers it: add 1 when the file is non-empty and does not end in `\n`.

**Chars as code points (`[...text].length`).** Pros: an emoji counts as 1, as `wc -m` does. Cons: more work than `text.length` for a case the brief excludes. **Evidence that would change this:** the owner asks for non-ASCII text to count right.

**Output like `wc` (padded columns plus filename).** Pros: familiar. Cons: not what the brief prints, and the padding width needs its own rule.

**Error on stdout, or exit 2 for usage.** Pros: none the brief asks for. Cons: the brief fixes exit 1 for the missing file, and a second exit code is a second contract.

## Consequences

- The tests pin the rules with four fixtures whose expected output came from `wc -l -w -m`: `one two\nthree\n` → `2 3 14`, `a b` → `0 2 3`, an empty file → `0 0 0`, `  a\t\tb  \n\n c\n` → `3 3 13`.
- Reading the whole file into one string bounds the tool by memory; fine for the brief's "a text file", not for a multi-gigabyte log.
- A file that is not valid UTF-8 decodes with replacement characters, so `chars` is not a byte count; unspecified, out of scope with the other Unicode cases.
