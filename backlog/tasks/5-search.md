---
id: 5
status: open
branch: 5-search
created: 2024-12-30
updated: 2024-12-30
---

# Search functionality

Fulltext search via ripgrep, plus PDF and video support.

## ACs

- [ ] `/` key focuses search input (when not in input field)
- [ ] `CTRL-SHIFT-F` focuses search input (always works)
- [ ] Search input in header area
- [ ] Server endpoint: GET /api/search?q=query
- [ ] Server runs ripgrep for search
- [ ] Results show file path, line number, context snippet
- [ ] Click result navigates to file
- [ ] Search debounced (150ms)
- [ ] PDF files rendered via embedded PDF.js
- [ ] Video files rendered via native HTML5 `<video>`
- [ ] Image files rendered via `<img>`
- [ ] --basicauth flag enables HTTP Basic Authentication
- [ ] GLIMPSE_BASICAUTH env var as alternative
- [ ] --render flag for custom file type renderers
- [ ] All features developed with TDD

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
