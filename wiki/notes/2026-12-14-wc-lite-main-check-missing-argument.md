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
selector, asserting (not just printing) `selected.source`, `selected.command` and each
split step's exit code:

```
$ bun --eval 'import { strict as assert } from "node:assert"; import { readFileSync } from "node:fs"; import { checkCommand, checkSteps } from "/home/arnold/arnold/main-check.ts"; const workflow=readFileSync(".github/workflows/wc-lite.yml","utf8"); const run=workflow.match(/^\s*-?\s*run:\s*(.+)$/m)?.[1]?.trim(); assert.ok(run); assert.ok(run.includes("bun tools/wc-lite.ts Readme.md")); assert.ok(run.includes("test ")); const selected=checkCommand(process.cwd(),[],{command:"bun tools/wc-lite.ts",phase:1,tools:[]}); assert.equal(selected?.source,".github/workflows/wc-lite.yml"); assert.equal(selected?.command,run); for(const step of checkSteps(run)){const p=Bun.spawnSync(["sh","-c",step],{stdout:"inherit",stderr:"inherit"});assert.equal(p.exitCode,0);} console.log("PASS: explicit workflow overrides the invalid fallback; all selected steps pass");'
3 16 95
PASS: explicit workflow overrides the invalid fallback; all selected steps pass
```

Also checked that collapsing the run line's two tool invocations into one (via a shell
variable) breaks under this exact split, since each `&&` half runs in its own shell and
the variable would not survive to the second one:

```
$ out=$(bun tools/wc-lite.ts Readme.md); echo "step1 exit=$?"
step1 exit=0
$ sh -c 'test "$out" = "$(wc -l -w -m < Readme.md | xargs)"'; echo "step2 exit=$?"
step2 exit=1
```

## What this does not fix

The underlying `gateCommand()` heuristic still exists and could pick an incomplete
command for some other repo or future phase with no CI of its own. That is a shared
Arnold behavior outside `<arnold>`, which this ticket's runbook says never to edit; out
of scope here (see risks in the ticket brief).
