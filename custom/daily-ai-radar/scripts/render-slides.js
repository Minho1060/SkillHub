#!/usr/bin/env node
/*
 * Daily AI Radar - Render Bilingual HTML Slides
 *
 * Input: a structured JSON slide spec.
 * Output: a single self-contained HTML deck using the frontend-slides fixed stage.
 */

const fs = require("fs");
const path = require("path");

const THEMES = {
  signal: {
    name: "Signal",
    fontUrl: "https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,600;6..72,700&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap",
    css: `
      :root {
        --stage-bg: #07111f;
        --slide-bg: #07111f;
        --paper: #f4efe4;
        --ink: #f4efe4;
        --muted: rgba(244,239,228,0.68);
        --line: rgba(244,239,228,0.18);
        --accent: #d5b15f;
        --accent-2: #78a6a3;
        --card: rgba(244,239,228,0.08);
        --font-display: "Newsreader", serif;
        --font-body: "IBM Plex Sans", sans-serif;
      }`,
  },
  "cobalt-grid": {
    name: "Cobalt Grid",
    fontUrl: "https://fonts.googleapis.com/css2?family=Libre+Baskerville:wght@700&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap",
    css: `
      :root {
        --stage-bg: #f7f1e5;
        --slide-bg: #f7f1e5;
        --paper: #fffaf0;
        --ink: #17214f;
        --muted: rgba(23,33,79,0.68);
        --line: rgba(23,33,79,0.18);
        --accent: #174bff;
        --accent-2: #e24d2a;
        --card: rgba(23,75,255,0.07);
        --font-display: "Libre Baskerville", serif;
        --font-body: "IBM Plex Sans", sans-serif;
      }`,
  },
  monochrome: {
    name: "Monochrome",
    fontUrl: "https://fonts.googleapis.com/css2?family=Lora:wght@600;700&family=Jost:wght@400;500;600;700&display=swap",
    css: `
      :root {
        --stage-bg: #f8f4ea;
        --slide-bg: #f8f4ea;
        --paper: #fffdf7;
        --ink: #111111;
        --muted: rgba(17,17,17,0.62);
        --line: rgba(17,17,17,0.2);
        --accent: #111111;
        --accent-2: #666666;
        --card: rgba(17,17,17,0.055);
        --font-display: "Lora", serif;
        --font-body: "Jost", sans-serif;
      }`,
  },
  broadside: {
    name: "Broadside",
    fontUrl: "https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@600;700;900&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap",
    css: `
      :root {
        --stage-bg: #111111;
        --slide-bg: #111111;
        --paper: #f5ead8;
        --ink: #f5ead8;
        --muted: rgba(245,234,216,0.68);
        --line: rgba(245,234,216,0.18);
        --accent: #ff5a1f;
        --accent-2: #f5ead8;
        --card: rgba(245,234,216,0.075);
        --font-display: "Noto Serif SC", serif;
        --font-body: "IBM Plex Sans", sans-serif;
      }`,
  },
};

function usage() {
  console.log(`Usage: node render-slides.js <slides.json> <output.html> [--theme signal|cobalt-grid|monochrome|broadside]

The input JSON should contain:
{
  "title": "Daily AI Radar - 2026-07-02",
  "subtitle_zh": "...",
  "subtitle_en": "...",
  "meta": ["Window: ...", "Method: ..."],
  "slides": [
    {
      "kicker": "Executive Thesis",
      "title_zh": "...",
      "title_en": "...",
      "bullets": [{"zh": "...", "en": "...", "source": "https://..."}]
    }
  ],
  "sources": [{"label": "...", "url": "https://..."}]
}`);
}

function parseArgs(argv) {
  const positional = [];
  const args = { theme: "signal" };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      usage();
      process.exit(0);
    }
    if (arg === "--theme") {
      args.theme = argv[i + 1];
      i += 1;
      continue;
    }
    positional.push(arg);
  }
  args.input = positional[0];
  args.output = positional[1];
  return args;
}

function readAsset(...parts) {
  return fs.readFileSync(path.join(__dirname, "..", "assets", "slides", "frontend-slides", ...parts), "utf8");
}

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function safeUrl(value) {
  const text = String(value || "");
  if (!/^https?:\/\//i.test(text) && !/^file:\/\//i.test(text)) return "";
  return text.replace(/"/g, "%22");
}

function asArray(value) {
  if (Array.isArray(value)) return value;
  if (value == null || value === "") return [];
  return [value];
}

function renderBullet(item) {
  if (typeof item === "string") {
    return `<li><span class="zh">${escapeHtml(item)}</span></li>`;
  }
  const source = item.source || item.url;
  const link = source ? `<a href="${safeUrl(source)}">source</a>` : "";
  return `<li>
    <span class="zh">${escapeHtml(item.zh || item.text || item.title || "")}</span>
    ${item.en ? `<span class="en">${escapeHtml(item.en)}</span>` : ""}
    ${link}
  </li>`;
}

function renderSlide(slide, index) {
  const bullets = asArray(slide.bullets || slide.items).map(renderBullet).join("\n");
  const label = slide.kicker || slide.title_en || slide.title_zh || `Slide ${index + 1}`;
  const layoutClass = slide.layout ? ` layout-${escapeHtml(slide.layout)}` : "";
  return `<section class="slide${layoutClass}" data-label="${escapeHtml(label)}">
    <div class="slide-frame">
      <header class="slide-header">
        <p class="kicker">${escapeHtml(slide.kicker || `Signal ${String(index + 1).padStart(2, "0")}`)}</p>
        <p class="folio">${String(index + 1).padStart(2, "0")}</p>
      </header>
      <div class="slide-body">
        <h2>${escapeHtml(slide.title_zh || slide.title || "")}</h2>
        ${slide.title_en ? `<p class="title-en">${escapeHtml(slide.title_en)}</p>` : ""}
        ${slide.summary_zh || slide.summary_en ? `<div class="summary-block">
          ${slide.summary_zh ? `<p class="zh">${escapeHtml(slide.summary_zh)}</p>` : ""}
          ${slide.summary_en ? `<p class="en">${escapeHtml(slide.summary_en)}</p>` : ""}
        </div>` : ""}
        ${bullets ? `<ul class="bullet-grid">${bullets}</ul>` : ""}
      </div>
    </div>
  </section>`;
}

function renderSources(sources, slideNumber) {
  const rows = asArray(sources).map((source) => {
    if (typeof source === "string") {
      return `<li><span>${escapeHtml(source)}</span></li>`;
    }
    const url = safeUrl(source.url || source.href);
    const label = escapeHtml(source.label || source.title || source.url || "");
    return `<li><span>${label}</span>${url ? `<a href="${url}">${escapeHtml(url)}</a>` : ""}</li>`;
  }).join("\n");
  return `<section class="slide sources-slide" data-label="Sources">
    <div class="slide-frame">
      <header class="slide-header">
        <p class="kicker">Sources / Watchlist</p>
        <p class="folio">${String(slideNumber).padStart(2, "0")}</p>
      </header>
      <div class="slide-body">
        <h2>来源与继续观察</h2>
        <p class="title-en">Sources and next checks</p>
        <ul class="source-list">${rows || "<li><span>No sources provided.</span></li>"}</ul>
      </div>
    </div>
  </section>`;
}

function renderHtml(spec, theme) {
  const viewportCss = readAsset("viewport-base.css");
  const deckStageJs = readAsset("deck-stage.js");
  const title = spec.title || "Daily AI Radar";
  const meta = asArray(spec.meta).map((item) => `<span>${escapeHtml(item)}</span>`).join("");
  const slides = asArray(spec.slides);
  const titleSlide = `<section class="slide title-slide" data-label="Title">
    <div class="slide-frame">
      <header class="slide-header">
        <p class="kicker">Daily AI Radar</p>
        <p class="folio">01</p>
      </header>
      <div class="title-lockup">
        <h1>${escapeHtml(title)}</h1>
        ${spec.subtitle_zh ? `<p class="subtitle-zh">${escapeHtml(spec.subtitle_zh)}</p>` : ""}
        ${spec.subtitle_en ? `<p class="subtitle-en">${escapeHtml(spec.subtitle_en)}</p>` : ""}
        ${meta ? `<div class="meta-row">${meta}</div>` : ""}
      </div>
    </div>
  </section>`;
  const bodySlides = slides.map((slide, index) => renderSlide(slide, index + 1)).join("\n");
  const sourcesSlide = renderSources(spec.sources || spec.links, slides.length + 2);

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="${theme.fontUrl}">
  <style>
${theme.css}
${viewportCss}
    * { box-sizing: border-box; }
    body { color: var(--ink); font-family: var(--font-body); }
    deck-stage { background: var(--stage-bg); }
    .slide[data-deck-active] {
      visibility: visible;
      opacity: 1;
      pointer-events: auto;
      z-index: 1;
    }
    .slide {
      color: var(--ink);
      background:
        linear-gradient(90deg, var(--line) 1px, transparent 1px),
        linear-gradient(180deg, var(--line) 1px, transparent 1px),
        radial-gradient(circle at 84% 12%, color-mix(in srgb, var(--accent) 24%, transparent), transparent 26%),
        var(--slide-bg);
      background-size: 96px 96px, 96px 96px, auto, auto;
    }
    .slide-frame {
      position: absolute;
      inset: 72px;
      border: 1px solid var(--line);
      padding: 54px;
      display: grid;
      grid-template-rows: auto 1fr;
      background: linear-gradient(135deg, var(--card), transparent 52%);
    }
    .slide-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      color: var(--muted);
      font-size: 24px;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }
    .folio { color: var(--accent); font-weight: 700; }
    .title-lockup { align-self: end; max-width: 1460px; }
    h1, h2 {
      margin: 0;
      font-family: var(--font-display);
      font-weight: 700;
      line-height: 0.96;
      letter-spacing: 0;
    }
    h1 { font-size: 116px; max-width: 1500px; }
    h2 { font-size: 76px; max-width: 1380px; }
    .subtitle-zh, .summary-block .zh {
      margin: 34px 0 0;
      font-size: 35px;
      line-height: 1.35;
      max-width: 1280px;
    }
    .subtitle-en, .title-en, .summary-block .en {
      margin: 16px 0 0;
      color: var(--muted);
      font-size: 25px;
      line-height: 1.35;
      max-width: 1220px;
    }
    .meta-row {
      margin-top: 42px;
      display: flex;
      flex-wrap: wrap;
      gap: 14px;
    }
    .meta-row span {
      border: 1px solid var(--line);
      color: var(--muted);
      padding: 12px 18px;
      font-size: 20px;
    }
    .slide-body {
      align-self: center;
      display: grid;
      gap: 30px;
    }
    .bullet-grid {
      list-style: none;
      margin: 16px 0 0;
      padding: 0;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 22px;
    }
    .bullet-grid li {
      min-height: 146px;
      border: 1px solid var(--line);
      background: var(--card);
      padding: 24px 28px;
      display: grid;
      align-content: start;
      gap: 10px;
    }
    .bullet-grid .zh {
      font-size: 27px;
      line-height: 1.32;
      font-weight: 600;
    }
    .bullet-grid .en {
      color: var(--muted);
      font-size: 19px;
      line-height: 1.35;
    }
    a {
      color: var(--accent);
      font-size: 17px;
      text-decoration: none;
      overflow-wrap: anywhere;
    }
    .source-list {
      columns: 2;
      column-gap: 48px;
      margin: 22px 0 0;
      padding: 0;
      list-style: none;
    }
    .source-list li {
      break-inside: avoid;
      margin: 0 0 18px;
      display: grid;
      gap: 6px;
      font-size: 22px;
      line-height: 1.25;
    }
    .source-list a { font-size: 16px; color: var(--muted); }
    @media (prefers-reduced-motion: no-preference) {
      .slide[data-deck-active] .slide-frame {
        animation: liftIn 420ms ease-out both;
      }
      @keyframes liftIn {
        from { opacity: 0; transform: translateY(18px); }
        to { opacity: 1; transform: translateY(0); }
      }
    }
  </style>
</head>
<body>
  <deck-stage width="1920" height="1080">
${titleSlide}
${bodySlides}
${sourcesSlide}
  </deck-stage>
  <script>
${deckStageJs}
  </script>
</body>
</html>`;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.input || !args.output) {
    usage();
    process.exit(1);
  }
  const theme = THEMES[args.theme];
  if (!theme) {
    console.error(`Unknown theme: ${args.theme}`);
    process.exit(1);
  }
  const spec = JSON.parse(fs.readFileSync(path.resolve(args.input), "utf8"));
  const html = renderHtml(spec, theme);
  const output = path.resolve(args.output);
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, html, "utf8");
  console.log(JSON.stringify({ status: "ok", output, theme: theme.name }, null, 2));
}

main();
