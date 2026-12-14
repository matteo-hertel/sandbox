# Brief: wc-lite

Surfaces: none

## Problem
The sandbox repository has no small command-line tool to try a multi-ticket project on.

## Who
The factory's owner, proving that a project starts from a written brief.

## What it is
A tiny Bun script, `tools/wc-lite.ts`, that reads a text file and prints its line, word and character counts, plus a test file for it.

## What done looks like
- `bun tools/wc-lite.ts <file>` prints `lines words chars` for the file.
- A missing file prints one plain error line and exits 1.
- `bun test tools/` passes.
- Two tickets at most: the script, then its tests and a README line.

## Constraints
- No dependencies. No UI. Nothing outside `tools/` and the README.

## Not in scope
Flags, stdin, globbing, Unicode edge cases.
