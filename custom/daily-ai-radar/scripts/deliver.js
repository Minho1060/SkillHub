#!/usr/bin/env node
/*
 * Daily AI Radar - Delivery Script
 * Sends or saves an already-generated report. External delivery happens only
 * when the caller selects telegram or email explicitly.
 */

const fs = require("fs/promises");
const fsSync = require("fs");
const path = require("path");
const os = require("os");

function parseArgs(argv) {
  const args = {
    channel: null,
    file: null,
    message: null,
    out: null,
    config: process.env.DAILY_AI_RADAR_CONFIG || path.join(os.homedir(), ".daily-ai-radar", "config.json"),
    dryRun: false,
    subject: null,
    attach: [],
    link: [],
    telegramFormat: "html",
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--channel" || arg === "--method") args.channel = argv[++i];
    else if (arg === "--file") args.file = argv[++i];
    else if (arg === "--message") args.message = argv[++i];
    else if (arg === "--out") args.out = argv[++i];
    else if (arg === "--config") args.config = argv[++i];
    else if (arg === "--subject") args.subject = argv[++i];
    else if (arg === "--attach") args.attach.push(argv[++i]);
    else if (arg === "--link") args.link.push(argv[++i]);
    else if (arg === "--telegram-format") args.telegramFormat = argv[++i];
    else if (arg === "--dry-run") args.dryRun = true;
    else if (arg === "--help" || arg === "-h") {
      console.log(`Usage: node deliver.js [options]

Options:
  --channel stdout|file|telegram|email  Delivery channel.
  --file PATH                           Read report text from a file.
  --message TEXT                        Use direct message text.
  --out PATH                            Output path for file channel.
  --config PATH                         Config JSON path.
  --subject TEXT                        Email subject override.
  --attach PATH                         Attach a file, repeatable.
  --link URL_OR_PATH                    Append a link/path to the message, repeatable.
  --telegram-format html|plain|markdown Format used for Telegram text. Default: html.
  --dry-run                             Validate config without sending.`);
      process.exit(0);
    }
  }

  return args;
}

function parseEnvFile(text) {
  const values = {};
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const match = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    values[match[1]] = value;
  }
  return values;
}

async function readConfig(configPath) {
  const config = {};
  if (configPath && fsSync.existsSync(configPath)) {
    Object.assign(config, JSON.parse(await fs.readFile(configPath, "utf8")));
  }

  const envPath = path.join(path.dirname(configPath || path.join(os.homedir(), ".daily-ai-radar", "config.json")), ".env");
  const fileEnv = fsSync.existsSync(envPath) ? parseEnvFile(await fs.readFile(envPath, "utf8")) : {};
  return { config, env: { ...fileEnv, ...process.env } };
}

async function readInput(args) {
  if (args.message) return args.message;
  if (args.file) return fs.readFile(args.file, "utf8");

  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks).toString("utf8");
}

function appendLinks(text, links) {
  if (!links.length) return text;
  const section = ["", "Related artifacts:"]
    .concat(links.map((link) => `- ${link}`))
    .join("\n");
  return `${text.trimEnd()}\n${section}\n`;
}

function chunkText(text, limit) {
  const chunks = [];
  let remaining = text;
  while (remaining.length > 0) {
    if (remaining.length <= limit) {
      chunks.push(remaining);
      break;
    }
    let splitAt = remaining.lastIndexOf("\n", limit);
    if (splitAt < Math.floor(limit * 0.5)) splitAt = limit;
    chunks.push(remaining.slice(0, splitAt));
    remaining = remaining.slice(splitAt).replace(/^\n+/, "");
  }
  return chunks;
}

function escapeTelegramHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function renderInlineTelegramHtml(value) {
  const escaped = escapeTelegramHtml(value);
  return escaped.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
}

function markdownToTelegramHtml(markdown) {
  return markdown.split(/\r?\n/).map((line) => {
    if (/^#{1,6}\s+/.test(line)) {
      return `<b>${renderInlineTelegramHtml(line.replace(/^#{1,6}\s+/, ""))}</b>`;
    }
    if (/^-\s+/.test(line)) {
      return `- ${renderInlineTelegramHtml(line.replace(/^-\s+/, ""))}`;
    }
    return renderInlineTelegramHtml(line);
  }).join("\n");
}

function telegramPayloadForChunk(chunk, format) {
  if (format === "plain") return { text: chunk };
  if (format === "markdown") return { text: chunk, parse_mode: "Markdown" };
  if (format === "html") return { text: markdownToTelegramHtml(chunk), parse_mode: "HTML" };
  throw new Error(`Unsupported --telegram-format: ${format}`);
}

async function sendTelegram(text, token, chatId, dryRun, format = "html") {
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is required for telegram delivery");
  if (!chatId) throw new Error("Telegram chat ID is required in config delivery.telegram.chatId or TELEGRAM_CHAT_ID");
  if (dryRun) return { status: "dry-run", method: "telegram", chatId, format };

  const chunks = chunkText(text, format === "html" ? 3200 : 4000);
  for (const chunk of chunks) {
    const payload = telegramPayloadForChunk(chunk, format);
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        ...payload,
        disable_web_page_preview: true,
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(`Telegram API error: ${body.description || `HTTP ${res.status}`}`);
    }
  }

  return { status: "ok", method: "telegram", chunks: chunks.length, format };
}

async function sendTelegramDocument(filePath, token, chatId, dryRun) {
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is required for telegram delivery");
  if (!chatId) throw new Error("Telegram chat ID is required in config delivery.telegram.chatId or TELEGRAM_CHAT_ID");
  const resolved = path.resolve(filePath);
  if (!fsSync.existsSync(resolved)) throw new Error(`Attachment not found: ${resolved}`);
  if (dryRun) return { status: "dry-run", method: "telegram-document", path: resolved };

  const form = new FormData();
  form.append("chat_id", chatId);
  form.append("document", new Blob([await fs.readFile(resolved)]), path.basename(resolved));

  const res = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(`Telegram document API error: ${body.description || `HTTP ${res.status}`}`);
  }

  return { status: "ok", method: "telegram-document", path: resolved };
}

async function buildEmailAttachments(paths) {
  const attachments = [];
  for (const filePath of paths) {
    const resolved = path.resolve(filePath);
    if (!fsSync.existsSync(resolved)) throw new Error(`Attachment not found: ${resolved}`);
    attachments.push({
      filename: path.basename(resolved),
      content: (await fs.readFile(resolved)).toString("base64"),
    });
  }
  return attachments;
}

async function sendEmail(text, apiKey, to, from, subject, attachments, dryRun) {
  if (!apiKey) throw new Error("RESEND_API_KEY is required for email delivery");
  if (!to) throw new Error("Email recipient is required in config delivery.email.to or RESEND_TO_EMAIL");
  if (!from) throw new Error("Email sender is required in config delivery.email.from or RESEND_FROM_EMAIL");
  if (dryRun) return { status: "dry-run", method: "email", to, from, subject, attachments: attachments.map((item) => item.filename) };

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      text,
      attachments,
    }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(`Resend API error: ${body.message || `HTTP ${res.status}`}`);
  }

  return { status: "ok", method: "email", to };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const { config, env } = await readConfig(args.config);
  const delivery = config.delivery || {};
  const channel = args.channel || delivery.method || "stdout";
  const text = appendLinks(await readInput(args), args.link);

  if (!text.trim()) {
    console.log(JSON.stringify({ status: "skipped", reason: "Empty report text" }, null, 2));
    return;
  }

  if (channel === "stdout") {
    process.stdout.write(text.endsWith("\n") ? text : `${text}\n`);
    for (const filePath of args.attach) {
      process.stdout.write(`Attachment: ${path.resolve(filePath)}\n`);
    }
    return;
  }

  if (channel === "file") {
    const outputPath = args.out || delivery.outputPath;
    if (!outputPath) throw new Error("--out or delivery.outputPath is required for file delivery");
    await fs.mkdir(path.dirname(path.resolve(outputPath)), { recursive: true });
    await fs.writeFile(outputPath, text, "utf8");
    console.log(JSON.stringify({
      status: "ok",
      method: "file",
      path: path.resolve(outputPath),
      attachments: args.attach.map((filePath) => path.resolve(filePath)),
    }, null, 2));
    return;
  }

  if (channel === "telegram") {
    const token = env.TELEGRAM_BOT_TOKEN;
    const chatId = delivery.telegram?.chatId || delivery.chatId || env.TELEGRAM_CHAT_ID;
    const result = await sendTelegram(
      text,
      token,
      chatId,
      args.dryRun,
      args.telegramFormat,
    );
    const attachments = [];
    for (const filePath of args.attach) {
      attachments.push(await sendTelegramDocument(filePath, token, chatId, args.dryRun));
    }
    console.log(JSON.stringify({ ...result, attachments }, null, 2));
    return;
  }

  if (channel === "email") {
    const subject = args.subject || delivery.email?.subject || `Daily AI Radar - ${new Date().toISOString().slice(0, 10)}`;
    const attachments = await buildEmailAttachments(args.attach);
    const result = await sendEmail(
      text,
      env.RESEND_API_KEY,
      delivery.email?.to || env.RESEND_TO_EMAIL,
      delivery.email?.from || env.RESEND_FROM_EMAIL,
      subject,
      attachments,
      args.dryRun,
    );
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  throw new Error(`Unsupported delivery channel: ${channel}`);
}

main().catch((error) => {
  console.error(JSON.stringify({ status: "error", message: error.message }, null, 2));
  process.exit(1);
});
