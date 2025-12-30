---
id: 4
status: in_progress
branch: 4-live-reload
created: 2024-12-30
updated: 2024-12-30
---

# Live reload with WebSocket

Auto-refresh browser when files change, preserving scroll position.

## ACs

- [ ] WebSocket server running alongside HTTP
- [ ] chokidar watches root directory for changes
- [ ] File change triggers WebSocket message to connected clients
- [ ] Client receives change notification for current file
- [ ] Client re-fetches content and updates DOM
- [ ] Scroll position preserved after reload
- [ ] File add/remove updates file tree sidebar
- [ ] File add/remove updates CTRL-P file index
- [ ] All features developed with TDD

## Spec

### WebSocket Protocol

Server → Client messages:
```json
{"type": "change", "path": "/docs/readme.md"}
{"type": "add", "path": "/docs/new-file.md"}
{"type": "unlink", "path": "/docs/deleted.md"}
```

### Client Behavior

On `change` for current file:
1. Save `contentArea.scrollTop`
2. Fetch fresh content via HTTP
3. Replace content in DOM
4. Restore `scrollTop`

On `add`/`unlink`:
- Update sidebar file tree
- Update file picker index

### Exclusions

Respect --exclude patterns. Don't watch or notify for excluded files.

## Notes
