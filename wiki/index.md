# sandbox-local-7-f32057fd — Engineering Wiki

Obsidian-style wiki. **Source of truth for the _why_.** Code says what; this says why.

## What this is (one line)

_filled by forge-discovery_

## Map of content

- [[brief]] — what we're building, for whom, the feel, non-goals
- [[plan]] — the phased build plan; each phase has a verifiable gate + branch
- [[architecture]] — components & boundaries, central bet, scale assumptions (reconciled by forge-ship each phase)
- [[build-log]] — one entry per phase: the gate met before merge
- [[learnings]] — review lessons + the rule-to-remember (running)
- [[retro]] — build retrospectives, synthesis across phases (running)
- [[improvements]] — what I'd do with more time / deliberate scope cuts (running)
- [[RULES]] — the full agent rules: wiki, ADRs, notes, capture, branches

### Projects

- wc-lite-2 — a tiny Bun word-count script, `tools/wc-lite.ts`
  - [[projects/wc-lite-2/brief]] · [[projects/wc-lite-2/plan]] · [[projects/wc-lite-2/architecture]] · [[projects/wc-lite-2/build-log]]
  - [[projects/wc-lite-2/decisions/0001-one-script-black-box-tests]] — one script, tested from outside
  - [[projects/wc-lite-2/decisions/0002-counting-rules-and-cli-contract]] — `wc -l -w -m` counting rules and the error lines

### Decisions (ADRs)

- [[decisions/0001-greeting-language]] — owner picked Italian for SBX-10's `greeting.txt`
- [[decisions/0002-explicit-wc-lite-main-check]] — LOCAL-58: an explicit `.github/workflows/wc-lite.yml`, not a root package or a CLI change, to fix main-check running `wc-lite` with no filename

### Incident notes

- [[notes/2026-11-10-tip-calc-gate-checks-in-one-test]] — tip-calc's gate checks covered one browser context, skipped exact values, and measured boxes and face counts instead of text and font files
- [[notes/2026-11-10-tip-calc-preset-tests-survived-mutations]] — tip-calc preset tests passed with the validator guard removed, a Bill-dependent press, a wrapped row, a text compare and a toggle-off repeat tap; cases added for each
- [[notes/2026-12-14-wc-lite-main-check-missing-argument]] — LOCAL-58: main-check fell back to a plan-gate command extracted from prose, which dropped `wc-lite`'s filename and held every merge

## Knowledge base

Ingested context the build rests on — business rationale, research, email,
conversations. Living articles with Timelines; ingest with `forge-wiki`.

- [[knowledge/INDEX]] · [[knowledge/factory-files-build-logs]] — the factory files build-log entries in its own chore ticket

- [[knowledge/INDEX]] — topic directory for ingested context

## Reading order

1. [[brief]] — what and why
2. [[plan]] — how, in phases
3. [[architecture]] — the shape of it
