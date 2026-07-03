# Delivery 与导出

此文件只在保存、发送、Telegram/email、PDF 或配置 delivery 时读取。

## Delivery 前置条件

先生成并保存完整 artifacts，再发送。默认 delivery bundle 包含：

- Markdown 文本报告：`daily-ai-radar-YYYY-MM-DD.md` 或用户指定路径。
- 双语 HTML slides：`daily-ai-radar-YYYY-MM-DD.html` 或用户指定路径。
- 如果用户要求 PDF，再包含 PDF。

发送前必须运行：

```bash
node scripts/check-artifact-encoding.js <report.md> <deck.html> [slides.json]
node scripts/check-report-consistency.js <report.md> <deck.html> <slides.json>
```

任一脚本失败就停止，不要发送半成品。

## Telegram

使用：

```bash
node scripts/deliver.js --channel telegram --file <report.md> --attach <deck.html>
```

规则：

- 正文必须来自 `--file`，不要用 `--message` 传长报告。
- 默认使用 Telegram HTML parse mode；不要依赖 legacy Markdown。
- 不要静默 fallback 成纯文本；Telegram API 失败要报错。
- attachments 使用 `sendDocument`。
- credentials 来自环境变量或用户 config：`TELEGRAM_BOT_TOKEN`、`TELEGRAM_CHAT_ID`。

## Email

使用：

```bash
node scripts/deliver.js --channel email --file <report.md> --attach <deck.html>
```

需要 `RESEND_API_KEY`，recipient/from 可来自 config 或环境变量。

## File/stdout

```bash
node scripts/deliver.js --channel stdout --file <report.md> --attach <deck.html>
node scripts/deliver.js --channel file --file <report.md> --out <saved.md>
```

## PDF

HTML deck 存在后运行：

```bash
node scripts/export-slides-pdf.js <deck.html> [output.pdf]
```

如果 Playwright 缺失，报告脚本输出的 setup guidance；不要自动安装。

## 配置位置

- Windows：`%USERPROFILE%\.daily-ai-radar\config.json`
- macOS/Linux：`~/.daily-ai-radar/config.json`
- 可用 `--config <path>` 或 `DAILY_AI_RADAR_CONFIG` 覆盖。

不要把 secrets 写入 skill folder 或生成报告。
