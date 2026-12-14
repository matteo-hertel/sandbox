# 0002: An explicit workflow for the wc-lite main-check, not a root package or a CLI change

Part of [[index]]. Ticket LOCAL-58. Incident: [[notes/2026-12-14-wc-lite-main-check-missing-argument]].

## Context

After PR #85 merged `tools/wc-lite.ts` (wc-lite-2 phase 1), Arnold's main-check started
failing every merge: with no `package.json` scripts and no `.github/workflows`, it fell
back to a phase-gate command extracted from the plan's prose, which ran
`bun tools/wc-lite.ts` with no filename. The tool's error for that case
(`wc-lite: no file given`, exit 1) is correct and required by the locked
[[projects/wc-lite-2/plan]]; the fix has to live in how the check calls the tool, not in
the tool itself, and the full test suite and README usage line stay with wc-lite-2
phase 2's own ticket.

## Decision

Add one minimal GitHub Actions workflow, `.github/workflows/wc-lite.yml`, whose only
job step is a single-line `run:`:

```
bun tools/wc-lite.ts Readme.md && test "$(bun tools/wc-lite.ts Readme.md)" = "$(wc -l -w -m < Readme.md | xargs)"
```

No root `package.json`, no new dependency, and `tools/wc-lite.ts` is unchanged.

## Why

`main-check.ts`'s `namedCommand()` prefers, in order: an active project rule, then
`package.json` `test`/`typecheck` scripts, then a repo's own CI workflow `run:` lines,
and only falls back to a merged phase's plan-gate text when none of those exist. An
explicit workflow is the cheapest way to give it the one thing the fallback lacked — a
real filename — without touching the tool's contract (see the project's
[[projects/wc-lite-2/decisions/0002-counting-rules-and-cli-contract]], which defines
that contract) or the locked plan gate the bad command came from. It is a plain file:
reversible, no install surface, no runtime behavior change. The command runs the tool
once with a known-good exit check (`&&`), then independently re-derives the counts and
compares them to real `wc`, so a missing filename, wrong counts, or a valid-looking
output on a failing exit are all caught (the main-check reader also splits `&&` into
separately-run steps, so each half must stand on its own — see the note).

## Alternatives

- A root `package.json` `test`/`typecheck` script running the same command — rejected:
  it is a bigger surface (a `package.json` this project does not otherwise have) for the
  same effect, and the brief says explicitly "Add no root package.json."
- Making `tools/wc-lite.ts` default to `Readme.md` (or any file) when no argument is
  given — rejected: it changes the tool's documented, locked contract ("no file given"
  must stay an error), which is wc-lite-2's own
  [[projects/wc-lite-2/decisions/0002-counting-rules-and-cli-contract]] and this ticket
  is scoped to the check, not the tool.
- Editing the wc-lite-2 phase 1 gate text so `gateCommand()` extracts a correct command
  — rejected: that plan is locked and reconciled by `forge-ship`, not a hotfix ticket;
  rewriting it here would blur ticket boundaries and leave the repo with no explicit CI,
  so the same fallback misfire could resurface on the next phase.
- A `main-check` project rule naming the command directly (the highest-priority path in
  `namedCommand()`) — rejected for now: setting that rule is an owner action (a chat
  proposal), not a worker's, per this repo's factory protocol.

## Consequences

Future merges to this repo run this exact command until a later ticket (wc-lite-2 phase
2, or a repo-wide CI need) replaces it. The workflow checks `wc-lite` only — no other
proof-of-concept folder in this repo gets CI from it. A future non-ASCII `Readme.md`
would still expose the project's known UTF-16-vs-`wc` character-count difference
(already out of scope for wc-lite-2). This is also the first real GitHub Actions CI this
repo has for `wc-lite`, beyond what Arnold's main-check alone gave it.
