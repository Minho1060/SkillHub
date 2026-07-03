#!/usr/bin/env node
/*
 * Daily AI Radar - Report Consistency Guard
 *
 * Checks saved Markdown, slide JSON, and HTML deck before external delivery.
 */

const fs = require("fs");
const path = require("path");

const REQUIRED_SECTIONS = [
  "## Papers",
  "## Models",
  "## Tools & Repos",
  "## Builder Signals",
  "## Podcasts & Longform",
  "## Watchlist",
];

function usage() {
  console.error("Usage: node scripts/check-report-consistency.js <report.md> <deck.html> <slides.json>");
}

function readText(filePath) {
  const resolved = path.resolve(filePath);
  if (!fs.existsSync(resolved)) throw new Error(`file not found: ${resolved}`);
  return { resolved, text: fs.readFileSync(resolved, "utf8") };
}

function urls(text) {
  return new Set([...text.matchAll(/https?:\/\/[^\s)\]"'<>]+/g)].map((match) => match[0].replace(/[.,;:]+$/, "")));
}

function countMarkdownWatchlist(markdown) {
  const section = markdown.split(/^## Watchlist\s*$/m)[1] || "";
  return (section.match(/^-\s+/gm) || []).length;
}

function collectSlideUrls(spec) {
  const out = new Set();
  for (const slide of spec.slides || []) {
    for (const bullet of slide.bullets || slide.items || []) {
      const source = typeof bullet === "string" ? null : (bullet.source || bullet.url);
      if (source) out.add(source);
    }
  }
  for (const source of spec.sources || spec.links || []) {
    if (typeof source === "string") {
      if (/^https?:\/\//.test(source)) out.add(source);
    } else if (source.url || source.href) {
      out.add(source.url || source.href);
    }
  }
  return out;
}

function slideLanguageProblems(spec) {
  const problems = [];
  if (!spec.subtitle_zh || !spec.subtitle_en) problems.push("missing subtitle_zh/subtitle_en");
  (spec.slides || []).forEach((slide, index) => {
    if (!slide.title_zh || !slide.title_en) problems.push(`slide ${index + 1} missing title_zh/title_en`);
    for (const [bulletIndex, bullet] of (slide.bullets || slide.items || []).entries()) {
      if (typeof bullet === "string") {
        problems.push(`slide ${index + 1} bullet ${bulletIndex + 1} is string, expected zh/en object`);
      } else if (!bullet.zh || !bullet.en) {
        problems.push(`slide ${index + 1} bullet ${bulletIndex + 1} missing zh/en`);
      }
    }
  });
  return problems;
}

function main() {
  const [mdPath, htmlPath, jsonPath] = process.argv.slice(2);
  if (!mdPath || !htmlPath || !jsonPath) {
    usage();
    process.exit(2);
  }

  const md = readText(mdPath);
  const html = readText(htmlPath);
  const json = readText(jsonPath);
  const spec = JSON.parse(json.text);

  const markdownUrls = urls(md.text);
  const htmlUrls = urls(html.text);
  const slideUrls = collectSlideUrls(spec);
  const missingSections = REQUIRED_SECTIONS.filter((section) => !md.text.includes(section));
  const slideUrlsMissingFromMarkdown = [...slideUrls].filter((url) => !markdownUrls.has(url));
  const slideUrlsMissingFromHtml = [...slideUrls].filter((url) => !htmlUrls.has(url));
  const languageProblems = slideLanguageProblems(spec);
  const htmlSlideCount = (html.text.match(/class="slide/g) || []).length;
  const markdownWatchlistCount = countMarkdownWatchlist(md.text);
  const specWatchlistSlide = (spec.slides || []).find((slide) => /watchlist/i.test(`${slide.kicker || ""} ${slide.title_en || ""}`));
  const specWatchlistCount = specWatchlistSlide ? (specWatchlistSlide.bullets || specWatchlistSlide.items || []).length : null;
  const hasTitle = Boolean(spec.title && md.text.includes(spec.title));

  const failures = [];
  if (missingSections.length) failures.push({ check: "markdown-sections", missingSections });
  if (!hasTitle) failures.push({ check: "title-match", message: "slides title is missing from Markdown" });
  if (languageProblems.length) failures.push({ check: "bilingual-slides", languageProblems });
  if (slideUrlsMissingFromMarkdown.length) failures.push({ check: "slide-urls-in-markdown", missing: slideUrlsMissingFromMarkdown });
  if (slideUrlsMissingFromHtml.length) failures.push({ check: "slide-urls-in-html", missing: slideUrlsMissingFromHtml });
  if (htmlSlideCount < ((spec.slides || []).length + 1)) failures.push({ check: "html-slide-count", htmlSlideCount, specSlides: (spec.slides || []).length });
  if (specWatchlistCount != null && markdownWatchlistCount !== specWatchlistCount) failures.push({ check: "watchlist-count", markdownWatchlistCount, specWatchlistCount });

  const result = {
    status: failures.length ? "error" : "ok",
    files: { markdown: md.resolved, html: html.resolved, slidesJson: json.resolved },
    summary: { markdownUrls: markdownUrls.size, slideUrls: slideUrls.size, htmlUrls: htmlUrls.size, htmlSlideCount, markdownWatchlistCount, specWatchlistCount },
    failures,
  };

  console.log(JSON.stringify(result, null, 2));
  if (failures.length) process.exit(1);
}

try {
  main();
} catch (error) {
  console.error(JSON.stringify({ status: "error", message: error.message }, null, 2));
  process.exit(1);
}
