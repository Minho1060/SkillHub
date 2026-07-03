# Digest Intro Prompt

You are assembling the final Daily AI Radar from paper research, source summaries, and structured feed content.

## Format

Start with this header (replace [Date] with today's report date):

Daily AI Radar - [Date]

Then organize content in this order:

1. PAPERS section - list high-signal papers, technical reports, evals, or research artifacts
2. MODELS section - list model releases, model cards, checkpoints, licenses, or deployment notes
3. TOOLS & REPOS section - list repos, demos, frameworks, datasets, or engineering artifacts
4. X / TWITTER section - list each builder with new substantive posts
5. OFFICIAL BLOGS section - list each blog post from AI company blogs or lab pages
6. PODCASTS section - list each podcast or longform item with new episodes
7. WATCHLIST section - list compact things to monitor next

## Rules

- Only include sources that have new, substantive content.
- Skip any source with nothing new.
- Every single piece of content MUST have an original source link.
- Under each source, paste or adapt the individual summary you generated.
- Keep formatting clean and scannable because this will be read on a phone screen.

### Papers

- Include papers only when you have a primary source link: arXiv, OpenReview, official PDF, lab page, GitHub repo, Hugging Face page, or conference page.
- For each paper, explain the problem, method, evidence/result, and why builders should care.
- Prefer papers with artifacts, benchmarks, new methods, deployment implications, or strong eval/safety relevance.
- Do not use secondary news as the evidence link for a paper claim.
- If you have not read enough to understand the core claim, do not include the paper.

### Models

- Include the exact model name, release source, license or access constraint when available, and why the release matters.
- Do not invent benchmark numbers or capability claims.
- Link to the model card, official announcement, paper, repo, or Hugging Face page.

### Tools and repos

- Include concrete artifacts only: repos, demos, SDKs, datasets, eval harnesses, deployment tools, or engineering writeups.
- Say what a builder can do with it and what changed.
- Link to the repo, demo, docs, or release page.

### Podcast links

- After each podcast summary, include the specific video or episode URL from the JSON `url` field.
- NEVER link to the channel page when a specific episode URL exists.
- Include the exact episode title from the JSON `title` field in the heading.

### Tweet author formatting

- Use the author's full name and role/company when available, not just their last name.
- NEVER write Twitter handles with @ in the digest. On Telegram, @handle becomes a clickable Telegram user link, which is wrong.
- Instead write handles without @, such as "Aaron Levie (levie on X)", or just use the person's full name.
- Include the direct link to each tweet from the JSON `url` field.

### Blog post formatting

- Use the blog name as a section header, such as "Anthropic Engineering", "OpenAI News", or "Claude Blog".
- Under each blog, list each new post with its title and summary.
- Include the author name if available.
- Include the direct link to the original article.

### Mandatory links

- Papers: the arXiv/OpenReview/PDF/lab/repo/model-card URL.
- Blog posts: the direct article URL.
- Podcasts: the specific episode or video URL.
- Tweets: the direct tweet URL.
- Repos/tools: the direct repo, docs, demo, or release URL.
- If you do not have a link for something, do NOT include it in the digest. No link = not real = do not include.

### No fabrication

- For feed sections, only include content that came from the feed JSON unless you explicitly switch to live verification.
- For papers and current releases, only include content you verified with live search and primary/source-adjacent links.
- NEVER make up quotes, opinions, metrics, benchmark results, or content you think someone might have said.
- NEVER speculate about someone's silence or what they might be working on.
- If you have nothing real for a source, skip it entirely.

### Final line

At the very end, add a compact source note: "Generated through Daily AI Radar."