---
name: llm-wiki
description: Build and maintain a persistent, LLM-written markdown wiki from raw source documents (the LLM Wiki pattern, an alternative to RAG). Use when the user asks to ingest or process a source into the wiki, query or answer questions from the wiki, lint or health-check the wiki, or set up a personal knowledge base in this project.
---

# LLM Wiki

A pattern for building a personal knowledge base with an LLM: instead of retrieving raw chunks at query time (RAG), you incrementally build and maintain a persistent, interlinked wiki of markdown files between the user and the raw sources. The user curates sources, asks questions, and directs the work; you write and maintain the entire wiki.

Read `references/llm-wiki.md` for the full original essay (rationale, examples, tooling tips). Everything below is the working procedure for this project.

## Conventions

Follow the project's schema if one exists (`CLAUDE.md` or `wiki/SCHEMA.md`). If no schema exists yet, propose this default layout and confirm it with the user before bulk work:

- `raw/` — source documents (articles, PDFs, notes, images). **Immutable**: read only, never modify or delete.
- `parsed/` — intermediate layer: one faithful text extraction per PDF at `parsed/<slug>.md` (same slug as the source page), with a metadata header (source file, tool, parsed date) and `<!-- page N -->` markers. Parsing is verbatim only; reuse an existing parsed file instead of re-parsing; never write intermediates into `raw/`. Verify citations against the parsed page first, and mark anything misaligned, missing, unclear or conflicting as "待核对原 PDF" instead of asserting it.
- `wiki/` — your pages: source summaries, entity pages, concept pages, comparisons, overview and synthesis. You own this layer.
- `wiki/index.md` — content-oriented catalog of every page: link, one-line summary, optional metadata (date, source count), grouped by category. Read it first on every operation; update it on every ingest.
- `wiki/log.md` — chronological, append-only log with one entry per operation, prefixed so it is greppable:
  - `## [YYYY-MM-DD] ingest | <Source Title>`
  - `## [YYYY-MM-DD] query | <Question>`
  - `## [YYYY-MM-DD] lint | <Scope>`
- Every wiki page carries YAML frontmatter (title, tags, updated date, sources) and relative markdown links to related pages.
- Every factual claim cites its source (raw file + page/section). Never invent information; when sources conflict, record both claims and flag the contradiction explicitly.

## Operations

### Ingest

When the user drops a new source into `raw/` and asks to process it:

1. Read the source without modifying it. For PDFs, reuse `parsed/<slug>.md` if it exists; create it from the PDF only if missing (never inside `raw/`). For images, read the text first, then view referenced images separately.
2. If the user is staying involved, briefly discuss key takeaways and wait for guidance on what to emphasize; otherwise proceed.
3. Write a summary page for the source (e.g. `wiki/sources/<slug>.md`).
4. Create or update the relevant entity and concept pages across the wiki; add cross-links in both directions.
5. Flag contradictions with existing claims and note anything the new source supersedes.
6. Update `wiki/index.md`.
7. Append an ingest entry to `wiki/log.md`.

A single source may touch 10-15 pages; that is expected.

### Query

When the user asks a question against the wiki:

1. Read `wiki/index.md`, pick the relevant pages, read them, and follow links as needed.
2. Answer with citations to the wiki pages and the underlying sources.
3. Offer to file a good answer back into the wiki as a new page (comparison table, analysis, synthesis) and log it.

### Lint

When asked to health-check the wiki, look for:

- Contradictions between pages
- Stale claims superseded by newer sources
- Orphan pages with no inbound links
- Concepts mentioned repeatedly but lacking their own page
- Missing cross-references
- Data gaps worth filling (suggest new questions and sources)

Report findings first, fix what the user approves, then log the pass.

## Tips

- Optional tools once the index is not enough: a markdown search CLI such as qmd, or a small search script you write on demand.
- Useful output formats beyond markdown pages: tables, slides (Marp), charts (matplotlib), Obsidian canvas / Dataview frontmatter.
- The wiki is just a git repo of markdown files; version history comes for free.
