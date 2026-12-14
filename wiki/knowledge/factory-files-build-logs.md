# The factory files build-log entries

Part of [[knowledge/INDEX]]. Applies to [[build-log]] and every `wiki/projects/<slug>/build-log.md`.

A build or fix worker does not write build-log lines, plan status or build-log index links. The factory files them in its own chore ticket after the phase's PR ships (for example LOCAL-46 and LOCAL-53). Where a plan's Work says "paste … into the build log", the worker runs the gate and reports the output in its result and PR; the chore ticket files it. A review that finds no build-log entry on a phase PR is expected, not a defect.

## Timeline

- 2026-12-14 — Compiled from the owner's line directive on LOCAL-57: "Don't write build-log lines; the factory files them in its own chore ticket."
