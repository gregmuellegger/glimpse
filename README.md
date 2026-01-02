# Glimpse

> [!NOTE]
> This is just yet a vibe coded tool to view files locally. It is far from complete and not much tested by humans. But it provides already some value for me. Feel free to have a look around but **do not expect a polished product**.

A fast, keyboard-driven local file viewer that renders files in a browser. Optimized for markdown with diagrams, but handles code, PDFs, images, and videos too.

## Features

- **Rich Markdown Rendering** - GitHub Flavored Markdown with tables, task lists, strikethrough
- **Diagrams** - Mermaid and Graphviz rendered in-browser
- **Wikilinks** - Obsidian-style `[[wikilinks]]` with shortest-path resolution
- **Syntax Highlighting** - Shiki-powered code highlighting for all languages
- **Live Reload** - Auto-refresh on file changes with scroll position preservation
- **Keyboard-Driven** - `CTRL-P` file picker, `/` search, `b` sidebar toggle
- **Fulltext Search** - Ripgrep-powered instant search
- **Multiple Themes** - Kanagawa Wave (default), GitHub, Catppuccin (all flavors)
- **PDF Viewer** - Embedded PDF.js viewer
- **Custom Renderers** - Define commands to render any file type

## Installation

```bash
npm install -g glimpse
```

## Usage

```bash
# View current directory
glimpse

# View specific directory
glimpse /path/to/docs

# Custom port
glimpse --port 8080

# With basic auth
glimpse --basicauth admin:secret
```

## CLI Options

| Flag | Env Var | Default | Description |
|------|---------|---------|-------------|
| `--port, -p` | `GLIMPSE_PORT` | `5050` | Server port |
| `--host` | `GLIMPSE_HOST` | `127.0.0.1` | Bind address |
| `--basicauth` | `GLIMPSE_BASICAUTH` | - | Basic auth `user:pass` |
| `--theme` | `GLIMPSE_THEME` | `kanagawa` | Default theme |
| `--open` | - | `true` | Open browser on start |
| `--no-open` | - | - | Disable auto-open |
| `--exclude` | `GLIMPSE_EXCLUDE` | `.git,node_modules,.env,.envrc` | Patterns to hide |
| `--render` | - | - | Custom renderer (repeatable) |

## Custom Renderers

Render any file type by specifying a command:

```bash
glimpse --render ".puml=plantuml -pipe:svg" --render ".rst=pandoc -f rst -t html:html"
```

Format: `--render ".ext=command:outputtype"` where outputtype is `html`, `svg`, `image`, `markdown`, or `text`.

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `CTRL-P` | Open file picker |
| `b` | Toggle sidebar |
| `/` | Focus search |
| `CTRL-SHIFT-F` | Focus search (alternative) |
| `Escape` | Close modal/overlay |

## Docker

```bash
docker run -p 5050:5050 -v $(pwd):/data glimpse
```

With authentication:

```bash
docker run -p 5050:5050 -v $(pwd):/data \
  -e GLIMPSE_BASICAUTH=admin:secret \
  -e GLIMPSE_HOST=0.0.0.0 \
  glimpse
```

## Themes

- **Kanagawa Wave** (dark, default)
- **GitHub Light**
- **GitHub Dark**
- **Catppuccin Latte** (light)
- **Catppuccin Frappé** (dark)
- **Catppuccin Macchiato** (dark)
- **Catppuccin Mocha** (dark)

Theme follows system preference by default. Toggle via UI button. Override with `--theme`.

## License

MIT
