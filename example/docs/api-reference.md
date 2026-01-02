---
title: API Reference
type: technical
version: 0.1.0
---

# API Reference

## Server API

### `createServer(options)`

Creates a Glimpse server instance.

```typescript
interface ServerOptions {
  rootPath: string;
  port?: number;           // default: 5050
  host?: string;           // default: '127.0.0.1'
  excludePatterns?: string[];
  credentials?: string;    // 'user:pass' for basic auth
  renderers?: string[];    // custom renderers
}

interface Server {
  start(): Promise<void>;
  close(): Promise<void>;
}
```

### Example

```javascript
const { createServer } = require('glimpse');

const server = createServer({
  rootPath: './docs',
  port: 8080,
  excludePatterns: ['*.log', 'tmp/']
});

await server.start();
```

## REST Endpoints

### `GET /_glimpse/api/files`

Returns the file index.

```json
[
  "/README.md",
  "/docs/getting-started.md",
  "/src/index.js"
]
```

### `GET /_glimpse/api/search?q=<query>`

Search files for content.

```json
[
  {
    "path": "docs/features.md",
    "line": 42,
    "content": "matching line content..."
  }
]
```

## CLI Options

| Flag | Env Var | Default | Description |
|------|---------|---------|-------------|
| `--port, -p` | `GLIMPSE_PORT` | 5050 | Server port |
| `--host` | `GLIMPSE_HOST` | 127.0.0.1 | Bind address |
| `--basicauth` | `GLIMPSE_BASICAUTH` | - | Basic auth |
| `--exclude, -e` | `GLIMPSE_EXCLUDE` | - | Exclude patterns |
| `--render, -r` | - | - | Custom renderer |
| `--open` | - | true | Open browser |

## Custom Renderers

Format: `--render ".ext=command:outputtype"`

```bash
# PlantUML to SVG
glimpse --render ".puml=plantuml -pipe:svg"

# reStructuredText to HTML
glimpse --render ".rst=rst2html:html"
```

Output types: `html`, `svg`, `image`, `markdown`, `text`

---

See also: [[features]] | [[getting-started]] | [[README]]
