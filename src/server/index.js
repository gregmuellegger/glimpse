import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { readFile, stat, readdir, access } from 'node:fs/promises'
import { join, resolve, normalize, dirname, extname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'
import { timingSafeEqual } from 'node:crypto'
import { WebSocketServer } from 'ws'
import { renderMarkdown, highlightCode } from './markdown.js'
import { createFileWatcher } from './file-watcher.js'
import { ripgrepSearch } from './search.js'
import { createRendererMap } from './renderer.js'

// Default patterns to exclude from file index
const DEFAULT_EXCLUDES = ['.git', 'node_modules', '.env', '.envrc']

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

// Map file extensions to Shiki language identifiers for syntax highlighting
const CODE_EXTENSIONS = {
  '.js': 'javascript',
  '.mjs': 'javascript',
  '.cjs': 'javascript',
  '.jsx': 'javascript',
  '.ts': 'typescript',
  '.tsx': 'typescript',
  '.py': 'python',
  '.sh': 'bash',
  '.bash': 'bash',
  '.zsh': 'bash',
  '.json': 'json',
  '.css': 'css',
  '.yaml': 'yaml',
  '.yml': 'yaml',
  '.rs': 'rust',
  '.go': 'go',
  '.java': 'java',
  '.c': 'c',
  '.h': 'c',
  '.cpp': 'cpp',
  '.hpp': 'cpp',
  '.cc': 'cpp',
}

// Extensions for images that should be displayed in img tags
const IMAGE_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.ico', '.webp', '.bmp', '.tiff', '.svg',
])

// Extensions for video files
const VIDEO_EXTENSIONS = new Set([
  '.mp4', '.webm', '.ogg', '.mov', '.avi',
])

// Extensions for audio files
const AUDIO_EXTENSIONS = new Set([
  '.mp3', '.wav', '.ogg',
])

// Extensions that should be served as-is (binary or plain text, not syntax highlighted)
const PASSTHROUGH_EXTENSIONS = new Set([
  // Fonts
  '.woff', '.woff2', '.ttf', '.otf', '.eot',
  // Archives
  '.zip', '.tar', '.gz', '.rar', '.7z',
  // Binaries
  '.exe', '.dll', '.so', '.dylib', '.bin',
  // Plain text (should be served as plain text, not rendered as HTML)
  '.txt',
])

/**
 * Check if a file extension should be served as-is (passthrough).
 * @param {string} ext
 * @returns {boolean}
 */
function isPassthroughExtension(ext) {
  return PASSTHROUGH_EXTENSIONS.has(ext.toLowerCase())
}

/**
 * Check if a file extension is an image.
 * @param {string} ext
 * @returns {boolean}
 */
function isImageExtension(ext) {
  return IMAGE_EXTENSIONS.has(ext.toLowerCase())
}

/**
 * Check if a file extension is a video.
 * @param {string} ext
 * @returns {boolean}
 */
function isVideoExtension(ext) {
  return VIDEO_EXTENSIONS.has(ext.toLowerCase())
}

/**
 * Check if a file extension is an audio file.
 * @param {string} ext
 * @returns {boolean}
 */
function isAudioExtension(ext) {
  return AUDIO_EXTENSIONS.has(ext.toLowerCase())
}

/**
 * Check if a file extension is a PDF.
 * @param {string} ext
 * @returns {boolean}
 */
function isPdfExtension(ext) {
  return ext.toLowerCase() === '.pdf'
}

/**
 * Get the Shiki language identifier for a file extension.
 * @param {string} ext
 * @returns {string} Language identifier or 'text' for unknown extensions
 */
function getLanguageForExtension(ext) {
  return CODE_EXTENSIONS[ext.toLowerCase()] || 'text'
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
 * Sort directory entries with directories first, then files, both alphabetically.
 * @param {Array<{name: string, isDirectory: boolean}>} entries
 * @returns {Array<{name: string, isDirectory: boolean}>}
 */
function sortDirectoryEntries(entries) {
  return [...entries].sort((a, b) => {
    if (a.isDirectory !== b.isDirectory) {
      return a.isDirectory ? -1 : 1
    }
    return a.name.localeCompare(b.name)
  })
}

/**
 * Render image content for the Glimpse UI.
 * @param {string} rawPath - Path to the raw file via /_glimpse/raw/
 * @param {string} title - Image title
 * @returns {string}
 */
function renderImageContent(rawPath, title) {
  return `<div class="media-viewer image-viewer">
  <img src="${rawPath}" alt="${escapeHtml(title)}" style="max-width: 100%; height: auto;" />
</div>`
}

/**
 * Render video content for the Glimpse UI.
 * @param {string} rawPath - Path to the raw file via /_glimpse/raw/
 * @returns {string}
 */
function renderVideoContent(rawPath) {
  return `<div class="media-viewer video-viewer">
  <video controls style="max-width: 100%; height: auto;">
    <source src="${rawPath}" />
    Your browser does not support the video tag.
  </video>
</div>`
}

/**
 * Render PDF content for the Glimpse UI.
 * Uses browser's built-in PDF viewer via iframe.
 * @param {string} rawPath - Path to the raw file via /_glimpse/raw/
 * @returns {string}
 */
function renderPdfContent(rawPath) {
  // Use browser's built-in PDF viewer by embedding the PDF directly
  // This avoids CORS issues with external PDF.js viewers
  // full-width class makes PDF expand beyond content max-width
  return `<div class="media-viewer pdf-viewer full-width">
  <iframe src="${rawPath}" style="width: 100%; height: 80vh; border: none;"></iframe>
</div>`
}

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
 * Execute a custom renderer command with file content piped to stdin.
 * @param {string} command - The shell command to execute
 * @param {string} input - The file content to pipe to stdin
 * @returns {Promise<{ stdout: string, stderr: string, exitCode: number }>}
 */
function executeRenderer(command, input) {
  return new Promise((resolve) => {
    // Parse command into program and arguments
    const parts = command.split(/\s+/)
    const program = parts[0]
    const args = parts.slice(1)

    const proc = spawn(program, args, {
      shell: false,
      stdio: ['pipe', 'pipe', 'pipe'],
    })

    let stdout = ''
    let stderr = ''

    proc.stdout.on('data', (data) => {
      stdout += data.toString()
    })

    proc.stderr.on('data', (data) => {
      stderr += data.toString()
    })

    proc.on('error', (err) => {
      resolve({ stdout: '', stderr: err.message, exitCode: 1 })
    })

    proc.on('close', (exitCode) => {
      resolve({ stdout, stderr, exitCode: exitCode ?? 0 })
    })

    // Write input to stdin and close it
    proc.stdin.write(input)
    proc.stdin.end()
  })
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
 * Wrap rendered content in an HTML template with necessary scripts.
 * @param {string} title - Page title
 * @param {string} content - Rendered HTML content
 * @returns {string}
 */
function wrapInHtmlTemplate(title, content) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} - Glimpse</title>
  <style>
    /* Default theme (dark) - prevents flash of unstyled content */
    :root {
      --bg-primary: #1f1f28;
      --bg-secondary: #2a2a37;
      --text-primary: #dcd7ba;
      --text-secondary: #c8c093;
      --border-primary: #54546d;
      --sidebar-bg: #16161d;
      --header-bg: #16161d;
    }
    /* Light theme for users who prefer light mode */
    @media (prefers-color-scheme: light) {
      :root {
        --bg-primary: #ffffff;
        --bg-secondary: #f6f8fa;
        --text-primary: #1f2328;
        --text-secondary: #656d76;
        --border-primary: #d0d7de;
        --sidebar-bg: #f6f8fa;
        --header-bg: #f6f8fa;
      }
    }
  </style>
  <link rel="stylesheet" href="/_glimpse/client.css">
  <style>
    /* Content-specific styles */
    .glimpse-content {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      line-height: 1.6;
      max-width: var(--content-max-width, 800px);
      margin: 0 auto;
      color: var(--text-primary);
    }
    /* Full-width content (PDFs, etc) fills available space */
    .glimpse-content:has(.full-width) {
      max-width: none;
    }
    .full-width {
      margin: -24px;
      width: calc(100% + 48px);
    }
    .full-width iframe {
      height: calc(100vh - 97px); /* viewport minus header and margins */
    }
    .glimpse-content pre { overflow-x: auto; }
    .glimpse-content code { font-family: 'SF Mono', Consolas, 'Liberation Mono', Menlo, monospace; }
    .glimpse-content a { color: var(--accent-primary); }
    .glimpse-content a.wikilink-broken { color: #cc0000; text-decoration: line-through; }
    .glimpse-content img { max-width: 100%; }
    .glimpse-content table { border-collapse: collapse; }
    .glimpse-content th, .glimpse-content td { border: 1px solid var(--border-primary); padding: 8px; text-align: left; }
    .glimpse-content th { background-color: var(--bg-secondary); }
    .glimpse-content blockquote { border-left: 4px solid var(--border-primary); margin: 0; padding-left: 1rem; color: var(--text-secondary); }
  </style>
</head>
<body>
  <div id="app"></div>
  <div id="glimpse-content" style="display:none;">
    ${content}
  </div>
  <script type="module" src="/_glimpse/client.js"></script>
  <script type="module">
    // Move content into the app once Glimpse loads
    const waitForGlimpse = setInterval(() => {
      const appContent = document.querySelector('.app-content');
      const hiddenContent = document.getElementById('glimpse-content');
      if (appContent && hiddenContent) {
        clearInterval(waitForGlimpse);
        const wrapper = document.createElement('div');
        wrapper.className = 'glimpse-content';
        wrapper.innerHTML = hiddenContent.innerHTML;
        appContent.innerHTML = '';
        appContent.appendChild(wrapper);
        hiddenContent.remove();

        // Initialize mermaid diagrams
        initDiagrams();
      }
    }, 50);

    function getMermaidTheme() {
      const themeType = document.documentElement.getAttribute('data-theme-type');
      return themeType === 'dark' ? 'dark' : 'default';
    }

    async function initDiagrams() {
      // Initialize mermaid diagrams
      const mermaidBlocks = document.querySelectorAll('pre.mermaid');
      if (mermaidBlocks.length > 0) {
        const mermaid = await import('https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.esm.min.mjs');
        mermaid.default.initialize({ startOnLoad: false, theme: getMermaidTheme() });

        mermaidBlocks.forEach(async (block, index) => {
          const code = block.textContent;
          const id = 'mermaid-' + index;
          try {
            const { svg } = await mermaid.default.render(id, code);
            block.outerHTML = svg;
          } catch (e) {
            console.error('Mermaid error:', e);
            block.innerHTML = '<pre style="color: red;">Error rendering mermaid diagram: ' + e.message + '</pre>';
          }
        });
      }

      // Initialize Graphviz diagrams
      const graphvizBlocks = document.querySelectorAll('pre.graphviz');
      if (graphvizBlocks.length > 0) {
        const { instance } = await import('https://cdn.jsdelivr.net/npm/@viz-js/viz@3/lib/viz-standalone.mjs');
        const viz = await instance();

        graphvizBlocks.forEach((block) => {
          const code = block.textContent;
          try {
            const svg = viz.renderSVGElement(code);
            block.replaceWith(svg);
          } catch (e) {
            console.error('Graphviz error:', e);
            block.innerHTML = '<pre style="color: red;">Error rendering graphviz diagram: ' + e.message + '</pre>';
          }
        });
      }
    }
  </script>
</body>
</html>`
}

/**
 * Generate HTML for directory listing content (without full page wrapper).
 * @param {string} urlPath - The URL path being viewed
 * @param {Array<{name: string, isDirectory: boolean}>} entries
 * @returns {string}
 */
function renderDirectoryListingContent(urlPath, entries) {
  const isRoot = urlPath === '/' || urlPath === ''
  const escapedPath = escapeHtml(urlPath || '/')

  let html = `<h1>Index of ${escapedPath}</h1>\n<ul>\n`

  // Add parent directory link if not at root
  if (!isRoot) {
    html += `  <li><a href="..">..</a></li>\n`
  }

  const sorted = sortDirectoryEntries(entries)

  for (const entry of sorted) {
    const displayName = entry.isDirectory ? `${entry.name}/` : entry.name
    // URL-encode the href for proper linking, HTML-escape the display text
    const href = encodeURIComponent(entry.name) + (entry.isDirectory ? '/' : '')
    const escapedDisplayName = escapeHtml(displayName)
    html += `  <li><a href="${href}">${escapedDisplayName}</a></li>\n`
  }

  html += `</ul>`

  return html
}

/**
 * Generate HTML for directory listing (wrapped in Glimpse UI).
 * @param {string} urlPath - The URL path being viewed
 * @param {Array<{name: string, isDirectory: boolean}>} entries
 * @returns {string}
 */
function renderDirectoryListing(urlPath, entries) {
  const escapedPath = escapeHtml(urlPath || '/')
  const content = renderDirectoryListingContent(urlPath, entries)
  return wrapInHtmlTemplate(`Index of ${escapedPath}`, content)
}

/**
 * Check if a path segment matches any exclude pattern.
 * @param {string} segment - Path segment to check
 * @param {string[]} excludePatterns - Patterns to exclude
 * @returns {boolean}
 */
function matchesExcludePattern(segment, excludePatterns) {
  for (const pattern of excludePatterns) {
    // Exact match
    if (segment === pattern) return true
    // Match .env prefix (e.g., .env.local, .env.production)
    if (pattern === '.env' && segment.startsWith('.env')) return true
  }
  return false
}

/**
 * Recursively collect all files in a directory, respecting exclude patterns.
 * @param {string} dirPath - Absolute path to the directory
 * @param {string} basePath - Base path for relative paths
 * @param {string[]} excludePatterns - Patterns to exclude
 * @returns {Promise<string[]>} - Array of relative file paths
 */
async function collectFiles(dirPath, basePath, excludePatterns) {
  const files = []

  try {
    const entries = await readdir(dirPath, { withFileTypes: true })

    for (const entry of entries) {
      // Skip excluded patterns
      if (matchesExcludePattern(entry.name, excludePatterns)) {
        continue
      }

      const fullPath = join(dirPath, entry.name)
      const relativePath = relative(basePath, fullPath)

      if (entry.isDirectory()) {
        // Recursively collect files from subdirectory
        const subFiles = await collectFiles(fullPath, basePath, excludePatterns)
        files.push(...subFiles)
      } else if (entry.isFile()) {
        files.push(relativePath)
      }
    }
  } catch {
    // Directory not accessible, return empty
  }

  return files
}

/**
 * Create basic auth middleware.
 * Uses timing-safe comparison to prevent timing attacks.
 * @param {string} credentials - "username:password" format
 * @returns {(c: any, next: () => Promise<void>) => Promise<Response|void>}
 */
function createBasicAuthMiddleware(credentials) {
  const expectedBuffer = Buffer.from(Buffer.from(credentials).toString('base64'))

  return async (c, next) => {
    const authHeader = c.req.header('authorization')

    if (!authHeader || !authHeader.startsWith('Basic ')) {
      return c.text('Unauthorized', 401, {
        'WWW-Authenticate': 'Basic realm="Glimpse"',
      })
    }

    const providedCredentials = authHeader.slice(6) // Remove "Basic " prefix
    const providedBuffer = Buffer.from(providedCredentials)

    // Use timing-safe comparison to prevent timing attacks
    const isLengthEqual = providedBuffer.length === expectedBuffer.length
    const isContentEqual = isLengthEqual && timingSafeEqual(providedBuffer, expectedBuffer)

    if (!isContentEqual) {
      return c.text('Unauthorized', 401, {
        'WWW-Authenticate': 'Basic realm="Glimpse"',
      })
    }

    await next()
  }
}

/**
 * Create a Glimpse server instance.
 * @param {{ rootPath: string, excludePatterns?: string[], basicAuth?: string, renderers?: string[] }} options
 * @returns {{ app: Hono, start: (opts: { port: number, host: string }) => Promise<import('http').Server> }}
 */
export function createServer({ rootPath, excludePatterns = [], basicAuth, renderers = [] }) {
  const absoluteRoot = resolve(rootPath)
  const app = new Hono()

  // Combine default and custom exclude patterns
  const allExcludePatterns = [...DEFAULT_EXCLUDES, ...excludePatterns]

  // Create renderer map from specs
  const rendererMap = createRendererMap(renderers)

  // Apply basic auth middleware if configured
  if (basicAuth) {
    app.use('*', createBasicAuthMiddleware(basicAuth))
  }

  // File index API endpoint
  app.get('/_glimpse/api/files', async (c) => {
    const files = await collectFiles(absoluteRoot, absoluteRoot, allExcludePatterns)
    // Sort alphabetically
    files.sort((a, b) => a.localeCompare(b))
    return c.json(files)
  })

  // Search API endpoint
  app.get('/_glimpse/api/search', async (c) => {
    const query = c.req.query('q')

    if (!query) {
      return c.json({ error: 'Query parameter q is required' }, 400)
    }

    // Limit query length to prevent abuse
    const MAX_QUERY_LENGTH = 1000
    if (query.length > MAX_QUERY_LENGTH) {
      return c.json({ error: `Query too long (max ${MAX_QUERY_LENGTH} characters)` }, 400)
    }

    try {
      const results = await ripgrepSearch(query, absoluteRoot, allExcludePatterns)
      return c.json(results)
    } catch (err) {
      return c.json({ error: err.message }, 500)
    }
  })

  // Content API endpoint - returns content metadata in JSON format
  app.get('/_glimpse/api/content', async (c) => {
    const pathParam = c.req.query('path')

    if (!pathParam) {
      return c.json({
        contentType: 'error',
        message: 'Query parameter path is required',
        status: 400,
      }, 400)
    }

    // Normalize path (allow with or without leading slash)
    const normalizedPath = normalize(pathParam).replace(/^\/+/, '')
    const fullPath = join(absoluteRoot, normalizedPath)

    // Ensure the resolved path is within the root directory
    if (!fullPath.startsWith(absoluteRoot)) {
      return c.json({
        contentType: 'error',
        message: 'Forbidden',
        status: 403,
      }, 403)
    }

    try {
      const fileStat = await stat(fullPath)

      if (fileStat.isFile()) {
        const ext = extname(fullPath).toLowerCase()
        const title = normalizedPath || 'Glimpse'

        // Markdown files
        if (ext === '.md') {
          const rawContent = await readFile(fullPath, 'utf-8')
          const html = await renderMarkdown(rawContent, {
            currentFilePath: fullPath,
            rootPath: absoluteRoot,
          })
          return c.json({
            contentType: 'markdown',
            html,
            title,
          })
        }

        // HTML files
        if (ext === '.html' || ext === '.htm') {
          const content = await readFile(fullPath, 'utf-8')
          return c.json({
            contentType: 'html',
            content,
          })
        }

        // Image files
        if (isImageExtension(ext)) {
          return c.json({
            contentType: 'image',
            src: `/_glimpse/raw/${normalizedPath}`,
          })
        }

        // Video files
        if (isVideoExtension(ext)) {
          return c.json({
            contentType: 'video',
            src: `/_glimpse/raw/${normalizedPath}`,
          })
        }

        // PDF files
        if (isPdfExtension(ext)) {
          return c.json({
            contentType: 'pdf',
            src: `/_glimpse/raw/${normalizedPath}`,
          })
        }

        // Audio files
        if (isAudioExtension(ext)) {
          return c.json({
            contentType: 'audio',
            src: `/_glimpse/raw/${normalizedPath}`,
          })
        }

        // All other files (code/text)
        const content = await readFile(fullPath, 'utf-8')
        const language = getLanguageForExtension(ext)
        return c.json({
          contentType: 'code',
          content,
          language,
        })
      }

      if (fileStat.isDirectory()) {
        // Read directory entries
        const dirEntries = await readdir(fullPath, { withFileTypes: true })
        const entries = dirEntries.map((entry) => ({
          name: entry.name,
          isDirectory: entry.isDirectory(),
        }))

        const sorted = sortDirectoryEntries(entries)

        // Format file names (directories get trailing slash)
        const files = sorted.map((entry) =>
          entry.isDirectory ? `${entry.name}/` : entry.name
        )

        // Check for README.md
        let readme = null
        const readmePath = join(fullPath, 'README.md')
        try {
          const readmeStat = await stat(readmePath)
          if (readmeStat.isFile()) {
            const rawReadme = await readFile(readmePath, 'utf-8')
            readme = await renderMarkdown(rawReadme, {
              currentFilePath: readmePath,
              rootPath: absoluteRoot,
            })
          }
        } catch {
          // No README.md found
        }

        return c.json({
          contentType: 'directory',
          files,
          readme,
        })
      }

      return c.json({
        contentType: 'error',
        message: 'File not found',
        status: 404,
      }, 404)
    } catch {
      return c.json({
        contentType: 'error',
        message: 'File not found',
        status: 404,
      }, 404)
    }
  })

  // Serve raw files at /_glimpse/raw/* (used for media files embedded in templates)
  app.get('/_glimpse/raw/*', async (c) => {
    const rawPath = c.req.path.replace('/_glimpse/raw/', '')
    const normalizedPath = normalize(rawPath).replace(/^\/+/, '')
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
      return c.notFound()
    } catch {
      return c.notFound()
    }
  })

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

    if (fileName === 'client.css') {
      try {
        const content = await readFile(join(DIST_DIR, 'client.css'))
        return c.body(content, 200, { 'Content-Type': 'text/css; charset=utf-8' })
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
        const ext = extname(fullPath).toLowerCase()

        // Check for custom renderer for this file extension
        const renderer = rendererMap.get(ext)
        if (renderer) {
          const rawContent = await readFile(fullPath, 'utf-8')
          const result = await executeRenderer(renderer.command, rawContent)

          if (result.exitCode !== 0) {
            return c.text(`Renderer failed: ${result.stderr}`, 500)
          }

          const title = normalizedPath || 'Glimpse'

          // Handle different output types
          switch (renderer.outputType) {
            case 'svg': {
              // Embed SVG directly in the page
              const content = `<div class="rendered-content svg-content">${result.stdout}</div>`
              const html = wrapInHtmlTemplate(title, content)
              return c.html(html)
            }
            case 'html': {
              // Embed HTML content in the page template
              const content = `<div class="rendered-content html-content">${result.stdout}</div>`
              const html = wrapInHtmlTemplate(title, content)
              return c.html(html)
            }
            case 'image': {
              // Return as image (base64 data URL would be better, but for now return raw)
              return c.body(Buffer.from(result.stdout), 200, { 'Content-Type': 'image/png' })
            }
            case 'markdown': {
              // Render the output as markdown
              const renderedContent = await renderMarkdown(result.stdout, {
                currentFilePath: fullPath,
                rootPath: absoluteRoot,
              })
              const html = wrapInHtmlTemplate(title, renderedContent)
              return c.html(html)
            }
            case 'text':
            default: {
              // Syntax highlight as plain text
              const highlightedCode = await highlightCode(result.stdout, 'text')
              const html = wrapInHtmlTemplate(title, highlightedCode)
              return c.html(html)
            }
          }
        }

        // Render markdown files to HTML
        if (ext === '.md') {
          const rawContent = await readFile(fullPath, 'utf-8')
          const renderedContent = await renderMarkdown(rawContent, {
            currentFilePath: fullPath,
            rootPath: absoluteRoot,
          })
          const title = normalizedPath || 'Glimpse'
          const html = wrapInHtmlTemplate(title, renderedContent)
          return c.html(html)
        }

        // Serve HTML files as-is (no template wrapping)
        if (ext === '.html' || ext === '.htm') {
          const content = await readFile(fullPath)
          return c.body(content, 200, { 'Content-Type': 'text/html; charset=utf-8' })
        }

        // Render image files in Glimpse UI
        if (isImageExtension(ext)) {
          const rawPath = `/_glimpse/raw/${normalizedPath}`
          const content = renderImageContent(rawPath, normalizedPath)
          const title = normalizedPath || 'Glimpse'
          const html = wrapInHtmlTemplate(title, content)
          return c.html(html)
        }

        // Render video files in Glimpse UI
        if (isVideoExtension(ext)) {
          const rawPath = `/_glimpse/raw/${normalizedPath}`
          const content = renderVideoContent(rawPath)
          const title = normalizedPath || 'Glimpse'
          const html = wrapInHtmlTemplate(title, content)
          return c.html(html)
        }

        // Render PDF files in Glimpse UI
        if (isPdfExtension(ext)) {
          const rawPath = `/_glimpse/raw/${normalizedPath}`
          const content = renderPdfContent(rawPath)
          const title = normalizedPath || 'Glimpse'
          const html = wrapInHtmlTemplate(title, content)
          return c.html(html)
        }

        // Serve passthrough files (binary, plain text) with their MIME type
        if (isPassthroughExtension(ext)) {
          const content = await readFile(fullPath)
          const mimeType = getMimeType(fullPath)
          return c.body(content, 200, { 'Content-Type': mimeType })
        }

        // All other files (text/code) get syntax highlighting
        const rawContent = await readFile(fullPath, 'utf-8')
        const lang = getLanguageForExtension(ext)
        const highlightedCode = await highlightCode(rawContent, lang)
        const title = normalizedPath || 'Glimpse'
        const html = wrapInHtmlTemplate(title, highlightedCode)
        return c.html(html)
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
          const indexExt = extname(indexPath).toLowerCase()

          // Render markdown index files to HTML
          if (indexExt === '.md') {
            const rawContent = await readFile(indexPath, 'utf-8')
            const renderedContent = await renderMarkdown(rawContent, {
              currentFilePath: indexPath,
              rootPath: absoluteRoot,
            })
            const title = urlPath || 'Glimpse'
            const html = wrapInHtmlTemplate(title, renderedContent)
            return c.html(html)
          }

          // Serve HTML index files as-is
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
   * Start the HTTP server with WebSocket and file watcher.
   * @param {{ port: number, host: string }} opts
   * @returns {Promise<import('http').Server>}
   */
  async function start({ port, host }) {
    return new Promise((resolvePromise) => {
      const server = serve(
        {
          fetch: app.fetch,
          port,
          hostname: host,
        },
        (info) => {
          // Set up WebSocket server on the same HTTP server
          const wss = new WebSocketServer({
            server,
            path: '/_glimpse/ws',
          })

          // Track connected clients
          const clients = new Set()

          wss.on('connection', (ws) => {
            clients.add(ws)

            ws.on('close', () => {
              clients.delete(ws)
            })

            ws.on('error', () => {
              clients.delete(ws)
            })
          })

          // Broadcast message to all connected clients
          function broadcast(message) {
            const data = JSON.stringify(message)
            for (const client of clients) {
              if (client.readyState === 1) {
                // WebSocket.OPEN
                client.send(data)
              }
            }
          }

          // Start file watcher
          const fileWatcher = createFileWatcher({
            rootPath: absoluteRoot,
            excludePatterns: allExcludePatterns,
            onFileChange: (event) => {
              broadcast(event)
            },
          })

          // Extend server.close to also close WebSocket and file watcher
          const originalClose = server.close.bind(server)
          server.close = async function (callback) {
            await fileWatcher.close()
            wss.close()
            return originalClose(callback)
          }

          resolvePromise(server)
        }
      )
    })
  }

  return { app, start }
}
