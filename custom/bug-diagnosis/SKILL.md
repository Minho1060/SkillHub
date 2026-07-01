---
name: bug-diagnosis
description: Bug triage and fix-planning workflow. Use when Codex is asked to investigate a bug, regression, error, broken behavior, reproduction steps, expected versus actual result, failing page, failing test, or root cause before code changes. Produces likely causes, files to inspect, a fix plan, and risk points before editing.
---

# Bug Diagnosis

## Core Rule

Diagnose before editing. Do not modify code during the initial diagnosis unless the user explicitly asks to proceed with a fix in the same request and the cause is clear.

Use the user's bug report as evidence. If any of phenomenon, reproduction steps, expected result, actual result, affected page, affected file, environment, or recent change context is missing and materially affects diagnosis, ask for it or state the assumption.

## Diagnosis Workflow

1. Restate The Bug
   - Summarize the observed behavior.
   - Capture reproduction steps, expected result, actual result, and affected files or pages when provided.

2. Inspect Relevant Context
   - Read likely files before deciding.
   - Check routing, state, data fetching, permissions, validation, styling, tests, and recent diffs when relevant.
   - Prefer targeted search over broad exploration.

3. Identify Likely Causes
   - List plausible causes ordered by likelihood.
   - Tie each cause to concrete evidence from files or behavior.
   - Distinguish confirmed facts from hypotheses.

4. List Files To Inspect Or Change
   - Name files already inspected.
   - Name files likely needing changes and why.
   - Avoid expanding scope into unrelated cleanup.

5. Propose Fix Plan
   - Give the smallest safe fix first.
   - Include expected behavior after the fix.
   - Note whether tests should be added or updated.

6. Risk Points
   - Call out likely regressions, shared behavior, auth, data, API, styling, and mobile risks.

End by asking for confirmation before edits when the user asked only for diagnosis. If the user asked to fix and the scope is clear, proceed with a small targeted implementation and then test.
