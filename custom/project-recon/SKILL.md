---
name: project-recon
description: Read-only project understanding workflow. Use when Codex is asked to read, inspect, understand, onboard to, summarize, or map a software project or repository before making changes. Produces a project understanding report covering tech stack, directory structure, startup and test commands, core modules, and modification risks. Do not modify code.
---

# Project Recon

## Core Rule

Read the project and produce a project understanding report. Do not modify code, configuration, dependencies, generated files, or documentation unless the user explicitly changes the task after the report.

Prefer repository evidence over guesses. Use README, package manifests, config files, lockfiles, source layout, scripts, tests, and local AGENTS.md instructions. If a command or dependency cannot be found in project files, say so instead of inventing it.

## Report Structure

Produce these sections:

1. Tech Stack
   - Main frontend, backend, database, framework, build, and tooling choices.
   - Whether the project uses TypeScript, Tailwind, component libraries, test frameworks, or notable runtime tools.

2. Directory Structure
   - What each major directory is responsible for.
   - Where pages, components, utilities, APIs, configuration, tests, and assets appear to live.
   - Which directories are core and which should not be changed casually.

3. Startup
   - Dependency installation command if discoverable.
   - Local development command if discoverable.
   - Required environment variables or examples when project files reveal them.
   - Prefer README instructions when they match scripts and config.

4. Test And Quality Commands
   - Identify test, lint, typecheck, build, format, and related commands.
   - State clearly when a command is absent or not discoverable.

5. Core Modules
   - List core feature modules and what each seems to handle.
   - Point to the first files to inspect for likely future changes.

6. Modification Risks
   - Identify high-risk files and directories.
   - Call out global styles, global config, auth, APIs, database, shared state, routing, build config, and generated artifacts.
   - State what to verify before changing these areas.

End by waiting for user confirmation or the next task.
