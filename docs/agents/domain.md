# Domain Docs

This is a single-context repository for `codex-github-router`, the router that
delivers GitHub events to Codex.
This file tells the engineering skills how to consume its domain documentation.

## Before exploring, read these when present

- `AGENTS.md` for repository workflow and contributor rules.
- `GLOSSARY.md` at the repository root.
- `docs/adr/` for decisions that touch the area you are about to work in.

None of these except `AGENTS.md` exists yet. When one is missing, proceed
silently. Don't flag its absence, and don't suggest creating it upfront. The
`/domain-modeling` skill creates them when terms or decisions actually get
resolved.

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor
proposal, a hypothesis, a test name), use the term as `GLOSSARY.md` defines it.
Don't drift to synonyms the glossary explicitly avoids.

## Flag ADR conflicts

If your output contradicts an existing ADR, say so explicitly rather than
silently overriding it.
