---
id: 3
status: closed
branch: 3-file-navigation
created: 2024-12-30
updated: 2024-12-30
---

# File navigation and UI

Preact-based UI with file tree sidebar, breadcrumbs, theming, and keyboard shortcuts.

## ACs

- [ ] Preact app shell with header, sidebar, content area
- [ ] File tree sidebar showing directory structure
- [ ] Sidebar toggleable with `b` key
- [ ] Breadcrumb navigation showing current path
- [ ] Each breadcrumb segment clickable
- [ ] CTRL-P opens fuzzy file picker modal
- [ ] File picker searches in-memory file index
- [ ] Copy path button with dropdown (relative, absolute, URL)
- [ ] Theme toggle in header
- [ ] Themes: Kanagawa Wave, GitHub light/dark, Catppuccin (all 4)
- [ ] Theme follows system preference by default
- [ ] Theme choice persisted to localStorage
- [ ] Default excludes: .git, node_modules, .env, .envrc
- [ ] --exclude flag to add custom patterns
- [ ] All features developed with TDD

## Spec

### Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `CTRL-P` | Open file picker |
| `b` | Toggle sidebar (when not in input) |
| `Escape` | Close modal/overlay |

### Theming

Semantic CSS variables (~20 tokens). Each theme maps its palette to these variables.
Shiki handles syntax highlighting themes.

### File Index

Server maintains in-memory file index. Exposed via API endpoint.
Index updated when files are added/removed (via chokidar).

## Notes
