#!/usr/bin/env node
/*
 * Daily AI Radar - Configuration Helper
 *
 * Stores conversational setup choices in ~/.daily-ai-radar/config.json.
 * This script does not set cron jobs or install dependencies.
 */

const fs = require("fs");
const path = require("path");
const os = require("os");

const DEFAULT_CONFIG_PATH = process.env.DAILY_AI_RADAR_CONFIG
  || path.join(os.homedir(), ".daily-ai-radar", "config.json");

const DEFAULT_CONFIG = {
  language: "bilingual",
  timezone: "Asia/Shanghai",
  frequency: "daily",
  deliveryTime: "08:00",
  weeklyDay: null,
  summary: {
    length: "standard",
    tone: "sharp",
    focus: "builder-relevance",
  },
  output: {
    text: true,
    slides: true,
    pdf: false,
  },
  delivery: {
    method: "none",
    outputDir: null,
    telegram: {
      chatId: null,
    },
    email: {
      to: null,
      from: null,
      subject: "Daily AI Radar",
    },
  },
  onboardingComplete: false,
};

function parseArgs(argv) {
  const args = {
    config: DEFAULT_CONFIG_PATH,
    init: false,
    show: false,
    set: [],
    copyPrompts: false,
    sourcePrompts: path.join(path.resolve(__dirname, ".."), "prompts"),
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--config") args.config = argv[++i];
    else if (arg === "--init") args.init = true;
    else if (arg === "--show") args.show = true;
    else if (arg === "--set") args.set.push(argv[++i]);
    else if (arg === "--copy-prompts") args.copyPrompts = true;
    else if (arg === "--source-prompts") args.sourcePrompts = argv[++i];
    else if (arg === "--help" || arg === "-h") {
      console.log(`Usage: node configure.js [options]

Options:
  --config PATH                 Config path. Defaults to ~/.daily-ai-radar/config.json.
  --init                        Create config with defaults if missing.
  --show                        Print current config.
  --set key=value               Set a dotted key, repeatable.
  --copy-prompts                Copy default prompts to the user config prompt directory.
  --source-prompts PATH         Source prompt directory for --copy-prompts.`);
      process.exit(0);
    }
  }

  return args;
}

function ensureDir(filePath) {
  fs.mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });
}

function readConfig(configPath) {
  if (!fs.existsSync(configPath)) return structuredClone(DEFAULT_CONFIG);
  const current = JSON.parse(fs.readFileSync(configPath, "utf8"));
  return merge(DEFAULT_CONFIG, current);
}

function merge(base, override) {
  if (!override || typeof override !== "object" || Array.isArray(override)) return override ?? base;
  const output = { ...base };
  for (const [key, value] of Object.entries(override)) {
    if (value && typeof value === "object" && !Array.isArray(value) && base && typeof base[key] === "object") {
      output[key] = merge(base[key], value);
    } else {
      output[key] = value;
    }
  }
  return output;
}

function coerce(value) {
  if (value === "true") return true;
  if (value === "false") return false;
  if (value === "null") return null;
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  return value;
}

function setDotted(target, assignment) {
  const idx = assignment.indexOf("=");
  if (idx === -1) throw new Error(`Expected key=value, got: ${assignment}`);
  const key = assignment.slice(0, idx);
  const value = coerce(assignment.slice(idx + 1));
  const parts = key.split(".");

  let cursor = target;
  for (const part of parts.slice(0, -1)) {
    if (!cursor[part] || typeof cursor[part] !== "object") cursor[part] = {};
    cursor = cursor[part];
  }
  cursor[parts[parts.length - 1]] = value;
}

function writeConfig(configPath, config) {
  ensureDir(configPath);
  fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`, "utf8");
}

function copyPrompts(configPath, sourceDir) {
  const targetDir = path.join(path.dirname(path.resolve(configPath)), "prompts");
  fs.mkdirSync(targetDir, { recursive: true });
  const copied = [];

  for (const fileName of fs.readdirSync(sourceDir)) {
    if (!fileName.endsWith(".md")) continue;
    const sourcePath = path.join(sourceDir, fileName);
    const targetPath = path.join(targetDir, fileName);
    if (!fs.existsSync(targetPath)) {
      fs.copyFileSync(sourcePath, targetPath);
      copied.push(targetPath);
    }
  }

  return copied;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const config = readConfig(args.config);

  if (args.init && !fs.existsSync(args.config)) {
    writeConfig(args.config, config);
  }

  for (const assignment of args.set) {
    setDotted(config, assignment);
  }

  if (args.set.length) {
    writeConfig(args.config, config);
  }

  let copied = [];
  if (args.copyPrompts) {
    copied = copyPrompts(args.config, args.sourcePrompts);
    config.promptDir = path.join(path.dirname(path.resolve(args.config)), "prompts");
    writeConfig(args.config, config);
  }

  if (args.show || args.init || args.set.length || args.copyPrompts) {
    console.log(JSON.stringify({
      status: "ok",
      configPath: path.resolve(args.config),
      config,
      copiedPrompts: copied,
    }, null, 2));
  }
}

main();
