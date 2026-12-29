# Wiki Schema

## Domain
How Matchbox puzzles is designed, built and published: what the owner wants, why choices were made, and what went wrong before. It does not repeat what the code already says.

## Conventions
- File names: lowercase, hyphens, no spaces.
- Every page starts with YAML frontmatter and has at least 2 `[[wikilinks]]` to other pages.
- When a page changes, bump `updated`. New pages go in `index.md`. Every action goes in `log.md`.
- `raw/` is immutable. Its files carry `source_url` (if any), `ingested` and `sha256` of the body.
- Mark a paragraph's source with `^[raw/...]` on pages that combine 3 or more sources.
- Public repo: no personal details, and no screenshots of other people's apps. Describe them in words.
- Separate what the owner decided from what the agent proposed.

## Frontmatter
```yaml
---
title: Page Title
created: YYYY-MM-DD
updated: YYYY-MM-DD
type: entity | concept | comparison | query | summary
tags: [from taxonomy below]
sources: [raw/transcripts/name.md]
confidence: high | medium | low   # optional
contested: true                   # optional
contradictions: [page-slug]       # optional
---
```

## Tag Taxonomy
- Product: game, collection, menu, brand
- Design: art, feel, difficulty, puzzle-design, sound, ui
- Technical: kit, levels, saves, publishing, testing, performance
- Meta: decision, preference, lesson

Add a tag here before using it.

## Page Thresholds
- Create a page for something central to the project or found in 2+ sources. Otherwise add to an existing page.
- Split pages over about 200 lines. Move superseded pages to `_archive/` and take them out of the index.

## Update Policy
Newer feedback from the owner replaces older feedback. Record the change with its date. If two claims truly conflict, keep both, set `contested: true` and raise it with the owner.
