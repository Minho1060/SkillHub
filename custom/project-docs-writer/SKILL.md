---
name: project-docs-writer
description: Project documentation writing workflow. Use when Codex is asked to create or update README, docs, onboarding notes, setup instructions, command references, environment variable documentation, directory explanations, development notes, or FAQ content for a software project. Must base documentation on repository files and not invent commands or configuration.
---

# Project Docs Writer

## Core Rule

Write project documentation from repository evidence. Do not invent installation commands, startup commands, environment variables, services, deployment steps, or tests that are not supported by project files.

Inspect README, package manifests, lockfiles, config files, scripts, env examples, docs, source layout, tests, and local AGENTS.md instructions before drafting. If something is not discoverable, say it is not documented or not found.

## Documentation Content

Generate or update documentation with these sections when relevant:

1. Project Overview
   - What the project appears to do.
   - Main users or workflows when inferable from code.

2. Installation
   - Dependency install commands only when supported by lockfiles or manifests.

3. Startup
   - Local dev, preview, server, or production commands only when supported by scripts or docs.

4. Environment Variables
   - Variables from .env.example, config, validation schemas, or docs.
   - Mark unknown required values without guessing secrets.

5. Common Commands
   - Test, lint, typecheck, build, format, migration, seed, or other scripts.
   - State when common commands are absent.

6. Directory Structure
   - Explain major directories and important files.

7. Development Notes
   - Capture project-specific constraints, risk areas, generated files, style conventions, and testing expectations.

8. FAQ Or Troubleshooting
   - Include only issues supported by existing docs, scripts, errors, or project structure.

## Editing Rules

- Preserve existing useful documentation and improve it in place when updating a file.
- Keep claims precise and traceable to project files.
- Do not expose secrets.
- Do not add unrelated marketing copy.
- If documentation requires running commands or inspecting generated output, explain what was run and what was not run.
