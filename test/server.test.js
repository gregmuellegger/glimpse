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
    it('renders README.md to HTML when directory contains README.md', async () => {
      await writeFile(join(testDir, 'README.md'), '# Hello from README')
      await writeFile(join(testDir, 'index.md'), '# Hello from index.md')
      await writeFile(join(testDir, 'index.html'), '<h1>Hello from index.html</h1>')
      await writeFile(join(testDir, 'other.txt'), 'other content')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/html/)
      const html = await response.text()
      expect(html).toContain('<h1>Hello from README</h1>')
      expect(html).toContain('<!DOCTYPE html>')
    })

    it('renders index.md to HTML when directory has no README.md but has index.md', async () => {
      await writeFile(join(testDir, 'index.md'), '# Hello from index.md')
      await writeFile(join(testDir, 'index.html'), '<h1>Hello from index.html</h1>')
      await writeFile(join(testDir, 'other.txt'), 'other content')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/html/)
      const html = await response.text()
      expect(html).toContain('<h1>Hello from index.md</h1>')
      expect(html).toContain('<!DOCTYPE html>')
    })

    it('serves index.html when directory has no README.md or index.md', async () => {
      await writeFile(join(testDir, 'index.html'), '<h1>Hello from index.html</h1>')
      await writeFile(join(testDir, 'other.txt'), 'other content')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/html/)
      expect(await response.text()).toBe('<h1>Hello from index.html</h1>')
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

    it('renders markdown index files to HTML in subdirectories', async () => {
      await mkdir(join(testDir, 'subdir'), { recursive: true })
      await writeFile(join(testDir, 'subdir', 'index.md'), '# Subdir index')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/subdir/`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/html/)
      const html = await response.text()
      expect(html).toContain('<h1>Subdir index</h1>')
      expect(html).toContain('<!DOCTYPE html>')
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
    it('renders markdown files to HTML', async () => {
      await writeFile(join(testDir, 'test.md'), '# Hello World\n\nThis is a paragraph.')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/test.md`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/html/)

      const html = await response.text()
      expect(html).toContain('<h1>Hello World</h1>')
      expect(html).toContain('<p>This is a paragraph.</p>')
      // Should be wrapped in HTML template
      expect(html).toContain('<!DOCTYPE html>')
      expect(html).toContain('<html')
    })

    it('syntax highlights code blocks in markdown', async () => {
      await writeFile(join(testDir, 'code.md'), '```javascript\nconst x = 1;\n```')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/code.md`)

      const html = await response.text()
      expect(html).toContain('shiki')
      expect(html).toContain('<span')
    })

    it('includes mermaid.js and viz.js CDN scripts', async () => {
      await writeFile(join(testDir, 'diagram.md'), '# Diagrams\n\n```mermaid\ngraph TD\nA --> B\n```')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/diagram.md`)

      const html = await response.text()
      expect(html).toContain('mermaid')
      // CDN script should be included
      expect(html).toMatch(/cdn.*mermaid|mermaid.*cdn/i)
    })

    it('uses theme-aware mermaid initialization based on data-theme-type', async () => {
      await writeFile(join(testDir, 'diagram.md'), '# Diagrams\n\n```mermaid\ngraph TD\nA --> B\n```')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/diagram.md`)

      const html = await response.text()
      // Should detect theme type from data-theme-type attribute
      expect(html).toContain('data-theme-type')
      // Should use 'dark' theme for mermaid when theme type is dark
      expect(html).toMatch(/theme.*dark|getMermaidTheme/i)
    })

    it('includes inline theme styles to prevent flickering', async () => {
      await writeFile(join(testDir, 'test.md'), '# Test')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/test.md`)

      const html = await response.text()
      // Should have inline style with prefers-color-scheme for anti-flicker
      expect(html).toContain('prefers-color-scheme')
      // Should set --bg-primary before any JS runs
      expect(html).toContain('--bg-primary')
    })

    it('centers the content container horizontally', async () => {
      await writeFile(join(testDir, 'test.md'), '# Test')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/test.md`)

      const html = await response.text()
      // Content should be centered with margin: 0 auto
      expect(html).toMatch(/\.glimpse-content\s*\{[^}]*margin:\s*0\s+auto/s)
      // Content max-width should use CSS variable with 800px default
      expect(html).toContain('--content-max-width')
      expect(html).toContain('800px')
    })

    it('renders README.md as HTML for directory index', async () => {
      await writeFile(join(testDir, 'README.md'), '# Project Title\n\nWelcome!')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/html/)

      const html = await response.text()
      expect(html).toContain('<h1>Project Title</h1>')
      expect(html).toContain('<!DOCTYPE html>')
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
    it('renders JavaScript files with syntax highlighting', async () => {
      await writeFile(join(testDir, 'script.js'), 'const x = 1;\nfunction hello() { return "world"; }')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/script.js`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/html/)

      const html = await response.text()
      expect(html).toContain('<!DOCTYPE html>')
      expect(html).toContain('shiki')
      expect(html).toContain('const')
      expect(html).toContain('function')
    })

    it('renders Python files with syntax highlighting', async () => {
      await writeFile(join(testDir, 'script.py'), 'def hello():\n    print("world")')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/script.py`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/html/)

      const html = await response.text()
      expect(html).toContain('<!DOCTYPE html>')
      expect(html).toContain('shiki')
      expect(html).toContain('def')
    })

    it('renders TypeScript files with syntax highlighting', async () => {
      await writeFile(join(testDir, 'app.ts'), 'const x: number = 1;')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/app.ts`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/html/)

      const html = await response.text()
      expect(html).toContain('shiki')
    })

    it('renders files with unknown extensions as plain text with highlighting', async () => {
      await writeFile(join(testDir, 'config.xyz'), 'some config content')

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/config.xyz`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/html/)

      const html = await response.text()
      expect(html).toContain('<!DOCTYPE html>')
      expect(html).toContain('some config content')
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
    it('renders images with img tag in Glimpse UI', async () => {
      // Create a simple PNG file (1x1 transparent pixel)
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
      expect(response.headers.get('content-type')).toMatch(/text\/html/)

      const html = await response.text()
      expect(html).toContain('<!DOCTYPE html>')
      expect(html).toContain('<img')
      expect(html).toContain('/_glimpse/raw/image.png')
    })

    it('renders video files with video tag in Glimpse UI', async () => {
      // Create a minimal MP4 file header (not playable but enough for test)
      const mp4Data = Buffer.from('fake mp4 content')
      await writeFile(join(testDir, 'video.mp4'), mp4Data)

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/video.mp4`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/html/)

      const html = await response.text()
      expect(html).toContain('<!DOCTYPE html>')
      expect(html).toContain('<video')
      expect(html).toContain('/_glimpse/raw/video.mp4')
    })

    it('renders PDF files with PDF.js viewer in Glimpse UI', async () => {
      const pdfData = Buffer.from('%PDF-1.4 fake content')
      await writeFile(join(testDir, 'document.pdf'), pdfData)

      const { app, start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/document.pdf`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/html/)

      const html = await response.text()
      expect(html).toContain('<!DOCTYPE html>')
      expect(html).toContain('pdf-viewer')
      // Must use embedded PDF.js viewer with the file URL encoded as query param
      // The iframe src must point to PDF.js viewer with file= parameter
      expect(html).toMatch(/iframe[^>]+src="https:\/\/mozilla\.github\.io\/pdf\.js\/web\/viewer\.html\?file=/)
      expect(html).toContain(encodeURIComponent('/_glimpse/raw/document.pdf'))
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
    it('uses custom renderer for matching file extension', async () => {
      // Create a file that will be processed by a custom renderer
      await writeFile(join(testDir, 'diagram.upper'), 'hello world')

      // Use 'tr' to convert to uppercase as a simple test renderer
      const { app, start } = createServer({
        rootPath: testDir,
        renderers: ['.upper=tr a-z A-Z:text'],
      })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/diagram.upper`)

      expect(response.status).toBe(200)
      const html = await response.text()
      // Should contain the transformed output (uppercase)
      expect(html).toContain('HELLO WORLD')
    })

    it('renders custom renderer SVG output in image container', async () => {
      // Create a file with content that our mock "renderer" will process
      await writeFile(join(testDir, 'test.svg-src'), '<svg><rect/></svg>')

      // Use 'cat' as a passthrough "renderer" that outputs SVG
      const { app, start } = createServer({
        rootPath: testDir,
        renderers: ['.svg-src=cat:svg'],
      })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/test.svg-src`)

      expect(response.status).toBe(200)
      const html = await response.text()
      // SVG output should be embedded in the page
      expect(html).toContain('<svg><rect/></svg>')
    })

    it('renders custom renderer HTML output directly', async () => {
      await writeFile(join(testDir, 'doc.html-src'), '<h1>Custom HTML</h1>')

      const { app, start } = createServer({
        rootPath: testDir,
        renderers: ['.html-src=cat:html'],
      })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/doc.html-src`)

      expect(response.status).toBe(200)
      const html = await response.text()
      expect(html).toContain('<h1>Custom HTML</h1>')
    })

    it('pipes file content to renderer stdin', async () => {
      // Create a file with specific content
      await writeFile(join(testDir, 'input.rev'), 'abc123')

      // Use 'rev' to reverse the content (proves stdin piping works)
      const { app, start } = createServer({
        rootPath: testDir,
        renderers: ['.rev=rev:text'],
      })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/input.rev`)

      expect(response.status).toBe(200)
      const html = await response.text()
      // 'rev' reverses each line, so 'abc123' becomes '321cba'
      expect(html).toContain('321cba')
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

    it('handles renderer command failure gracefully', async () => {
      await writeFile(join(testDir, 'fail.bad'), 'content')

      const { app, start } = createServer({
        rootPath: testDir,
        renderers: ['.bad=nonexistent-command-xyz:text'],
      })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/fail.bad`)

      // Should return an error status or error message
      expect(response.status).toBeGreaterThanOrEqual(400)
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
