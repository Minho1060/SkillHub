#!/usr/bin/env node
/*
 * Daily AI Radar - Export HTML Slides To PDF
 *
 * Cross-platform Node adaptation of the frontend-slides export-pdf pattern.
 * It supports both traditional `.slide` decks and frontend-slides `<deck-stage>`.
 * The script never installs dependencies automatically.
 */

const fs = require("fs");
const path = require("path");
const http = require("http");

function parseArgs(argv) {
  const args = { input: null, output: null, width: 1920, height: 1080 };
  const positional = [];

  for (const arg of argv) {
    if (arg === "--compact") {
      args.width = 1280;
      args.height = 720;
    } else if (arg === "--help" || arg === "-h") {
      console.log(`Usage: node export-slides-pdf.js <input.html> [output.pdf] [--compact]

Exports an HTML deck to PDF using Playwright.
Supports .slide decks and frontend-slides <deck-stage> decks.
The script does not install dependencies automatically.`);
      process.exit(0);
    } else {
      positional.push(arg);
    }
  }

  args.input = positional[0];
  args.output = positional[1];
  return args;
}

function requirePlaywright() {
  try {
    return require("playwright");
  } catch {
    console.error(JSON.stringify({
      status: "error",
      message: "Playwright is required to export slides to PDF.",
      setup: "Install only after user approval: npm install -D playwright && npx playwright install chromium",
    }, null, 2));
    process.exit(1);
  }
}

function contentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".ttf": "font/ttf",
  }[ext] || "application/octet-stream";
}

function startServer(rootDir, htmlName) {
  const root = path.resolve(rootDir);
  const server = http.createServer((req, res) => {
    const rawUrl = decodeURIComponent(req.url.split("?")[0]);
    const requested = rawUrl === "/" ? htmlName : rawUrl.replace(/^\/+/, "");
    const filePath = path.resolve(root, requested);

    if (!filePath.startsWith(root)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }

    fs.readFile(filePath, (error, content) => {
      if (error) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      res.writeHead(200, { "Content-Type": contentType(filePath) });
      res.end(content);
    });
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

async function countSlides(page) {
  return page.evaluate(() => {
    const deckStage = document.querySelector("deck-stage");
    if (deckStage && Number.isFinite(deckStage.length) && deckStage.length > 0) {
      return deckStage.length;
    }
    const slides = document.querySelectorAll(".slide");
    if (slides.length) return slides.length;
    if (deckStage) {
      return Array.from(deckStage.children).filter((el) => {
        return !["SCRIPT", "STYLE", "TEMPLATE"].includes(el.tagName);
      }).length;
    }
    return 0;
  });
}

async function showSlide(page, index) {
  await page.evaluate((target) => {
    const deckStage = document.querySelector("deck-stage");
    if (deckStage && typeof deckStage.goTo === "function") {
      deckStage.goTo(target);
      return;
    }

    if (window.presentation) {
      if (typeof window.presentation.goToSlide === "function") {
        window.presentation.goToSlide(target);
        return;
      }
      if (typeof window.presentation.goTo === "function") {
        window.presentation.goTo(target);
        return;
      }
    }

    const slides = Array.from(document.querySelectorAll(".slide"));
    slides.forEach((slide, idx) => {
      const active = idx === target;
      slide.classList.toggle("active", active);
      slide.classList.toggle("visible", active);
      slide.toggleAttribute("data-deck-active", active);
      slide.style.display = active ? "" : "none";
      slide.style.opacity = active ? "1" : "0";
      slide.style.visibility = active ? "visible" : "hidden";
      slide.style.pointerEvents = active ? "auto" : "none";
      slide.style.transform = "none";
    });
  }, index);

  await page.waitForTimeout(250);
  await page.evaluate((target) => {
    const slides = Array.from(document.querySelectorAll(".slide"));
    const current = slides[target] || document.querySelector("[data-deck-active]");
    if (!current) return;
    current.querySelectorAll(".reveal, .reveal-scale, .reveal-left, .reveal-blur").forEach((el) => {
      el.style.opacity = "1";
      el.style.transform = "none";
      el.style.visibility = "visible";
      el.style.filter = "none";
    });
  }, index);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.input) {
    console.error("Usage: node export-slides-pdf.js <input.html> [output.pdf] [--compact]");
    process.exit(1);
  }

  const input = path.resolve(args.input);
  if (!fs.existsSync(input)) throw new Error(`Input HTML not found: ${input}`);
  const output = path.resolve(args.output || input.replace(/\.html?$/i, ".pdf"));
  fs.mkdirSync(path.dirname(output), { recursive: true });

  const { chromium } = requirePlaywright();
  const { server, port } = await startServer(path.dirname(input), path.basename(input));
  const browser = await chromium.launch();

  try {
    const page = await browser.newPage({
      viewport: { width: args.width, height: args.height },
      deviceScaleFactor: 1,
    });
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts?.ready);
    await page.waitForTimeout(700);

    const slideCount = await countSlides(page);
    if (!slideCount) {
      throw new Error("No slides found. Use .slide elements or direct children inside <deck-stage>.");
    }

    const images = [];
    for (let index = 0; index < slideCount; index += 1) {
      await showSlide(page, index);
      const buffer = await page.screenshot({ fullPage: false, type: "png" });
      images.push(buffer.toString("base64"));
      console.log(`Captured slide ${index + 1}/${slideCount}`);
    }

    const pdfPage = await browser.newPage({ viewport: { width: args.width, height: args.height } });
    const pages = images
      .map((src) => `<section><img src="data:image/png;base64,${src}" /></section>`)
      .join("\n");
    await pdfPage.setContent(`<!doctype html><html><head><style>
      @page { size: ${args.width}px ${args.height}px; margin: 0; }
      html, body { margin: 0; padding: 0; background: #fff; }
      section { width: ${args.width}px; height: ${args.height}px; page-break-after: always; overflow: hidden; }
      section:last-child { page-break-after: auto; }
      img { width: 100%; height: 100%; display: block; object-fit: contain; }
    </style></head><body>${pages}</body></html>`, { waitUntil: "load" });
    await pdfPage.pdf({
      path: output,
      width: `${args.width}px`,
      height: `${args.height}px`,
      printBackground: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });

    console.log(JSON.stringify({ status: "ok", slides: slideCount, output }, null, 2));
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((error) => {
  console.error(JSON.stringify({ status: "error", message: error.message }, null, 2));
  process.exit(1);
});
