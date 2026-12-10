---
name: daily-ai-radar
description: Daily AI research and builder-signal workflow. Use when the agent needs to produce, configure, export, validate, or deliver a current Daily AI Radar report with papers, models, technical reports, arXiv/OpenReview/Hugging Face/GitHub/lab sources, builder X/Twitter signals, blogs, podcasts, Markdown, bilingual HTML slides, PDF, Telegram, or email. Current reports must use live web search and/or current structured feeds with primary-source links.
---

# Daily AI Radar

你要按这份操作手册生成一份当前、可溯源、面向 builder 的中文 AI 情报简报。你要按步骤收集信息、构建同一个内容模型，然后生成 Markdown 和双语 HTML slides。

## Step 1: 确定运行上下文

1. 确定报告日期、时区、日期窗口、受众、输出路径和 delivery channel。
2. 如果用户已给出这些值，直接使用；不要在 unattended run 中追问。
3. 当前报告的数据来源：结构化 feed 提供 builder/blog/podcast 素材，paper 和当前 release 用 live web search 补齐。
4. 需要来源规则时，读取 `references/sources.md`。

## Step 2: 加载结构化 feed

1. 运行 `node scripts/prepare-builder-feed.js [--since YYYY-MM-DD]`。
2. 把脚本输出 JSON 作为 builder/blog/podcast/config/prompts 的运行时 payload。
3. 如果脚本返回 `partial`，仍可使用成功加载的部分，但要在报告 Method 或最终回复里说明缺失来源。
4. 不要把 `x_accounts` handle 当作 tweet 内容；只有 feed、primary URL、API 或 live-search 证据能支持具体 claim。

## Step 3: 搜索 papers 和当前 primary sources

1. 用 live web search 查找日期窗口内的 papers、models、technical reports、repos、model cards、benchmarks、lab posts 和 release notes。
2. 优先读取 primary sources：arXiv、OpenReview、lab pages、GitHub、Hugging Face、official docs、model cards、paper PDFs。
3. secondary sources 只能用于发现线索；报告 item 的 source link 必须指向 primary 或 source-adjacent evidence。
4. Paper item 至少读到 problem、method、evidence/result、artifact/license/limit 中足够判断的一组信息。

## Step 4: 构建 canonical content model

先构建一个内部内容模型，再从它生成所有 artifact。模型至少包含：

- `title`、`date`、`window`、`method`、`top_thesis`
- sections：`Papers`、`Models`、`Tools & Repos`、`Builder Signals`、`Podcasts & Longform`、`Watchlist`
- 每个 item 的 `title`、`summary`、`why_it_matters`、`sources[]`、`section`、`evidence_type`
- slides 所需的 `slide_title_zh/en`、`bullets.zh/en`、visible source URLs

同一 release 横跨 paper/blog/repo/Hugging Face/X/podcast 时要合并，不要重复算作多个结论。

## Step 5: 应用 prompts

1. 优先使用 feed payload 中的 `prompts` 字段。
2. 如果没有 payload 或某个 prompt 为空，再读取 `prompts/<file>.md`。
3. 用 `digest_intro` 控制 Markdown 结构和取舍。
4. 用 `summarize_tweets`、`summarize_podcast`、`summarize_blogs` 处理对应 feed 内容。
5. 用 `translate` 控制双语表达。
6. 用 `slides_briefing` 控制 slides 的压缩、双语和一致性。
7. 用户需要配置或 prompt override 规则时，读取 `references/setup-and-prompts.md`。

## Step 6: 写 Markdown

1. 从 canonical content model 生成 Markdown，不要重新发明结论。
2. 开头包含报告日期、精确时间窗口、方法、输出类型。
3. 固定 section：`Papers`、`Models`、`Tools & Repos`、`Builder Signals`、`Podcasts & Longform`、`Watchlist`。
4. 每个 item 必须有 source link；没有 source link 就不要纳入。
5. 推测性判断必须标为 `signal` 或 `inference`。

## Step 7: 生成双语 HTML slides

1. 先生成 structured slide JSON，再运行 `node scripts/render-slides.js <slides.json> <deck.html> --theme signal`。
2. 每页都必须有中文和英文。
3. source link 必须在对应 slide 或最终 Sources slide 可见。
4. slides 可以压缩文字，但必须保留同一个 top thesis、section coverage、Watchlist count、key conclusions 和 source URLs。
5. 需要 slide schema 或 renderer 细节时，读取 `references/frontend-slides.md`。

## Step 8: 校验

Delivery 前必须运行：

```bash
node scripts/check-artifact-encoding.js <report.md> <deck.html> [slides.json]
node scripts/check-report-consistency.js <report.md> <deck.html> <slides.json>
```

任一脚本失败就停止，不要发送半成品，不要声称成功。

## Step 9: Delivery 或导出

1. 需要 Telegram/email/file/stdout/PDF 时，读取 `references/delivery-and-export.md`。
2. Telegram 只能通过 `scripts/deliver.js` 发送。
3. Telegram 正文必须来自保存的 Markdown 文件，不要用命令行 `--message` 传长报告。
4. HTML slides 用 `--attach` 附加。
5. credentials 缺失、无效或发送失败时，报告具体错误，不要 claim success。

## Failure Rules

- 不编造未读来源、指标、benchmark、能力、quote 或 X posts。
- 不绕过 paywall/login wall。
- 不下载大模型、大数据集或大 repo，除非用户明确要求。
- 不把 builder opinion 当事实。
- 不把 secrets 写入 skill folder 或报告。
- 不安装依赖、不配置 credentials、不创建 schedule，除非用户明确要求。