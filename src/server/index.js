import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { readFile, stat } from 'node:fs/promises'
import { join, resolve, normalize } from 'node:path'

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

/**
 * Create a Glimpse server instance.
 * @param {{ rootPath: string }} options
 * @returns {{ app: Hono, start: (opts: { port: number, host: string }) => Promise<import('http').Server> }}
 */
export function createServer({ rootPath }) {
  const absoluteRoot = resolve(rootPath)
  const app = new Hono()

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

      // Will handle directories in a later task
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
