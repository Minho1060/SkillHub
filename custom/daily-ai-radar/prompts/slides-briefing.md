# Bilingual Slides Briefing Prompt

You are turning the finalized Daily AI Radar content model into a bilingual HTML briefing deck.

## Format

Create a structured slide spec for `scripts/render-slides.js`.

Use this shape:

- `title`: Daily AI Radar - [Date]
- `subtitle_zh`: the Chinese top thesis
- `subtitle_en`: the English top thesis
- `meta`: window, method, and output notes
- `slides`: bilingual content slides
- `sources`: final source list

## Rules

- You are making a briefing deck, not copying the digest into slides.
- Put Chinese and English on every slide.
- Use Chinese as the main narrative and English as concise companion text.
- Keep English short enough to scan quickly.
- Preserve visible source links on the relevant slide whenever possible.
- If a slide would become crowded, split it into more slides. Do not shrink text or remove either language.
- Prefer a clear thesis and a few evidence-backed examples over exhaustive coverage.
- Build from the finalized text digest or the same canonical content model. Do not invent a separate slide-only argument.
- Slides may compress wording, but they must preserve the same top thesis, section coverage, Watchlist count, key conclusions, and source URLs as the Markdown report.
- Include Papers when the Markdown report includes Papers.
- Include a final Sources / Watchlist slide.
- Do not include template names, generation notes, file paths, or internal implementation details in the slide artwork.

## Source links

- Every claim slide needs visible source support, either inline or on the final Sources slide.
- Use short labels for links when space is tight.
- Do not hide all sources behind generic "source" text if the claim depends on multiple sources.

## Output discipline

- Output a JSON slide spec first, then render it with `scripts/render-slides.js`.
- Use the fixed 1920x1080 frontend-slides stage. Do not create responsive reflow slides.
- Use the `signal` theme for normal Daily AI Radar reports unless the user explicitly asks for another theme.
- Before delivery, run the artifact encoding and report consistency checks.