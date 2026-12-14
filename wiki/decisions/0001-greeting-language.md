# 0001: Greeting language for greeting.txt

Part of [[index]]. Ticket SBX-10.

## Context

SBX-10 asks for a `greeting.txt` at the repository root holding one short
greeting, in a language the owner must pick explicitly: French, Spanish or
Italian, with no default. Work was blocked until that pick landed.

## Decision

Answers to the plan's questions: Q1: Italian. `greeting.txt` holds `Ciao!`.

## Why

The owner answered Q1 ("Which language should the greeting use?") directly
with Italian — the newest and only recorded answer, so it stands as given,
not inferred from option order.

## Alternatives

- French (`Bonjour!`) — offered, not chosen.
- Spanish (`¡Hola!`) — offered, not chosen.

## Consequences

`greeting.txt` is `Ciao!` followed by one LF, no BOM, no extra lines. The
done-when check must be run with `GREETING_LANGUAGE=Italian` to match.
