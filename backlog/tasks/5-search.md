---
id: 5
status: done
branch: 5-search
created: 2024-12-30
updated: 2024-12-30
---

# Search functionality

Fulltext search via ripgrep, plus PDF and video support.

## ACs

- [x] `/` key focuses search input (when not in input field)
- [x] `CTRL-SHIFT-F` focuses search input (always works)
- [x] Search input in header area
- [x] Server endpoint: GET /_glimpse/api/search?q=query
- [x] Server runs ripgrep for search
- [x] Results show file path, line number, context snippet
- [x] Click result navigates to file
- [x] Search debounced (150ms)
- [x] PDF files rendered via embedded PDF.js
- [x] Video files rendered via native HTML5 `<video>`
- [x] Image files rendered via `<img>`
- [x] --basicauth flag enables HTTP Basic Authentication
- [x] GLIMPSE_BASICAUTH env var as alternative
- [x] --render flag for custom file type renderers
- [x] All features developed with TDD

## Spec

### Search API

```
GET /api/search?q=<query>
```

Server executes:
```bash
rg --json "<query>" .
```

Returns JSON array of matches:
```json
[
  {"path": "docs/setup.md", "line": 42, "content": "matching line..."}
]
```

### Custom Renderers

Format: `--render ".ext=command:outputtype"`
- `.ext` - file extension to match
- `command` - shell command (file path appended or piped)
- `outputtype` - `html`, `svg`, `image`, `markdown`, `text`

Example: `--render ".puml=plantuml -pipe:svg"`

## Notes
