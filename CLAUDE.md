# Glimpse - Development Guidelines

## MANDATORY: Test-Driven Development

**THIS IS A HARD RULE. NO EXCEPTIONS.**

Every feature, every bugfix, every change MUST follow TDD. Use the `test-driven-development` skill.

1. **RED** - Write a failing test first
2. **GREEN** - Write minimal code to pass
3. **REFACTOR** - Clean up while tests pass

No code without tests. No tests that test mocks instead of real behavior.

---

## Project Overview

**Glimpse** is a fast, keyboard-driven local file viewer for browsers. Primary use cases: local dev machine and devcontainer.

## Architecture Decisions

### Stack
- **Server:** Hono (Node.js)
- **Client:** Preact + esbuild (no React, but component model needed)
- **Syntax highlighting:** Shiki
- **Diagrams:** Mermaid + Graphviz (viz.js) - client-side
- **PDF:** PDF.js embedded
- **Video:** Native HTML5 `<video>`
- **File watching:** chokidar
- **Fulltext search:** ripgrep (on-demand)

### Rendering Strategy
- **Hybrid:** Server renders markdown to HTML, client renders diagrams (mermaid/graphviz)
- Markdown parsed with wikilink support (Obsidian-style shortest path resolution)
- Code blocks syntax-highlighted server-side with Shiki

### Live Reload
- WebSocket push on file changes
- Scroll position preserved on reload
- File index updated on add/unlink events

### Navigation
- File tree sidebar (toggleable with `b`)
- Breadcrumbs at top
- CTRL-P fuzzy file picker (in-memory index)
- `/` or `CTRL-SHIFT-F` for fulltext search (ripgrep)

### Theming
- Semantic CSS variables (~20 tokens)
- Themes: Kanagawa Wave (default), GitHub light/dark, Catppuccin (all 4 flavors)
- System preference default, localStorage persistence, UI toggle

### Configuration
- CLI flags + environment variables only
- No config files
- Default port: 5050
- Default host: 127.0.0.1 (localhost only)
- Default excludes: `.git`, `node_modules`, `.env`, `.envrc`

### Custom Renderers
Format: `--render ".ext=command:outputtype"`
Output types: `html`, `svg`, `image`, `markdown`, `text`

### Directory Index Priority
README.md > index.md > index.html > file listing

## Code Style

- Match existing code style
- Keep it simple - YAGNI
- No over-engineering
- Fix broken things immediately
