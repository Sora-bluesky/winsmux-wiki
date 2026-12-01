# Hermes Agent Wiki

[English](README.md) | [日本語](README.ja.md)

**https://wiki.winsmux.dev/** is an unofficial Japanese wiki for [Hermes Agent](https://github.com/NousResearch/hermes-agent). It has a Japanese version of every page in the official docs, updated daily, plus pages written only in Japanese: a task-based index, troubleshooting, models and pricing, and more.

The site is written in Japanese. This README is in English so visitors from outside Japan can see what the project is.

## What this is

A site for reading every page of the official [Hermes Agent docs](https://hermes-agent.nousresearch.com/docs/) in Japanese, skill pages included. It is an **unofficial** project with no connection to Nous Research.

- Each translated page maps to one official page. A linter checks every translation against the English source: code blocks must match byte for byte, and heading levels, heading anchors and links must appear in the same order. Translated pages add no steps of their own. The official docs are always the reference, and the bottom of each page links to its original.
- A daily job finds upstream changes and retranslates only the pages that changed.
- Some pages are written only for Japanese readers. They include the task-based index, troubleshooting, models and pricing, using Hermes on free tiers, and Japanese editions of Hermes Wingtips and the Hermes Workshop.

## Layout

| Path | Contents |
|---|---|
| `src/raw/docs/` | Translated pages (Markdown with frontmatter, one file per upstream page) |
| `src/pages/hermes/` | Astro routing (`docs/[...slug].astro` builds every raw page as static HTML) |
| `data/mirror-state.json` | Upstream blob SHA and translation status for every page |
| `data/user-stories.ja.json` / `data/blueprints.ja.json` | Translation data for pages built from JSX (the User Stories and Automation Blueprints catalogs) |
| `scripts/` | Sync pipeline (below) |

### Sync pipeline

```text
mirror-extract.mjs    Extracts upstream pages as Markdown for translation and updates state (fails loudly on unknown JSX)
mirror-lint.mjs       Structural check: byte-identical code blocks, link order, anchor sequence, banned words
mirror-stories.mjs    Detects changes in the User Stories data and merges translations
mirror-blueprints.mjs Follows the Automation Blueprints catalog (JSON generated upstream)
aux-watch.mjs         Detects upstream changes to JSX page shells and components (handled by hand)
sync-skills.mjs / gen-all.mjs / gen-sidebar.mjs  Generate the index and sidebar
```

A translation is not published until the linter passes. When the linter fails, the translation is fixed. The rules are never relaxed to let it through.

## Build

```bash
npm install
npm run build
```

Output goes to `dist/` (static files only, including the full-text search index). Search uses [Pagefind](https://pagefind.app/). There is no server-side search API.

## Deploy

A push to `main` runs GitHub Actions, which deploys to Cloudflare Workers Static Assets (credentials are in the repository's Actions secrets). There is no Worker script, and the site is served as static files only. The DNS for the custom domain `wiki.winsmux.dev` is managed declaratively in the wrangler config.

## Feedback

Report translation errors and broken links in [Issues](https://github.com/Sora-bluesky/winsmux-wiki/issues). For problems with the documentation content itself, the upstream [NousResearch/hermes-agent](https://github.com/NousResearch/hermes-agent) is the right place.

## License

MIT ([LICENSE](LICENSE)). The translated documentation (`src/raw/docs/` and related files) is derived from the Hermes Agent docs (Copyright (c) 2025 Nous Research, MIT). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for the scope and the full original license.
