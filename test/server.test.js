import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createServer } from '../src/server/index.js'
import { mkdir, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

describe('createServer', () => {
  let testDir
  let server

  beforeEach(async () => {
    // Create a unique temp directory for each test
    testDir = join(tmpdir(), `glimpse-test-${Date.now()}-${Math.random().toString(36).slice(2)}`)
    await mkdir(testDir, { recursive: true })
  })

  afterEach(async () => {
    // Clean up server if running
    if (server) {
      server.close()
      server = null
    }
    // Clean up temp directory
    await rm(testDir, { recursive: true, force: true })
  })

  it('creates an app with the given root path', () => {
    const { app } = createServer({ rootPath: testDir })
    expect(app).toBeDefined()
    expect(typeof app.fetch).toBe('function')
  })

  it('starts server on specified port and host', async () => {
    const { app, start } = createServer({ rootPath: testDir })

    server = await start({ port: 0, host: '127.0.0.1' })

    // Port 0 means OS assigns an available port
    const address = server.address()
    expect(address.port).toBeGreaterThan(0)
    expect(address.address).toBe('127.0.0.1')
  })

  describe('static file serving', () => {
    it('serves a text file with correct content and content-type', async () => {
      await writeFile(join(testDir, 'hello.txt'), 'Hello, World!')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/hello.txt`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/plain/)
      expect(await response.text()).toBe('Hello, World!')
    })

    it('serves an HTML file with correct content-type', async () => {
      await writeFile(join(testDir, 'page.html'), '<h1>Test</h1>')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/page.html`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/html/)
      expect(await response.text()).toBe('<h1>Test</h1>')
    })

    it('serves files from subdirectories', async () => {
      await mkdir(join(testDir, 'subdir'), { recursive: true })
      await writeFile(join(testDir, 'subdir', 'nested.txt'), 'Nested content')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/subdir/nested.txt`)

      expect(response.status).toBe(200)
      expect(await response.text()).toBe('Nested content')
    })

    it('returns 404 for non-existent files', async () => {
      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/nonexistent.txt`)

      expect(response.status).toBe(404)
    })

    it('prevents path traversal attacks', async () => {
      // Create a file outside the root directory
      const outsideFile = join(tmpdir(), 'outside-glimpse-test.txt')
      await writeFile(outsideFile, 'Secret content')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      // Try to access file outside root via path traversal
      const response = await fetch(`http://127.0.0.1:${port}/../outside-glimpse-test.txt`)

      // Should either 404 or 400, but NOT return the content
      expect(response.status).toBeGreaterThanOrEqual(400)
      const text = await response.text()
      expect(text).not.toBe('Secret content')

      // Clean up
      await rm(outsideFile, { force: true })
    })
  })

  describe('directory listing', () => {
    it('returns HTML directory listing for a directory', async () => {
      await writeFile(join(testDir, 'file1.txt'), 'content1')
      await writeFile(join(testDir, 'file2.md'), 'content2')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/html/)

      const html = await response.text()
      expect(html).toContain('<ul>')
      expect(html).toContain('file1.txt')
      expect(html).toContain('file2.md')
    })

    it('lists subdirectories with trailing slash', async () => {
      await mkdir(join(testDir, 'subdir'), { recursive: true })

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/`)

      const html = await response.text()
      expect(html).toContain('subdir/')
      expect(html).toContain('href="subdir/"')
    })

    it('shows directory listing for subdirectory', async () => {
      await mkdir(join(testDir, 'subdir'), { recursive: true })
      await writeFile(join(testDir, 'subdir', 'inner.txt'), 'inner content')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/subdir/`)

      expect(response.status).toBe(200)
      const html = await response.text()
      expect(html).toContain('inner.txt')
    })

    it('shows parent directory link for subdirectories', async () => {
      await mkdir(join(testDir, 'subdir'), { recursive: true })

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/subdir/`)

      const html = await response.text()
      expect(html).toContain('..')
      expect(html).toContain('href=".."')
    })

    it('does not show parent link at root', async () => {
      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/`)

      const html = await response.text()
      expect(html).not.toContain('href=".."')
    })

    it('escapes HTML special characters in filenames', async () => {
      // Use characters that need escaping in HTML: & and "
      const maliciousFilename = 'file&name"test.txt'
      await writeFile(join(testDir, maliciousFilename), 'content')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/`)

      const html = await response.text()
      // Should contain properly escaped ampersand and quote
      expect(html).toContain('file&amp;name&quot;test.txt')
    })

    it('escapes HTML in directory names to prevent XSS', async () => {
      const maliciousDir = '<img src=x onerror=alert(1)>'
      await mkdir(join(testDir, maliciousDir), { recursive: true })

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/`)

      const html = await response.text()
      // Should NOT contain unescaped img tag
      expect(html).not.toContain('<img src=x onerror=alert(1)>')
      // Should contain escaped version
      expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
    })

    it('escapes HTML in path displayed in title and heading', async () => {
      const maliciousDir = 'dir<b>bold</b>'
      await mkdir(join(testDir, maliciousDir), { recursive: true })

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      // The URL path will contain the unescaped characters (as they appear in the filesystem)
      const response = await fetch(`http://127.0.0.1:${port}/${maliciousDir}/`)

      const html = await response.text()
      // The path should be escaped in both title and h1
      expect(html).not.toContain('<title>Index of /dir<b>bold</b>/</title>')
      expect(html).not.toContain('<h1>Index of /dir<b>bold</b>/</h1>')
      // Should contain escaped version in title and heading
      expect(html).toContain('dir&lt;b&gt;bold&lt;/b&gt;')
    })

    it('redirects directory without trailing slash to add slash', async () => {
      await mkdir(join(testDir, 'subdir'), { recursive: true })

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/subdir`, { redirect: 'manual' })

      expect(response.status).toBe(301)
      expect(response.headers.get('location')).toBe('/subdir/')
    })
  })

  describe('directory index file priority', () => {
    // Note: With content negotiation, browsers get SPA shell and content is fetched via API.
    // These tests verify that the content API returns correct index file content.

    it('renders README.md to HTML via content API when directory contains README.md', async () => {
      await writeFile(join(testDir, 'README.md'), '# Hello from README')
      await writeFile(join(testDir, 'index.md'), '# Hello from index.md')
      await writeFile(join(testDir, 'index.html'), '<h1>Hello from index.html</h1>')
      await writeFile(join(testDir, 'other.txt'), 'other content')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/`)

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.contentType).toBe('directory')
      expect(data.readme).toContain('<h1>Hello from README</h1>')
    })

    it('renders index.md to HTML via content API when directory has no README.md but has index.md', async () => {
      await writeFile(join(testDir, 'index.md'), '# Hello from index.md')
      await writeFile(join(testDir, 'index.html'), '<h1>Hello from index.html</h1>')
      await writeFile(join(testDir, 'other.txt'), 'other content')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      // Content API returns directory listing, not the index file content directly
      // The client decides which file to render based on directory contents
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/`)

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.contentType).toBe('directory')
      expect(data.files).toContain('index.md')
    })

    it('lists index.html in directory via content API when present', async () => {
      await writeFile(join(testDir, 'index.html'), '<h1>Hello from index.html</h1>')
      await writeFile(join(testDir, 'other.txt'), 'other content')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/`)

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.contentType).toBe('directory')
      expect(data.files).toContain('index.html')
    })

    it('shows directory listing when no index files exist', async () => {
      await writeFile(join(testDir, 'file1.txt'), 'content1')
      await writeFile(join(testDir, 'file2.txt'), 'content2')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/html/)

      const html = await response.text()
      expect(html).toContain('<ul>')
      expect(html).toContain('file1.txt')
      expect(html).toContain('file2.txt')
    })

    it('lists markdown index files in subdirectories via content API', async () => {
      await mkdir(join(testDir, 'subdir'), { recursive: true })
      await writeFile(join(testDir, 'subdir', 'index.md'), '# Subdir index')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/subdir/`)

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.contentType).toBe('directory')
      expect(data.files).toContain('index.md')
    })
  })

  describe('client bundle serving at /_glimpse/', () => {
    it('serves client bundle at /_glimpse/client.js', async () => {
      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/client.js`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/javascript/)
    })

    it('does not conflict with user files starting with _glimpse', async () => {
      // Create a user file that could conflict
      await mkdir(join(testDir, '_glimpse'), { recursive: true })
      await writeFile(join(testDir, '_glimpse', 'user-file.txt'), 'user content')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port

      // Client bundle should still be served
      const clientResponse = await fetch(`http://127.0.0.1:${port}/_glimpse/client.js`)
      expect(clientResponse.status).toBe(200)
      expect(clientResponse.headers.get('content-type')).toMatch(/javascript/)

      // User files in _glimpse should be inaccessible (glimpse routes take precedence)
      const userResponse = await fetch(`http://127.0.0.1:${port}/_glimpse/user-file.txt`)
      expect(userResponse.status).toBe(404)
    })
  })

  describe('markdown rendering', () => {
    // Note: With content negotiation, rendering is done via the content API.
    // These tests verify content API markdown rendering works correctly.

    it('renders markdown files to HTML via content API', async () => {
      await writeFile(join(testDir, 'test.md'), '# Hello World\n\nThis is a paragraph.')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/test.md`)

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.contentType).toBe('markdown')
      expect(data.html).toContain('<h1>Hello World</h1>')
      expect(data.html).toContain('<p>This is a paragraph.</p>')
    })

    it('syntax highlights code blocks in markdown via content API', async () => {
      await writeFile(join(testDir, 'code.md'), '```javascript\nconst x = 1;\n```')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/code.md`)

      const data = await response.json()
      expect(data.contentType).toBe('markdown')
      expect(data.html).toContain('shiki')
      expect(data.html).toContain('<span')
    })

    it('preserves mermaid code blocks for client-side rendering', async () => {
      await writeFile(join(testDir, 'diagram.md'), '# Diagrams\n\n```mermaid\ngraph TD\nA --> B\n```')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/diagram.md`)

      const data = await response.json()
      expect(data.contentType).toBe('markdown')
      // Mermaid blocks should be preserved for client-side rendering
      expect(data.html).toContain('mermaid')
    })

    it('includes inline theme styles to prevent flickering in SPA shell', async () => {
      await writeFile(join(testDir, 'test.md'), '# Test')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      // Browser request gets SPA shell
      const response = await fetch(`http://127.0.0.1:${port}/test.md`, {
        headers: { Accept: 'text/html' },
      })

      const html = await response.text()
      // Should have inline style with prefers-color-scheme for anti-flicker
      expect(html).toContain('prefers-color-scheme')
      // Should set --bg-primary before any JS runs
      expect(html).toContain('--bg-primary')
    })

    it('renders README.md in directory via content API', async () => {
      await writeFile(join(testDir, 'README.md'), '# Project Title\n\nWelcome!')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/`)

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.contentType).toBe('directory')
      expect(data.readme).toContain('<h1>Project Title</h1>')
    })

    it('serves HTML files as-is without template wrapping', async () => {
      await writeFile(join(testDir, 'page.html'), '<h1>Raw HTML</h1>')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/page.html`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/html/)
      expect(await response.text()).toBe('<h1>Raw HTML</h1>')
    })
  })

  describe('code file rendering', () => {
    // Note: With content negotiation, code files are served via content API.
    // Without Accept: text/html, raw files are returned.

    it('returns raw JavaScript content with content negotiation (curl-like request)', async () => {
      await writeFile(join(testDir, 'script.js'), 'const x = 1;\nfunction hello() { return "world"; }')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/script.js`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/javascript/)

      const content = await response.text()
      expect(content).toBe('const x = 1;\nfunction hello() { return "world"; }')
    })

    it('provides code content via content API', async () => {
      await writeFile(join(testDir, 'script.js'), 'const x = 1;')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/script.js`)

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.contentType).toBe('code')
      expect(data.content).toBe('const x = 1;')
      expect(data.language).toBe('javascript')
    })

    it('returns raw Python content with content negotiation', async () => {
      await writeFile(join(testDir, 'script.py'), 'def hello():\n    print("world")')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/script.py`)

      expect(response.status).toBe(200)
      expect(await response.text()).toBe('def hello():\n    print("world")')
    })

    it('provides TypeScript content via content API', async () => {
      await writeFile(join(testDir, 'app.ts'), 'const x: number = 1;')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/app.ts`)

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.contentType).toBe('code')
      expect(data.language).toBe('typescript')
    })

    it('returns raw content for files with unknown extensions', async () => {
      await writeFile(join(testDir, 'config.xyz'), 'some config content')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/config.xyz`)

      expect(response.status).toBe(200)
      expect(await response.text()).toBe('some config content')
    })
  })

  describe('search API endpoint', () => {
    it('returns matches for a query found in files', async () => {
      await writeFile(join(testDir, 'test.txt'), 'Hello World\nThis is a test')
      await writeFile(join(testDir, 'other.md'), 'Some other content')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/search?q=Hello`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/application\/json/)

      const results = await response.json()
      expect(Array.isArray(results)).toBe(true)
      expect(results.length).toBeGreaterThan(0)
      expect(results[0]).toHaveProperty('path')
      expect(results[0]).toHaveProperty('line')
      expect(results[0]).toHaveProperty('content')
      expect(results[0].path).toBe('test.txt')
      expect(results[0].content).toContain('Hello')
    })

    it('returns empty array when no matches found', async () => {
      await writeFile(join(testDir, 'test.txt'), 'Hello World')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/search?q=notfound`)

      expect(response.status).toBe(200)
      const results = await response.json()
      expect(results).toEqual([])
    })

    it('returns 400 when query is missing', async () => {
      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/search`)

      expect(response.status).toBe(400)
    })

    it('returns 400 when query is empty', async () => {
      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/search?q=`)

      expect(response.status).toBe(400)
    })

    it('searches in subdirectories', async () => {
      await mkdir(join(testDir, 'subdir'), { recursive: true })
      await writeFile(join(testDir, 'subdir', 'nested.txt'), 'findme in nested file')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/search?q=findme`)

      const results = await response.json()
      expect(results.length).toBe(1)
      expect(results[0].path).toBe('subdir/nested.txt')
    })

    it('excludes files matching exclude patterns', async () => {
      await mkdir(join(testDir, 'node_modules'), { recursive: true })
      await writeFile(join(testDir, 'node_modules', 'package.js'), 'findme in node_modules')
      await writeFile(join(testDir, 'src.js'), 'findme in src')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/search?q=findme`)

      const results = await response.json()
      // Should only find src.js, not node_modules/package.js
      expect(results.length).toBe(1)
      expect(results[0].path).toBe('src.js')
    })

    it('returns correct line numbers', async () => {
      await writeFile(join(testDir, 'lines.txt'), 'line1\nline2\nfindme here\nline4')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/search?q=findme`)

      const results = await response.json()
      expect(results.length).toBe(1)
      expect(results[0].line).toBe(3)
    })

    it('finds multiple matches in the same file', async () => {
      await writeFile(join(testDir, 'multi.txt'), 'uniqueterm here\nno other text\nuniqueterm again')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/search?q=uniqueterm`)

      const results = await response.json()
      expect(results.length).toBe(2)
      expect(results[0].line).toBe(1)
      expect(results[1].line).toBe(3)
    })
  })

  describe('media file rendering', () => {
    // Note: With content negotiation, media files are served via content API.
    // Direct requests without Accept: text/html return raw files.

    it('returns raw image content with content negotiation (curl-like request)', async () => {
      const pngData = Buffer.from([
        0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D,
        0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
        0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4, 0x89, 0x00, 0x00, 0x00,
        0x0A, 0x49, 0x44, 0x41, 0x54, 0x08, 0xD7, 0x63, 0x00, 0x01, 0x00, 0x00,
        0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00, 0x00, 0x00, 0x00, 0x49,
        0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82,
      ])
      await writeFile(join(testDir, 'image.png'), pngData)

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/image.png`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/image\/png/)

      const buffer = await response.arrayBuffer()
      expect(Buffer.from(buffer)).toEqual(pngData)
    })

    it('provides image src URL via content API', async () => {
      const pngData = Buffer.from([0x89, 0x50, 0x4E, 0x47])
      await writeFile(join(testDir, 'image.png'), pngData)

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/image.png`)

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.contentType).toBe('image')
      expect(data.src).toBe('/_glimpse/raw/image.png')
    })

    it('returns raw video content with content negotiation', async () => {
      const mp4Data = Buffer.from('fake mp4 content')
      await writeFile(join(testDir, 'video.mp4'), mp4Data)

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/video.mp4`)

      expect(response.status).toBe(200)
      // mp4 doesn't have a MIME type in our map, so it returns octet-stream
      const buffer = await response.arrayBuffer()
      expect(Buffer.from(buffer)).toEqual(mp4Data)
    })

    it('provides video src URL via content API', async () => {
      const mp4Data = Buffer.from('fake mp4 content')
      await writeFile(join(testDir, 'video.mp4'), mp4Data)

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/video.mp4`)

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.contentType).toBe('video')
      expect(data.src).toBe('/_glimpse/raw/video.mp4')
    })

    it('returns raw PDF content with content negotiation', async () => {
      const pdfData = Buffer.from('%PDF-1.4 fake content')
      await writeFile(join(testDir, 'document.pdf'), pdfData)

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/document.pdf`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/application\/pdf/)
    })

    it('provides PDF src URL via content API', async () => {
      const pdfData = Buffer.from('%PDF-1.4 fake content')
      await writeFile(join(testDir, 'document.pdf'), pdfData)

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/document.pdf`)

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.contentType).toBe('pdf')
      expect(data.src).toBe('/_glimpse/raw/document.pdf')
    })

    it('serves raw files at /_glimpse/raw/ path', async () => {
      const pngData = Buffer.from([
        0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D,
        0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
        0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4, 0x89, 0x00, 0x00, 0x00,
        0x0A, 0x49, 0x44, 0x41, 0x54, 0x08, 0xD7, 0x63, 0x00, 0x01, 0x00, 0x00,
        0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00, 0x00, 0x00, 0x00, 0x49,
        0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82,
      ])
      await writeFile(join(testDir, 'image.png'), pngData)

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/raw/image.png`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/image\/png/)
    })
  })

  describe('basic auth', () => {
    it('allows access without credentials when auth is disabled', async () => {
      await writeFile(join(testDir, 'test.txt'), 'Hello')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/test.txt`)

      expect(response.status).toBe(200)
    })

    it('returns 401 when auth is enabled and no credentials provided', async () => {
      await writeFile(join(testDir, 'test.txt'), 'Hello')

      const { app, start } = createServer({
        rootPath: testDir,
        basicAuth: 'user:pass',
      })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/test.txt`)

      expect(response.status).toBe(401)
      expect(response.headers.get('www-authenticate')).toContain('Basic')
    })

    it('returns 401 when auth is enabled and wrong credentials provided', async () => {
      await writeFile(join(testDir, 'test.txt'), 'Hello')

      const { app, start } = createServer({
        rootPath: testDir,
        basicAuth: 'user:pass',
      })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const credentials = Buffer.from('wrong:credentials').toString('base64')
      const response = await fetch(`http://127.0.0.1:${port}/test.txt`, {
        headers: { Authorization: `Basic ${credentials}` },
      })

      expect(response.status).toBe(401)
    })

    it('allows access when correct credentials provided', async () => {
      await writeFile(join(testDir, 'test.txt'), 'Hello')

      const { app, start } = createServer({
        rootPath: testDir,
        basicAuth: 'user:pass',
      })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const credentials = Buffer.from('user:pass').toString('base64')
      const response = await fetch(`http://127.0.0.1:${port}/test.txt`, {
        headers: { Authorization: `Basic ${credentials}` },
      })

      expect(response.status).toBe(200)
    })

    it('protects all routes including API endpoints', async () => {
      const { app, start } = createServer({
        rootPath: testDir,
        basicAuth: 'user:pass',
      })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/files`)

      expect(response.status).toBe(401)
    })
  })

  describe('custom renderers', () => {
    // Note: With content negotiation, custom renderers are not used on direct file access.
    // Files are served raw (for curl) or via SPA shell (for browsers).
    // Custom renderer logic would need to be moved to the content API if needed.

    it('returns raw file content with content negotiation (curl-like)', async () => {
      // With content negotiation, files are returned raw without renderer processing
      await writeFile(join(testDir, 'diagram.upper'), 'hello world')

      const { app, start } = createServer({
        rootPath: testDir,
        renderers: ['.upper=tr a-z A-Z:text'],
      })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/diagram.upper`)

      expect(response.status).toBe(200)
      // Returns raw content, not processed by renderer
      expect(await response.text()).toBe('hello world')
    })

    it('returns SPA shell for browser requests', async () => {
      await writeFile(join(testDir, 'test.svg-src'), '<svg><rect/></svg>')

      const { app, start } = createServer({
        rootPath: testDir,
        renderers: ['.svg-src=cat:svg'],
      })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/test.svg-src`, {
        headers: { Accept: 'text/html' },
      })

      expect(response.status).toBe(200)
      const html = await response.text()
      // Returns SPA shell, not rendered content
      expect(html).toContain('<div id="app"></div>')
    })

    it('falls back to normal handling when no renderer matches', async () => {
      await writeFile(join(testDir, 'normal.txt'), 'plain text content')

      const { app, start } = createServer({
        rootPath: testDir,
        renderers: ['.special=echo special:text'],
      })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/normal.txt`)

      expect(response.status).toBe(200)
      expect(await response.text()).toBe('plain text content')
    })

    it('returns raw content even for files with invalid renderers', async () => {
      await writeFile(join(testDir, 'fail.bad'), 'content')

      const { app, start } = createServer({
        rootPath: testDir,
        renderers: ['.bad=nonexistent-command-xyz:text'],
      })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/fail.bad`)

      // With content negotiation, files are returned raw - renderer is never called
      expect(response.status).toBe(200)
      expect(await response.text()).toBe('content')
    })
  })

  describe('search security', () => {
    it('rejects queries exceeding maximum length', async () => {
      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      // Create a query longer than 1000 characters
      const longQuery = 'a'.repeat(1001)
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/search?q=${longQuery}`)

      expect(response.status).toBe(400)
      const result = await response.json()
      expect(result.error).toMatch(/too long/i)
    })

    it('accepts queries at maximum length', async () => {
      await writeFile(join(testDir, 'test.txt'), 'searchterm')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      // Create a query at exactly 1000 characters
      const maxQuery = 'a'.repeat(1000)
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/search?q=${maxQuery}`)

      // Should be accepted (200), though probably no matches
      expect(response.status).toBe(200)
    })

    it('treats search query as literal text not regex', async () => {
      // Create files with and without literal regex metacharacters
      await writeFile(join(testDir, 'has-literal.txt'), 'contains literal .* asterisk')
      await writeFile(join(testDir, 'no-literal.txt'), 'contains some text')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      // Search for literal ".*" - should only match file with literal .*
      // Without --fixed-strings, ".*" would match everything as regex
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/search?q=${encodeURIComponent('.*')}`)

      expect(response.status).toBe(200)
      const results = await response.json()
      // Should ONLY find the file with literal ".*", not match everything
      expect(results.length).toBe(1)
      expect(results[0].path).toBe('has-literal.txt')
    })
  })
})
