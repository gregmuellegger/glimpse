---
id: 2
status: closed
branch: 2-markdown-rendering
created: 2024-12-30
updated: 2024-12-30
---

# Markdown rendering pipeline

Server-side markdown to HTML rendering with syntax highlighting, wikilinks, and client-side diagram rendering.

## ACs

- [x] Markdown files rendered to HTML (GitHub Flavored Markdown)
- [x] Syntax highlighting for code blocks via Shiki
- [x] Wikilinks `[[page]]` resolved Obsidian-style (shortest path)
- [x] Mermaid blocks passed through for client-side rendering
- [x] Graphviz/dot blocks passed through for client-side rendering
- [x] Client-side mermaid.js renders diagrams after page load
- [x] Client-side viz.js renders Graphviz diagrams
- [x] Code files (non-markdown) displayed with syntax highlighting
- [x] HTML files served as-is
- [x] All features developed with TDD

## Spec

### Rendering Flow

1. Request for `.md` file arrives
2. Server reads file, parses with remark/markdown-it
3. Wikilinks resolved to actual file paths
4. Code blocks syntax-highlighted with Shiki
5. Mermaid/Graphviz blocks preserved as `<pre class="mermaid">` / `<pre class="graphviz">`
6. Wrapped in HTML template
7. Client JS finds and renders diagram blocks

### Wikilink Resolution

Obsidian-style shortest path:
- `[[setup]]` finds the file named `setup.md` with the shortest path from current file
- If ambiguous, prefer files in same directory, then parent directories

## Notes
