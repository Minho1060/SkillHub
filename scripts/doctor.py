#!/usr/bin/env python3
"""Lightweight read-only health checker for SkillHub and target projects.

Usage:
    python scripts/doctor.py
    python scripts/doctor.py --project <path>
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from pathlib import Path

DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
HARNESS_RE = re.compile(r"\b(Codex|Claude|Gemini|WorkBuddy|CodeBuddy|Antigravity)\b", re.I)
BRIDGES = (".claude/skills", ".workbuddy/skills", ".codebuddy/skills", ".gemini/skills")


def is_link(p: Path) -> bool:
    if p.is_symlink():
        return True
    isj = getattr(os.path, "isjunction", None)
    return bool(isj and isj(p))


def parse_frontmatter(skill_md: Path) -> tuple[dict[str, str], list[str], list[str]]:
    errs, warns = [], []
    try:
        raw = skill_md.read_bytes()
    except OSError as exc:
        return {}, [f"Cannot read SKILL.md: {exc}"], []
    if raw.startswith(b"\xef\xbb\xbf"):
        warns.append("SKILL.md has UTF-8 BOM (some harnesses fail to parse frontmatter)")
    try:
        lines = raw.decode("utf-8-sig").splitlines()
    except UnicodeDecodeError:
        return {}, ["SKILL.md is not valid UTF-8"], warns

    if not lines or lines[0].strip() != "---":
        return {}, ["Missing opening frontmatter '---'"], warns
    end = next((i for i in range(1, len(lines)) if lines[i].strip() == "---"), None)
    if end is None:
        return {}, ["Missing closing frontmatter '---'"], warns

    data, i = {}, 1
    while i < end:
        line = lines[i]
        if not line.strip() or line.lstrip().startswith("#") or line[0] in " \t" or ":" not in line:
            i += 1
            continue
        k, v = (x.strip() for x in line.split(":", 1))
        if v in (">", ">-", "|", "|-"):
            block = []
            i += 1
            while i < end and (not lines[i].strip() or lines[i][0] in " \t"):
                if lines[i].strip():
                    block.append(lines[i].strip())
                i += 1
            data[k] = (" " if v.startswith(">") else "\n").join(block)
        else:
            if len(v) >= 2 and v[0] == v[-1] and v[0] in "'\"":
                v = v[1:-1]
            data[k] = v
            i += 1
    return data, errs, warns


def check_hub(hub: Path) -> tuple[list[tuple[str, str, str]], str]:
    issues: list[tuple[str, str, str]] = []
    add = lambda lvl, scope, msg: issues.append((lvl, scope, msg))

    reg_file = hub / "registry" / "skills.json"
    if not reg_file.is_file():
        add("ERROR", "registry", f"Missing {reg_file}")
        return issues, "Registry missing"
    try:
        reg = json.loads(reg_file.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        add("ERROR", "registry", f"Invalid skills.json: {exc}")
        return issues, "Invalid registry"

    top_upd = reg.get("updated_at")
    if not isinstance(top_upd, str) or not DATE_RE.match(top_upd):
        add("ERROR", "registry", f"Invalid top-level updated_at: {top_upd!r}")
        top_upd = None

    skills = reg.get("skills")
    if not isinstance(skills, list):
        add("ERROR", "registry", "'skills' must be an array")
        return issues, "Invalid skills[]"

    disk = {
        t: sorted(p.name for p in (hub / t).iterdir() if p.is_dir() and not p.name.startswith("."))
        if (hub / t).is_dir()
        else []
        for t in ("custom", "external")
    }
    for dup in sorted(set(disk["custom"]) & set(disk["external"])):
        add("ERROR", f"skill:{dup}", f"Exists in both custom/{dup} and external/{dup}")

    seen, reg_paths, max_upd = set(), set(), None
    for s in skills:
        if not isinstance(s, dict):
            add("ERROR", "registry", "Non-object entry in skills[]")
            continue
        name, stype, path = s.get("name"), s.get("type"), s.get("path")
        scope = f"skill:{name or '?'}"
        if not isinstance(name, str) or not name:
            add("ERROR", scope, "Missing 'name'")
            continue
        if name in seen:
            add("ERROR", scope, "Duplicate registry entry")
        seen.add(name)
        if stype not in ("custom", "external"):
            add("ERROR", scope, f"Invalid type: {stype!r}")
        norm = str(path or "").replace("\\", "/").rstrip("/")
        if stype in ("custom", "external") and norm != f"{stype}/{name}":
            add("ERROR", scope, f"Path '{path}' != '{stype}/{name}'")
        reg_paths.add(norm)

        sdir = hub / norm
        if not sdir.is_dir():
            add("ERROR", scope, f"Directory missing: {norm}")
            continue
        smd = sdir / "SKILL.md"
        if not smd.is_file():
            add("ERROR", scope, f"Missing {norm}/SKILL.md")
        else:
            fm, fm_errs, fm_warns = parse_frontmatter(smd)
            for e in fm_errs:
                add("ERROR", scope, e)
            for w in fm_warns:
                add("WARN", scope, w)
            if not fm_errs:
                if fm.get("name") != name:
                    add("ERROR", scope, f"Frontmatter name {fm.get('name')!r} != '{name}'")
                if not fm.get("description"):
                    add("ERROR", scope, "Frontmatter missing 'description'")
                elif stype == "custom" and (m := HARNESS_RE.search(fm["description"])):
                    add("WARN", scope, f"Custom SKILL.md description mentions '{m.group(0)}'")

        upd = s.get("updated_at")
        if upd is not None:
            if not isinstance(upd, str) or not DATE_RE.match(upd):
                add("ERROR", scope, f"Invalid updated_at: {upd!r}")
            elif max_upd is None or upd > max_upd:
                max_upd = upd

        if stype == "custom":
            if m := HARNESS_RE.search(s.get("description") or ""):
                add("WARN", scope, f"Registry description mentions '{m.group(0)}'")
            if s.get("forked_from") is not None and not isinstance(s["forked_from"], dict):
                add("ERROR", scope, "'forked_from' must be an object")
        elif stype == "external":
            src = s.get("source")
            if not isinstance(src, dict) or not src.get("kind"):
                add("ERROR", scope, "Missing valid 'source.kind'")
            elif src.get("kind") in ("github", "git") and not s.get("last_upstream_commit"):
                add("WARN", scope, "Missing 'last_upstream_commit' (record on next update)")

    for t in ("custom", "external"):
        for n in disk[t]:
            if f"{t}/{n}" not in reg_paths:
                add("ERROR", f"skill:{n}", f"Unregistered directory: {t}/{n}/")

    if top_upd and max_upd and top_upd < max_upd:
        add("ERROR", "registry", f"Top updated_at ({top_upd}) < latest skill ({max_upd})")

    bundles = reg.get("bundles") or []
    b_seen = set()
    for b in bundles:
        bname = b.get("name") if isinstance(b, dict) else None
        bskills = b.get("skills") if isinstance(b, dict) else None
        if not bname or bname in b_seen or not isinstance(bskills, list) or not bskills:
            add("ERROR", f"bundle:{bname or '?'}", "Invalid or duplicate bundle")
            continue
        b_seen.add(bname)
        for sn in bskills:
            if sn not in seen:
                add("ERROR", f"bundle:{bname}", f"Unknown skill '{sn}'")

    if (hub / ".agents" / "skills").exists():
        add("WARN", "repo", "SkillHub contains .agents/skills (should not store project links)")

    header = (
        f"Registry: {len(skills)} skills | "
        f"Disk: {len(disk['custom'])} custom, {len(disk['external'])} external | "
        f"Bundles: {len(bundles)}"
    )
    return issues, header


def check_project(hub: Path, proj: Path) -> tuple[list[tuple[str, str, str]], list[str]]:
    issues, lines = [], []
    add = lambda lvl, scope, msg: issues.append((lvl, scope, msg))
    hub_r, proj_r = hub.resolve(), proj.resolve()
    if not proj_r.is_dir():
        add("ERROR", "project", f"Directory not found: {proj}")
        return issues, lines

    mounted_paths: list[str] = []
    agents_skills = proj_r / ".agents" / "skills"
    if agents_skills.is_dir():
        mounted_paths.append(".agents/skills/")
        for e in sorted(agents_skills.iterdir()):
            if e.name.startswith("."):
                continue
            if is_link(e):
                try:
                    target = e.resolve(strict=True)
                except OSError:
                    add("ERROR", f"mount:{e.name}", "Broken link in .agents/skills")
                    continue
                if not (target / "SKILL.md").is_file():
                    add("ERROR", f"mount:{e.name}", f"Target lacks SKILL.md: {target}")
                elif not target.is_relative_to(hub_r):
                    add("WARN", f"mount:{e.name}", f"Linked outside SkillHub: {target}")
                lines.append(f"  - {e.name} -> {target}")
            elif e.is_dir():
                add("WARN", f"mount:{e.name}", "Real directory (copy), not a link")
                lines.append(f"  - {e.name} (copy)")

    for rel in BRIDGES:
        bp = proj_r / rel
        if not bp.exists() and not is_link(bp):
            continue
        mounted_paths.append(rel)
        if is_link(bp):
            try:
                target = bp.resolve(strict=True)
                if agents_skills.exists() and target != agents_skills.resolve():
                    add("WARN", f"bridge:{rel}", f"Points to {target} instead of .agents/skills")
            except OSError:
                add("ERROR", f"bridge:{rel}", "Broken bridge link")
        elif bp.is_dir():
            for child in sorted(bp.iterdir()):
                if child.name.startswith("."):
                    continue
                if is_link(child):
                    try:
                        child.resolve(strict=True)
                    except OSError:
                        add("ERROR", f"bridge:{rel}", f"Broken direct link: {child.name}")
                elif child.is_dir():
                    add("WARN", f"bridge:{rel}", f"{child.name} is a copy, not a link")

    if mounted_paths and (proj_r / ".git").exists():
        ignored = set()
        for f in (proj_r / ".git" / "info" / "exclude", proj_r / ".gitignore"):
            if f.is_file():
                for raw in f.read_text(encoding="utf-8", errors="ignore").splitlines():
                    s = raw.strip()
                    if s and not s.startswith("#"):
                        ignored.add(s.rstrip("/"))
        missing = [
            p for p in mounted_paths
            if p.rstrip("/") not in ignored and p.split("/")[0] not in ignored
        ]
        if missing:
            add("WARN", "git-exclude", "Not covered by .git/info/exclude: " + ", ".join(missing))

    return issues, lines


def main() -> int:
    ap = argparse.ArgumentParser(description="SkillHub repository & project doctor")
    ap.add_argument("--hub", type=Path, default=Path(__file__).resolve().parent.parent)
    ap.add_argument("--project", type=Path, default=None, help="Target project to inspect")
    args = ap.parse_args()

    issues, header = check_hub(args.hub)
    print(f"SkillHub Doctor: {args.hub}\n  {header}")

    if args.project is not None:
        p_issues, mounted = check_project(args.hub, args.project)
        issues.extend(p_issues)
        print(f"Target Project: {args.project.resolve()} ({len(mounted)} mounted)")
        for m in mounted:
            print(m)

    for lvl, scope, msg in issues:
        print(f"  [{lvl}] ({scope}) {msg}")
    errs = sum(1 for lvl, _, _ in issues if lvl == "ERROR")
    warns = sum(1 for lvl, _, _ in issues if lvl == "WARN")
    print(f"Summary: {errs} error(s), {warns} warning(s)")
    return 1 if errs else 0


if __name__ == "__main__":
    sys.exit(main())
