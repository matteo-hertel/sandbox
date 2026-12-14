# 2026-12-14: main-check ran wc-lite with no filename

Part of [[index]]. Ticket LOCAL-58. Steering: `main-red-7bd5609ce879` (arnold).

## Timeline

- 2026-12-14 — PR #85 merges LOCAL-56 (wc-lite-2 phase 1), adding `tools/wc-lite.ts` at `7bd5609`.
- Arnold's main-check builds the new head. The repo has an empty `package.json` (no
  `test`/`typecheck` scripts) and no `.github/workflows/*.yml`, so `checkCommand()`
  (`/home/arnold/arnold/main-check.ts`) falls past both of those and uses `projectGate()`:
  the latest merged phase's gate command, pulled out of the phase ticket's `doneWhen`
  text by `gateCommand()` — the first backticked span that looks like a shell command.
  That extraction dropped the filename, so the command it ran was `bun tools/wc-lite.ts`.
- `tools/wc-lite.ts` correctly treats a missing filename as an error (`wc-lite: no file
  given`, exit 1) — the tool is not the bug.
- main-check reads that nonzero exit as main red and holds every later merge. Steering
  posted 2026-12-14T12:05:39Z:
  ```
  $ bun tools/wc-lite.ts
  wc-lite: no file given
  ```

## Root cause

The repository names no explicit CI check for main-check to prefer (no `package.json`
script, no `.github/workflows`), so it fell back to a heuristic meant for a project's
*planning prose*, not a real invocation — `gateCommand()` regex-extracts the first
backticked span from a phase's done-when text, which is written for a human reader
(often a placeholder path like `<file>`) and never guaranteed to be a runnable,
filename-complete command.

## What prevents recurrence

Added `.github/workflows/wc-lite.yml` ([[decisions/0002-explicit-wc-lite-main-check]]):
one workflow, one single-line `run:` step. `namedCommand()` reads a repo's
`.github/workflows/*.yml` **before** ever reaching the phase-gate fallback, so this
repo's main-check now always runs an explicit, filename-complete command and the
gate-text fallback is no longer consulted for it. Verified directly against the real
selector:

```
$ bun --eval '... checkCommand(...) ...'
3 16 95
PASS: explicit workflow overrides the invalid fallback; all selected steps pass
```

(`selected.source === ".github/workflows/wc-lite.yml"`, not the phase-1 gate.)

## What this does not fix

The underlying `gateCommand()` heuristic still exists and could pick an incomplete
command for some other repo or future phase with no CI of its own. That is a shared
Arnold behavior outside `<arnold>`, which this ticket's runbook says never to edit; out
of scope here (see risks in the ticket brief).
