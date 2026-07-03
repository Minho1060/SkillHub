# 来源与搜索

此文件只在你需要选择来源、执行 paper/live search、解释 feed 降级，或判断 item 是否可纳入报告时读取。

## Source Classes

1. Primary sources: arXiv, OpenReview, official PDFs, lab blogs, technical reports, model cards, GitHub repos, Hugging Face model/dataset/space pages, official docs, official podcast pages, original X/Twitter URLs.
2. Discovery sources: search results, community roundups, secondary news, trending pages. Use them only to discover leads; do not use them as final evidence when a primary source exists.
3. Structured feed: builder posts, podcasts, and official blogs loaded by `scripts/prepare-builder-feed.js`.

## Structured Feed Rules

- Feed items must keep their original URL. No URL means do not include the item.
- X/Twitter: keep original opinions, product launches, demos, technical discussions, industry analysis, or lessons learned. Skip reposts, empty praise, personal updates, and engagement bait.
- Podcasts: extract concrete workflow lessons, technical claims, roadmap signals, eval views, tool recommendations, or builder habits.
- Blogs: focus on releases, technical findings, system cards, benchmarks, API capabilities, safety notes, and deployment implications.
- If feed fetch fails, use `config/default-builder-sources.json` as a target list for live-search fallback and state the fallback in the report method.

## Paper And Research Search

Use live web search for the report window. Search across:

- arXiv: `cs.AI`, `cs.CL`, `cs.LG`, `cs.CV`, `cs.RO`, `stat.ML`
- OpenReview and conference pages
- Hugging Face Papers, Models, Datasets, and Spaces
- GitHub repos linked from papers or model releases
- AI lab pages and official technical reports
- Google Research, DeepMind, OpenAI, Anthropic, Meta AI, Microsoft Research, NVIDIA, xAI, Mistral, Cohere, AI2, Stanford, Berkeley, MIT, CMU, Princeton, Tsinghua, KAIST, EPFL, ETH Zurich

For each candidate paper, verify enough to write:

- problem
- method or system design
- evidence, result, or benchmark
- artifact, repo, model, dataset, license, or limitation when available
- why a builder should care

Do not include a paper only because it is trending. Include it because it changes what a builder can evaluate, build, deploy, or watch.

## Default Topic Buckets

- Agents and tool use
- Coding agents and software engineering automation
- Inference, serving, distillation, quantization, and cost reduction
- Post-training, RL, preference optimization, and synthetic data
- Multimodal, video, audio, and world models
- Retrieval, memory, context engineering, and enterprise RAG
- Evals, benchmarks, safety, interpretability, and monitoring
- Robotics and embodied AI
- Open weights, licenses, and deployment constraints
- AI product UX and builder workflows

## Default Builder Source Config

The default source list is `config/default-builder-sources.json`.

- `feedUrls` are structured feed URLs consumed directly by `scripts/prepare-builder-feed.js`.
- `x_accounts`, `podcasts`, and `blogs` are target lists for display, fallback live search, and future feed providers.
- X handles are not tweet content. Without a feed, API, browser session, or live-search source URL, do not claim a specific X post exists.