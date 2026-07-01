---
name: dev-flow
description: End-to-end small-step software development workflow. Use when Codex is asked to handle a complete coding change from requirement breakdown through scoped implementation, testing, code review, and commit or PR preparation. Do not use for read-only project reconnaissance, standalone bug diagnosis, standalone refactor planning, or project documentation unless the user asks for a full development cycle.
---

# Dev Flow

## Core Rule

Run full coding work as a staged, small-step process. Do not jump from a vague request directly into broad edits. First align the goal, boundaries, risks, and acceptance criteria; then implement only the approved scope; then verify, review, and prepare delivery notes.

Use this skill only when the user wants a complete development cycle. If the user asks for a narrower task, follow that task's stated scope instead of forcing the full workflow.

Respect repository instructions first. If local AGENTS.md or user instructions conflict with this skill, follow the higher-priority instruction and call out the conflict when it affects execution.

## Phase 1: Requirement Breakdown

Before editing code, inspect enough project context to answer:

1. Background
   - Identify what the project or touched module appears to do.
   - Classify the request as feature, bug fix, UI improvement, refactor, test, review, or release work.
   - Explain why the change is needed based on the request and observed code.

2. Problem and Scope
   - State the concrete problem to solve.
   - Define what level of completion is expected in this pass.
   - List what is explicitly out of scope.

3. Likely Files
   - List files or modules likely involved.
   - Do not modify files merely because they are adjacent.

4. Protected Areas
   - Name logic, APIs, pages, components, data contracts, or workflows that should not change.
   - Flag unclear ownership or business rules before editing.

5. Acceptance Criteria
   - Define functional, UI or UX, and code-quality completion criteria.

6. Verification Plan
   - Identify commands to run: tests, typecheck, lint, build, or targeted scripts.
   - Identify manual, browser, or regression checks when applicable.

7. Risk Review
   - Call out likely impact areas and risks such as style leakage, over-refactor, dependencies, data, security, or compatibility.

End with a short execution recommendation. If confirmation is required, stop and ask.

## Phase 2: Small-Step Implementation

Implement one coherent change at a time.

Rules:

- Modify only files directly related to the approved task.
- Avoid opportunistic refactors, directory reshaping, dependency additions, and unrelated formatting churn.
- Do not delete existing behavior unless explicitly required and dependency impact is checked.
- Do not batch-delete files or directories. If multiple files need removal, stop and ask.
- Prefer existing project patterns, helpers, test style, and architecture.
- If an important assumption becomes uncertain, stop and ask instead of inventing product intent.

After each implementation step, report files changed, what changed, why it was necessary, whether scope changed, residual risks, and the recommended next step.

## Phase 3: Testing

Test the completed change without adding new functionality. Use available project commands and explain missing checks.

Run or assess, in order when applicable:

1. Unit tests.
2. Type checks.
3. Lint.
4. Build.
5. Manual testing steps and expected results.
6. Browser testing for frontend work.
7. Regression testing for likely affected flows.

End with passed checks, failed checks, failure reasons, whether work can proceed, and whether fixes are required first.

## Phase 4: Code Review

Review the completed diff before commit or PR preparation. Default to a bug-finding stance.

Check scope control, change rationale, boundary conditions, security, deleted code, and business logic. Conclude with exactly one of: can continue, needs small fix, needs partial rollback, or needs a new plan. If fixes need user approval, describe the issue and wait.

## Phase 5: Commit And Retrospective

Do not commit, push, or open a PR unless the user explicitly asks or confirms.

Prepare:

- One honest conventional commit suggestion.
- PR description with changes, rationale, files, tests, risks, and reviewer focus.
- Issue log covering problems, causes, resolutions, and prevention.
- Process recap with durable AGENTS.md suggestions only when appropriate.
- Documentation update check for README.md, .env.example, docs/, CHANGELOG.md, or other project docs.

End with whether the change is commit-ready, PR-ready, has unfinished work, or contains risks requiring human confirmation.
