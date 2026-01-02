---
title: Glimpse Example Directory
author: Glimpse Team
version: 1.0.0
tags: [demo, documentation, examples]
created: 2024-12-30
---

# Welcome to Glimpse

This directory showcases all the features of **Glimpse** - a fast, keyboard-driven local file viewer.

## Quick Navigation

Use these keyboard shortcuts:
- `Ctrl+P` - Fuzzy file finder
- `b` - Toggle sidebar
- `/` or `Ctrl+Shift+F` - Search

## Directory Structure

```
example/
├── README.md          ← You are here
├── docs/              ← Documentation files
│   ├── getting-started.md
│   ├── features.md
│   └── api-reference.md
├── src/               ← Code examples
│   ├── server.js
│   ├── client.py
│   └── utils.rs
├── diagrams/          ← Mermaid & Graphviz
│   ├── architecture.md
│   └── flowchart.md
└── assets/            ← Images & media
    └── sample.html
```

## Features Demo

### Wikilinks

Navigate using wiki-style links:
- [[getting-started]] - Quick start guide
- [[features]] - All features explained
- [[architecture]] - System architecture diagram

### Path Links

Reference files with @-syntax:
- @./docs/api-reference.md - API docs
- @`./src/server.js` - Server code

### Code Highlighting

Inline code: `const glimpse = require('glimpse')`

```javascript
// JavaScript example
function greet(name) {
  return `Hello, ${name}!`;
}
```

### GitHub Flavored Markdown

#### Task Lists
- [x] Markdown rendering
- [x] Syntax highlighting
- [x] Live reload
- [ ] World domination

#### Tables

| Feature | Status | Notes |
|---------|--------|-------|
| GFM | ✅ | Full support |
| Mermaid | ✅ | Client-side |
| Shiki | ✅ | Many themes |

#### Strikethrough & Autolinks

Visit https://github.com for more info. ~~This is deprecated.~~

---

> **Tip:** Try changing this file and watch it auto-reload!
