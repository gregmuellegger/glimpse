import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { readFile, stat, readdir, access } from 'node:fs/promises'
import { join, resolve, normalize, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

// Resolve paths relative to this module
const __dirname = dirname(fileURLToPath(import.meta.url))
const DIST_DIR = resolve(__dirname, '../../dist')

// Common MIME types
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
}

/**
 * Get MIME type for a file path.
 * @param {string} filePath
 * @returns {string}
 */
function getMimeType(filePath) {
  const ext = filePath.substring(filePath.lastIndexOf('.')).toLowerCase()
  return MIME_TYPES[ext] || 'application/octet-stream'
}

// Priority order for directory index files
const INDEX_FILES = ['README.md', 'index.md', 'index.html']

/**
 * Escape HTML special characters to prevent XSS.
 * @param {string} str - String to escape
 * @returns {string} - Escaped string safe for HTML insertion
 */
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * Find the first existing index file in a directory.
 * @param {string} dirPath - Absolute path to the directory
 * @returns {Promise<string|null>} - The index file name if found, null otherwise
 */
async function findIndexFile(dirPath) {
  for (const indexFile of INDEX_FILES) {
    const indexPath = join(dirPath, indexFile)
    try {
      await access(indexPath)
      return indexFile
    } catch {
      // File doesn't exist, try next
    }
  }
  return null
}

/**
 * Generate HTML for directory listing.
 * @param {string} urlPath - The URL path being viewed
 * @param {Array<{name: string, isDirectory: boolean}>} entries
 * @returns {string}
 */
function renderDirectoryListing(urlPath, entries) {
  const isRoot = urlPath === '/' || urlPath === ''
  const escapedPath = escapeHtml(urlPath || '/')

  let html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Index of ${escapedPath}</title>
</head>
<body>
  <h1>Index of ${escapedPath}</h1>
  <ul>
`

  // Add parent directory link if not at root
  if (!isRoot) {
    html += `    <li><a href="..">..</a></li>\n`
  }

  // Sort entries: directories first, then files, both alphabetically
  const sorted = [...entries].sort((a, b) => {
    if (a.isDirectory !== b.isDirectory) {
      return a.isDirectory ? -1 : 1
    }
    return a.name.localeCompare(b.name)
  })

  for (const entry of sorted) {
    const displayName = entry.isDirectory ? `${entry.name}/` : entry.name
    // URL-encode the href for proper linking, HTML-escape the display text
    const href = encodeURIComponent(entry.name) + (entry.isDirectory ? '/' : '')
    const escapedDisplayName = escapeHtml(displayName)
    html += `    <li><a href="${href}">${escapedDisplayName}</a></li>\n`
  }

  html += `  </ul>
</body>
</html>`

  return html
}

/**
 * Create a Glimpse server instance.
 * @param {{ rootPath: string }} options
 * @returns {{ app: Hono, start: (opts: { port: number, host: string }) => Promise<import('http').Server> }}
 */
export function createServer({ rootPath }) {
  const absoluteRoot = resolve(rootPath)
  const app = new Hono()

  // Serve Glimpse client assets at /_glimpse/
  app.get('/_glimpse/:file', async (c) => {
    const fileName = c.req.param('file')

    // Only serve known client files
    if (fileName === 'client.js') {
      try {
        const content = await readFile(join(DIST_DIR, 'client.js'))
        return c.body(content, 200, { 'Content-Type': 'text/javascript; charset=utf-8' })
      } catch {
        return c.notFound()
      }
    }

    return c.notFound()
  })

  // Serve static files from the root path
  app.get('/*', async (c) => {
    const urlPath = c.req.path

    // Normalize and resolve the path to prevent traversal attacks
    const normalizedPath = normalize(urlPath).replace(/^\/+/, '')
    const fullPath = join(absoluteRoot, normalizedPath)

    // Ensure the resolved path is within the root directory
    if (!fullPath.startsWith(absoluteRoot)) {
      return c.text('Forbidden', 403)
    }

    try {
      const fileStat = await stat(fullPath)

      if (fileStat.isFile()) {
        const content = await readFile(fullPath)
        const mimeType = getMimeType(fullPath)
        return c.body(content, 200, { 'Content-Type': mimeType })
      }

      if (fileStat.isDirectory()) {
        // Redirect to add trailing slash if missing
        if (!urlPath.endsWith('/')) {
          return c.redirect(`${urlPath}/`, 301)
        }

        // Check for index files in priority order: README.md > index.md > index.html
        const indexFile = await findIndexFile(fullPath)
        if (indexFile) {
          const indexPath = join(fullPath, indexFile)
          const content = await readFile(indexPath)
          const mimeType = getMimeType(indexPath)
          return c.body(content, 200, { 'Content-Type': mimeType })
        }

        // Fall back to directory listing when no index file exists
        const dirEntries = await readdir(fullPath, { withFileTypes: true })
        const entries = dirEntries.map((entry) => ({
          name: entry.name,
          isDirectory: entry.isDirectory(),
        }))

        const html = renderDirectoryListing(urlPath, entries)
        return c.html(html)
      }

      return c.notFound()
    } catch {
      return c.notFound()
    }
  })

  /**
   * Start the HTTP server.
   * @param {{ port: number, host: string }} opts
   * @returns {Promise<import('http').Server>}
   */
  async function start({ port, host }) {
    return new Promise((resolve) => {
      const server = serve(
        {
          fetch: app.fetch,
          port,
          hostname: host,
        },
        (info) => {
          resolve(server)
        }
      )
    })
  }

  return { app, start }
}
