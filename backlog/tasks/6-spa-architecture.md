---
id: 6
type: epic
status: open
branch: 6-spa-architecture
created: 2024-12-31
updated: 2024-12-31
---

# SPA Architecture

Transform Glimpse from a server-rendered multi-page app to a client-side SPA for snappy navigation and preserved UI state.

## Goals

- Snappy navigation without full page reloads
- Sidebar state preserved across navigation and page refresh
- Clean separation: server = data, client = UI
- Same URLs work in browser (SPA) and curl (raw files)

## Non-goals

- Server-side rendering / hydration
- Editing capabilities
- Offline support

## ACs

- [ ] Navigation between files does not reload the page
- [ ] Sidebar expanded/collapsed state persists across navigation
- [ ] Sidebar expanded/collapsed state persists across page refresh (localStorage)
- [ ] Browser back/forward buttons work correctly
- [ ] Scroll position restored on back/forward navigation
- [ ] Forward navigation scrolls to top (or hash anchor)
- [ ] Loading progress bar shown during content fetch
- [ ] Errors shown inline in content area
- [ ] Live reload still works (file changes update content)
- [ ] `curl <url>` returns raw file content
- [ ] All existing URLs/bookmarks continue to work
- [ ] All features developed with TDD

## Spec

### Server: Content API

```
GET /_glimpse/api/content?path=/docs/readme.md
```

Response varies by content type:

```js
// Markdown
{ contentType: "markdown", html: "<h1>...</h1>", title: "readme.md" }

// Code (for future Monaco)
{ contentType: "code", content: "const x = 1;", language: "javascript" }

// Image
{ contentType: "image", src: "/_glimpse/raw/docs/photo.png" }

// Video
{ contentType: "video", src: "/_glimpse/raw/docs/video.mp4" }

// PDF
{ contentType: "pdf", src: "/_glimpse/raw/docs/manual.pdf" }

// Directory listing
{ contentType: "directory", files: [...], readme: "<h1>...</h1>" | null }

// Error
{ contentType: "error", message: "File not found", status: 404 }
```

### Server: Content Negotiation

All file paths support content negotiation:

| Accept Header | Response |
|---------------|----------|
| `text/html` | SPA shell (same HTML for all routes) |
| `*/*` / other | Raw file content |

This allows `curl http://localhost:5050/docs/readme.md` to return raw markdown.

### Client: State Management

Preact signals for reactive state:

```js
// src/client/state.js
import { signal, computed } from '@preact/signals';

export const currentPath = signal('/');
export const files = signal([]);
export const content = signal(null);
export const loading = signal(false);
export const expandedPaths = signal(new Set());  // persisted to localStorage

export const fileTree = computed(() => buildTree(files.value));
```

### Client: Navigation

Delegated click handler intercepts internal links:

```js
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="/"]');
  if (link && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    navigate(link.getAttribute('href'));
  }
});
```

Navigation flow:
1. Save current scroll position to memory map
2. Update `currentPath` signal
3. Call `history.pushState`
4. Effect fetches content via API
5. Update `content` signal
6. Scroll to top or hash anchor

Back/forward via `popstate`:
- Restore scroll position from memory map
- Skip `pushState` (already in history)

### Client: Component Structure

```
App
├── Header (breadcrumbs, search, controls)
├── ProgressBar (thin loading indicator)
├── Sidebar (file tree - stays mounted)
└── Content (switches renderer by contentType)
    ├── MarkdownContent
    ├── CodeContent
    ├── ImageContent
    ├── VideoContent
    ├── PdfContent
    ├── DirectoryContent
    └── ErrorContent
```

### UX: Loading

- Thin progress bar at top of viewport
- Previous content visible while loading
- Bar appears after ~50ms delay (avoids flash on fast loads)

### UX: Errors

- Inline error message in content area
- Sidebar remains functional
- Example: "File not found: `/docs/deleted.md`"

### UX: Scroll Position

- Forward navigation (clicks) → scroll to top, or to `#hash` if present
- Back/forward buttons → restore previous scroll position
- Positions stored in memory, cleared on page refresh

### UX: Sidebar Persistence

- `expandedPaths` saved to localStorage as JSON array
- Restored on page load
- Updated on every expand/collapse

### Live Reload Integration

- File change → if current file, refetch content via API
- File add/unlink → refetch file index, sidebar updates reactively
- Current file deleted → show inline error

## Files to Modify

**Server:**
- `src/server/index.js` - Content API endpoint, content negotiation

**Client (modify):**
- `src/client/components/App.jsx` - Use signals, remove page reload logic
- `src/client/components/Sidebar.jsx` - Use signals, persist expanded state
- `src/client/components/FileTree.jsx` - Use signals
- `src/client/components/FilePicker.jsx` - Use `navigate()` instead of `window.location`
- `src/client/components/SearchInput.jsx` - Use `navigate()` for result clicks
- `src/client/live-reload.js` - Use signals instead of page reload

**Client (new):**
- `src/client/state.js` - Signals for app state
- `src/client/navigation.js` - `navigate()`, click handler, popstate handler
- `src/client/components/Content.jsx` - Renderer switcher
- `src/client/components/ProgressBar.jsx` - Loading indicator

## Notes

- Bundle size impact minimal (~1KB for signals)
- All existing URLs and bookmarks continue to work
- WebSocket protocol unchanged
- File index API unchanged
