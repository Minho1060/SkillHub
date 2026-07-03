#!/usr/bin/env node
/*
 * Daily AI Radar - Artifact Encoding Guard
 *
 * Verifies saved Markdown/HTML/JSON artifacts before external delivery.
 * It catches common UTF-8 -> Windows codepage mojibake introduced by
 * PowerShell default encoding round-trips.
 */

const fs = require("fs");
const path = require("path");

const MOJIBAKE_MARKERS = [
  "浠婂",
  "鏉ユ",
  "涓€",
  "銆",
  "锛",
  "鈥",
  "脳",
  "�",
];

const ASCII_LOSS_PATTERNS = [
  { name: "repeated-question-marks", regex: /\?{4,}/g },
];

function usage() {
  console.error("Usage: node scripts/check-artifact-encoding.js <artifact.md|artifact.html|artifact.json> [...]");
}

function visibleTextForScan(filePath, text) {
  if (!/\.html?$/i.test(filePath)) return text;
  return text
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");
}

function scanFile(filePath) {
  const resolved = path.resolve(filePath);
  if (!fs.existsSync(resolved)) {
    return { file: resolved, ok: false, error: "file not found" };
  }

  const raw = fs.readFileSync(resolved, "utf8");
  const text = visibleTextForScan(resolved, raw);
  const markers = MOJIBAKE_MARKERS.filter((marker) => text.includes(marker));
  const asciiLoss = ASCII_LOSS_PATTERNS.flatMap((pattern) => {
    const matches = [...text.matchAll(pattern.regex)].map((match) => match[0]);
    return matches.length ? [{ pattern: pattern.name, examples: matches.slice(0, 5) }] : [];
  });
  return {
    file: resolved,
    ok: markers.length === 0 && asciiLoss.length === 0,
    markers,
    asciiLoss,
  };
}

const files = process.argv.slice(2);
if (files.length === 0) {
  usage();
  process.exit(2);
}

const results = files.map(scanFile);
const failed = results.filter((result) => !result.ok);
console.log(JSON.stringify({ status: failed.length ? "error" : "ok", results }, null, 2));
if (failed.length) process.exit(1);
