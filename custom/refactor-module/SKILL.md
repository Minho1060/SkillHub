---
name: refactor-module
description: Behavior-preserving module refactor workflow. Use when Codex is asked to refactor a specific module, component, service, utility, or code area to improve readability, reduce duplication, simplify structure, or isolate responsibilities while preserving current behavior, public APIs, dependencies, and user-visible flows.
---

# Refactor Module

## Core Rule

Refactor only the requested module or clearly related files. Preserve current behavior, public APIs, data contracts, routing, visual output, permissions, and dependencies unless the user explicitly expands the scope.

Do not start by editing. First write a refactor plan and explain how behavior equivalence will be verified.

## Refactor Plan

Before changes, produce:

1. Target Module
   - Confirm the module path or code area.
   - Summarize what it currently does.

2. Goals
   - Improve readability.
   - Reduce duplication.
   - Preserve existing behavior.
   - Preserve public API.
   - Avoid new dependencies.

3. Non-Goals
   - List logic, UI, data contracts, tests, or architecture that should not change.
   - Call out any requested change that is not actually a refactor.

4. Proposed Changes
   - Describe small refactor steps.
   - Explain why each step reduces complexity or duplication.
   - Avoid broad rewrites without a direct payoff.

5. Equivalence Verification
   - Identify existing tests, snapshots, typechecks, lint, builds, or manual flows.
   - State what outputs, APIs, UI states, and edge cases must remain the same.

Ask for confirmation if user instructions require it or if behavior preservation is uncertain.

## Implementation Rules

- Keep edits local to the module and direct dependents.
- Prefer moving or extracting code only when it lowers real complexity.
- Do not rename public exports, routes, props, database fields, environment variables, or API payloads without explicit approval.
- Do not introduce new dependencies.
- Do not delete old logic unless the replacement path is verified.

After implementation, run the agreed checks and summarize whether behavior appears preserved.
