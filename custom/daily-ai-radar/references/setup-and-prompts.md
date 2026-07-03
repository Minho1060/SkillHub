# 设置与 Prompts

此文件只在用户要求查看或修改设置、配置 delivery、或自定义 prompt 时读取。

## Config

Use `scripts/configure.js` to read or update user preferences.

```bash
node scripts/configure.js --init --show
node scripts/configure.js --set frequency=daily --set deliveryTime=08:00 --set timezone=Asia/Shanghai
node scripts/configure.js --set language=bilingual --set summary.length=short --set summary.focus=builder-relevance
node scripts/configure.js --set delivery.method=telegram --set delivery.telegram.chatId=123456789
```

Config path:

- Windows: `%USERPROFILE%\.daily-ai-radar\config.json`
- macOS/Linux: `~/.daily-ai-radar/config.json`

Do not create cron jobs, scheduled tasks, or credentials unless the user explicitly asks.

## Prompt Payload

`prepare-builder-feed.js` reads prompts and writes them into the output JSON. During report generation, use the payload prompts first.

| payload key | default file | purpose |
| --- | --- | --- |
| `digest_intro` | `digest-intro.md` | final Markdown structure and inclusion rules |
| `summarize_tweets` | `summarize-tweets.md` | builder X/Twitter summary rules |
| `summarize_podcast` | `summarize-podcast.md` | podcast and longform summary rules |
| `summarize_blogs` | `summarize-blogs.md` | blog and engineering post summary rules |
| `translate` | `translate.md` | Chinese/English language rules |
| `slides_briefing` | `slides-briefing.md` | bilingual slide content rules |

Prompt priority:

1. `config.promptDir`
2. `DAILY_AI_RADAR_PROMPTS`
3. `~/.daily-ai-radar/prompts/`
4. bundled `prompts/`

If a prompt is missing, `prepare-builder-feed.js` should report an error. Do not silently ignore an empty prompt.

## Prompt Override

When the user wants persistent tone, length, focus, or language changes, copy bundled prompts to the user prompt directory:

```bash
node scripts/configure.js --copy-prompts
```

Then edit files in:

```text
~/.daily-ai-radar/prompts/
```

Do not edit bundled prompts for user-specific preferences unless the user explicitly wants to change the skill itself.

## Feed Payload

`prepare-builder-feed.js` outputs:

- `config`: language, timezone, frequency, delivery, summary preferences
- `prompts`: runtime prompt payload
- `x`: builder posts
- `podcasts`: podcast items
- `blogs`: blog items
- `sourceConfig`: default feed URLs and target source counts
- `stats`: content counts and feed timestamps
- `errors`: fetch/config/prompt problems

Only remix feed JSON content unless you explicitly switch to live verification or fallback search.