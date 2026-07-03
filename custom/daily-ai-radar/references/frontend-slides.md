# Frontend Slides

此文件只在你需要 HTML slides、PDF slides、slide JSON schema、renderer 命令或视觉验证细节时读取。内容表达规则由 `prompts/slides-briefing.md` 控制。

## Render Command

```bash
node scripts/render-slides.js <slides.json> <deck.html> --theme signal
```

Themes:

- `signal`: default Daily AI Radar briefing
- `cobalt-grid`: research bulletin
- `monochrome`: dense source-heavy report
- `broadside`: bilingual editorial style

## Slide JSON Schema

Slide spec must include:

```json
{
  "title": "Daily AI Radar - YYYY-MM-DD",
  "subtitle_zh": "中文主线",
  "subtitle_en": "English thesis",
  "meta": ["Window: ...", "Method: ..."],
  "slides": [
    {
      "kicker": "Papers",
      "title_zh": "中文标题",
      "title_en": "English title",
      "bullets": [
        {"zh": "中文要点", "en": "English point", "source": "https://..."}
      ]
    }
  ],
  "sources": [{"label": "Source", "url": "https://..."}]
}
```

## Renderer Rules

- Output one self-contained HTML file unless the user asks for a directory output.
- Use the fixed 1920x1080 stage; the deck scales to viewport.
- Every content slide must include Chinese and English fields.
- Source links must be visible on item slides or the final sources slide.
- Do not put template names, file paths, or internal generation notes into the slide artwork.

## Validation

Before delivery, run:

```bash
node scripts/check-artifact-encoding.js <deck.html> <slides.json>
node scripts/check-report-consistency.js <report.md> <deck.html> <slides.json>
```

If a browser tool is available, also inspect desktop and phone viewports for keyboard navigation, text overlap, source-link readability, and blank slides.