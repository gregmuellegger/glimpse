---
id: 1
status: closed
branch: 1-project-scaffold
created: 2024-12-30
updated: 2024-12-30
---

# Project scaffolding and basic server

Set up the project structure, tooling, and basic Hono server that serves static files.

## ACs

- [ ] package.json with dependencies (hono, @hono/node-server, chokidar, shiki, etc.)
- [ ] esbuild configuration for Preact client bundling
- [ ] Basic Hono server that starts on port 5050
- [ ] CLI entry point (bin/glimpse.js) with argument parsing
- [ ] Serves static files from a directory
- [ ] Directory listing when no index file exists
- [ ] Respects --port, --host flags
- [ ] Dockerfile that builds and runs the server
- [ ] Test setup (vitest or similar)
- [ ] All features developed with TDD

## Spec

### CLI Interface

```bash
glimpse [options] [path]
```

Default path is current directory. Key flags for this task:
- `--port, -p` (default: 5050)
- `--host` (default: 127.0.0.1)
- `--open` / `--no-open` (default: open)

### Project Structure

```
glimpse/
├── bin/
│   └── glimpse.js
├── src/
│   ├── server/
│   │   └── index.js
│   └── client/
│       └── index.jsx
├── Dockerfile
├── package.json
└── esbuild.config.js
```

## Notes
