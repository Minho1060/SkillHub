#!/usr/bin/env node
/*
 * Daily AI Radar - Prepare Builder Feed
 * Fetches structured builder, podcast, and blog feeds, then prints one JSON
 * payload for the agent to summarize. It does not write files or mutate state.
 */

const fs = require("fs");
const path = require("path");
const os = require("os");

const DEFAULT_FEEDS = {
  x: process.env.DAILY_AI_RADAR_FEED_X || null,
  podcasts: process.env.DAILY_AI_RADAR_FEED_PODCASTS || null,
  blogs: process.env.DAILY_AI_RADAR_FEED_BLOGS || null,
};



function skillRoot() {
  return path.resolve(__dirname, "..");
}

const DEFAULT_SOURCE_CONFIG = path.join(skillRoot(), "config", "default-builder-sources.json");

const PROMPT_FILES = {
  digest_intro: "digest-intro.md",
  summarize_tweets: "summarize-tweets.md",
  summarize_podcast: "summarize-podcast.md",
  summarize_blogs: "summarize-blogs.md",
  translate: "translate.md",
  slides_briefing: "slides-briefing.md",
};

function parseArgs(argv) {
  const args = {
    since: null,
    days: null,
    config: process.env.DAILY_AI_RADAR_CONFIG || path.join(os.homedir(), ".daily-ai-radar", "config.json"),
    sourceConfig: process.env.DAILY_AI_RADAR_SOURCE_CONFIG || DEFAULT_SOURCE_CONFIG,
    feeds: { ...DEFAULT_FEEDS },
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--since") args.since = argv[++i];
    else if (arg === "--days") args.days = Number(argv[++i]);
    else if (arg === "--config") args.config = argv[++i];
    else if (arg === "--source-config") args.sourceConfig = argv[++i];
    else if (arg === "--feed-x") args.feeds.x = argv[++i];
    else if (arg === "--feed-podcasts") args.feeds.podcasts = argv[++i];
    else if (arg === "--feed-blogs") args.feeds.blogs = argv[++i];
    else if (arg === "--help" || arg === "-h") {
      console.log(`Usage: node prepare-builder-feed.js [options]

Options:
  --since YYYY-MM-DD         Keep items on or after this date when dates exist.
  --days N                  Keep items from the last N days when dates exist.
  --config PATH             Optional config JSON path.
  --source-config PATH      Source-list config JSON path.
  --feed-x URL              Override builder/X feed URL.
  --feed-podcasts URL       Override podcast feed URL.
  --feed-blogs URL          Override blog feed URL.`);
      process.exit(0);
    }
  }

  if (!args.since && Number.isFinite(args.days) && args.days > 0) {
    const since = new Date(Date.now() - args.days * 24 * 60 * 60 * 1000);
    args.since = since.toISOString().slice(0, 10);
  }

  return args;
}

function readConfig(configPath) {
  if (!configPath || !fs.existsSync(configPath)) return {};
  try {
    return JSON.parse(fs.readFileSync(configPath, "utf8"));
  } catch (error) {
    return { __error: `Could not read config: ${error.message}` };
  }
}



function readPromptFile(fileName, userPromptDir, errors) {
  const userPath = userPromptDir ? path.join(userPromptDir, fileName) : null;
  if (userPath && fs.existsSync(userPath)) {
    return fs.readFileSync(userPath, "utf8");
  }

  const defaultPath = path.join(skillRoot(), "prompts", fileName);
  if (fs.existsSync(defaultPath)) {
    return fs.readFileSync(defaultPath, "utf8");
  }

  errors.push(`Could not load prompt: ${fileName}`);
  return "";
}

function readPrompts(config, configPath, errors) {
  const userPromptDir = config.promptDir
    || process.env.DAILY_AI_RADAR_PROMPTS
    || path.join(path.dirname(configPath || path.join(os.homedir(), ".daily-ai-radar", "config.json")), "prompts");

  return Object.fromEntries(
    Object.entries(PROMPT_FILES).map(([key, fileName]) => [key, readPromptFile(fileName, userPromptDir, errors)]),
  );
}

async function fetchJson(url, label) {
  if (!url) throw new Error(`${label} feed URL is not configured`);
  const res = await fetch(url, { headers: { "User-Agent": "daily-ai-radar/1.0" } });
  if (!res.ok) throw new Error(`${label} returned HTTP ${res.status}`);
  return res.json();
}

function compactObject(object) {
  return Object.fromEntries(Object.entries(object || {}).filter(([, value]) => value));
}

function summarizeSourceConfig(sourceConfig, sourceConfigPath) {
  return {
    path: sourceConfigPath || null,
    feedUrls: compactObject(sourceConfig.feedUrls || {}),
    counts: {
      xAccounts: Array.isArray(sourceConfig.x_accounts) ? sourceConfig.x_accounts.length : 0,
      podcasts: Array.isArray(sourceConfig.podcasts) ? sourceConfig.podcasts.length : 0,
      blogs: Array.isArray(sourceConfig.blogs) ? sourceConfig.blogs.length : 0,
    },
    xAccounts: Array.isArray(sourceConfig.x_accounts) ? sourceConfig.x_accounts : [],
    podcasts: Array.isArray(sourceConfig.podcasts) ? sourceConfig.podcasts : [],
    blogs: Array.isArray(sourceConfig.blogs) ? sourceConfig.blogs : [],
  };
}

function itemDate(item) {
  const value = item?.date || item?.publishedAt || item?.published_at || item?.timestamp || item?.createdAt || item?.created_at;
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function keepSince(item, sinceDate) {
  if (!sinceDate) return true;
  const date = itemDate(item);
  if (!date) return true;
  return date >= sinceDate;
}

function filterFeed(feed, sinceDate) {
  const x = (feed.x?.x || []).map((builder) => {
    const tweets = Array.isArray(builder.tweets) ? builder.tweets.filter((tweet) => keepSince(tweet, sinceDate)) : [];
    return { ...builder, tweets };
  }).filter((builder) => builder.tweets.length > 0 || !sinceDate);

  const podcasts = (feed.podcasts?.podcasts || []).filter((episode) => keepSince(episode, sinceDate));
  const blogs = (feed.blogs?.blogs || []).filter((post) => keepSince(post, sinceDate));

  return { x, podcasts, blogs };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const sourceConfig = readConfig(args.sourceConfig);
  const config = readConfig(args.config);
  const errors = [];

  if (sourceConfig.__error) errors.push(`Could not read source config: ${sourceConfig.__error}`);
  if (config.__error) errors.push(config.__error);
  const feedUrls = {
    ...(sourceConfig.feedUrls || {}),
    ...(config.feedUrls || {}),
    ...compactObject(args.feeds),
  };

  const results = await Promise.allSettled([
    fetchJson(feedUrls.x, "x feed"),
    fetchJson(feedUrls.podcasts, "podcast feed"),
    fetchJson(feedUrls.blogs, "blog feed"),
  ]);

  const feed = {};
  ["x", "podcasts", "blogs"].forEach((key, index) => {
    if (results[index].status === "fulfilled") {
      feed[key] = results[index].value;
      if (Array.isArray(feed[key]?.errors)) {
        errors.push(...feed[key].errors.map((error) => `${key} feed problem: ${error}`));
      }
    } else {
      errors.push(results[index].reason.message);
      feed[key] = {};
    }
  });

  const sinceDate = args.since ? new Date(`${args.since}T00:00:00Z`) : null;
  const filtered = filterFeed(feed, sinceDate && !Number.isNaN(sinceDate.getTime()) ? sinceDate : null);

  const output = {
    status: errors.length ? "partial" : "ok",
    generatedAt: new Date().toISOString(),
    source: "daily-ai-radar/scripts/prepare-builder-feed.js",
    mode: "feed-first",
    window: {
      since: args.since || null,
    },
    feedUrls,
    sourceConfig: summarizeSourceConfig(sourceConfig, args.sourceConfig),
    config: {
      language: config.language || "zh-CN",
      frequency: config.frequency || "daily",
      timezone: config.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || null,
      deliveryTime: config.deliveryTime || null,
      weeklyDay: config.weeklyDay || null,
      summary: config.summary || { length: "standard", tone: "sharp", focus: "builder-relevance" },
      delivery: config.delivery || { method: "none" },
    },
    prompts: readPrompts(config, args.config, errors),
    x: filtered.x,
    podcasts: filtered.podcasts,
    blogs: filtered.blogs,
    stats: {
      xBuilders: filtered.x.length,
      totalTweets: filtered.x.reduce((sum, builder) => sum + (builder.tweets?.length || 0), 0),
      podcastEpisodes: filtered.podcasts.length,
      blogPosts: filtered.blogs.length,
      feedGeneratedAt: feed.x?.generatedAt || feed.podcasts?.generatedAt || feed.blogs?.generatedAt || null,
    },
    errors: errors.length ? errors : undefined,
  };

  console.log(JSON.stringify(output, null, 2));
}

main().catch((error) => {
  console.error(JSON.stringify({ status: "error", message: error.message }, null, 2));
  process.exit(1);
});


