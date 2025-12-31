import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createServer } from '../src/server/index.js'
import { mkdir, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

describe('content negotiation', () => {
  let testDir
  let server

  beforeEach(async () => {
    testDir = join(tmpdir(), `glimpse-content-neg-${Date.now()}-${Math.random().toString(36).slice(2)}`)
    await mkdir(testDir, { recursive: true })
  })

  afterEach(async () => {
    if (server) {
      server.close()
      server = null
    }
    await rm(testDir, { recursive: true, force: true })
  })

  describe('Accept: text/html (browser requests)', () => {
    it('returns SPA shell HTML for markdown files when Accept includes text/html', async () => {
      await writeFile(join(testDir, 'readme.md'), '# Hello World')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/readme.md`, {
        headers: { Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' },
      })

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/html/)

      const html = await response.text()
      // SPA shell should have minimal HTML structure
      expect(html).toContain('<!DOCTYPE html>')
      expect(html).toContain('<div id="app"></div>')
      // SPA shell should load the client bundle
      expect(html).toContain('/_glimpse/client.js')
      expect(html).toContain('/_glimpse/client.css')
      // SPA shell should NOT contain the rendered markdown content inline
      // (content is loaded via API by the client)
      expect(html).not.toContain('<h1>Hello World</h1>')
    })

    it('returns same SPA shell for all file types when Accept includes text/html', async () => {
      await writeFile(join(testDir, 'script.js'), 'const x = 1;')
      await writeFile(join(testDir, 'readme.md'), '# Hello')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port

      const jsResponse = await fetch(`http://127.0.0.1:${port}/script.js`, {
        headers: { Accept: 'text/html' },
      })
      const mdResponse = await fetch(`http://127.0.0.1:${port}/readme.md`, {
        headers: { Accept: 'text/html' },
      })

      const jsHtml = await jsResponse.text()
      const mdHtml = await mdResponse.text()

      // Both should return the same SPA shell structure
      expect(jsHtml).toContain('<div id="app"></div>')
      expect(mdHtml).toContain('<div id="app"></div>')
      expect(jsHtml).toContain('/_glimpse/client.js')
      expect(mdHtml).toContain('/_glimpse/client.js')
    })

    it('returns SPA shell for directory when Accept includes text/html', async () => {
      await writeFile(join(testDir, 'file1.txt'), 'content1')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/`, {
        headers: { Accept: 'text/html' },
      })

      expect(response.status).toBe(200)
      const html = await response.text()
      expect(html).toContain('<div id="app"></div>')
      expect(html).toContain('/_glimpse/client.js')
    })
  })

  describe('Accept: */* (curl, programmatic requests)', () => {
    it('returns raw markdown content when Accept is */*', async () => {
      await writeFile(join(testDir, 'readme.md'), '# Hello World\n\nThis is markdown.')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/readme.md`, {
        headers: { Accept: '*/*' },
      })

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/markdown/)

      const content = await response.text()
      expect(content).toBe('# Hello World\n\nThis is markdown.')
    })

    it('returns raw JavaScript content when Accept is */*', async () => {
      await writeFile(join(testDir, 'script.js'), 'const x = 1;\nfunction hello() {}')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/script.js`, {
        headers: { Accept: '*/*' },
      })

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/javascript/)

      const content = await response.text()
      expect(content).toBe('const x = 1;\nfunction hello() {}')
    })

    it('returns raw image content when Accept is */*', async () => {
      const pngData = Buffer.from([
        0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D,
        0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
        0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4, 0x89, 0x00, 0x00, 0x00,
        0x0A, 0x49, 0x44, 0x41, 0x54, 0x08, 0xD7, 0x63, 0x00, 0x01, 0x00, 0x00,
        0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00, 0x00, 0x00, 0x00, 0x49,
        0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82,
      ])
      await writeFile(join(testDir, 'image.png'), pngData)

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/image.png`, {
        headers: { Accept: '*/*' },
      })

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/image\/png/)

      const buffer = await response.arrayBuffer()
      expect(Buffer.from(buffer)).toEqual(pngData)
    })

    it('returns raw content when no Accept header is provided', async () => {
      await writeFile(join(testDir, 'readme.md'), '# Raw markdown')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      // fetch without Accept header should behave like */*
      const response = await fetch(`http://127.0.0.1:${port}/readme.md`)

      // Note: Node.js fetch automatically adds Accept: */* header
      // So this tests the default behavior
      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/markdown/)
      expect(await response.text()).toBe('# Raw markdown')
    })

    it('returns raw content when Accept is application/json', async () => {
      await writeFile(join(testDir, 'data.json'), '{"key": "value"}')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/data.json`, {
        headers: { Accept: 'application/json' },
      })

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/application\/json/)
      expect(await response.text()).toBe('{"key": "value"}')
    })
  })

  describe('/_glimpse/raw/* endpoint', () => {
    it('always returns raw file content regardless of Accept header', async () => {
      await writeFile(join(testDir, 'readme.md'), '# Raw content')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port

      // Even with text/html Accept, raw endpoint returns raw content
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/raw/readme.md`, {
        headers: { Accept: 'text/html' },
      })

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/markdown/)
      expect(await response.text()).toBe('# Raw content')
    })

    it('serves images via raw endpoint', async () => {
      const pngData = Buffer.from([
        0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
      ])
      await writeFile(join(testDir, 'img.png'), pngData)

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/raw/img.png`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/image\/png/)
    })

    it('serves files from nested directories via raw endpoint', async () => {
      await mkdir(join(testDir, 'assets', 'docs'), { recursive: true })
      await writeFile(join(testDir, 'assets', 'docs', 'guide.md'), '# Guide content')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/raw/assets/docs/guide.md`)

      expect(response.status).toBe(200)
      expect(await response.text()).toBe('# Guide content')
    })

    it('returns 404 for non-existent files via raw endpoint', async () => {
      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/raw/nonexistent.md`)

      expect(response.status).toBe(404)
    })

    it('prevents path traversal via raw endpoint', async () => {
      const secretFile = join(tmpdir(), 'glimpse-secret-test.txt')
      await writeFile(secretFile, 'secret content')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/raw/../glimpse-secret-test.txt`)

      expect(response.status).toBeGreaterThanOrEqual(400)
      const text = await response.text()
      expect(text).not.toContain('secret content')

      await rm(secretFile, { force: true })
    })
  })

  describe('SPA shell structure', () => {
    it('includes necessary meta tags', async () => {
      await writeFile(join(testDir, 'test.md'), '# Test')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/test.md`, {
        headers: { Accept: 'text/html' },
      })

      const html = await response.text()
      expect(html).toContain('<meta charset="utf-8">')
      expect(html).toContain('<meta name="viewport"')
    })

    it('includes anti-flicker inline styles', async () => {
      await writeFile(join(testDir, 'test.md'), '# Test')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/test.md`, {
        headers: { Accept: 'text/html' },
      })

      const html = await response.text()
      // Should have inline styles for anti-flicker
      expect(html).toContain('--bg-primary')
      expect(html).toContain('prefers-color-scheme')
    })
  })

  describe('directory handling with content negotiation', () => {
    it('redirects directory without trailing slash when Accept is text/html', async () => {
      await mkdir(join(testDir, 'subdir'))

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/subdir`, {
        redirect: 'manual',
        headers: { Accept: 'text/html' },
      })

      expect(response.status).toBe(301)
      expect(response.headers.get('location')).toBe('/subdir/')
    })

    it('returns directory listing JSON-like response when Accept is */*', async () => {
      await mkdir(join(testDir, 'subdir'))
      await writeFile(join(testDir, 'subdir', 'file.txt'), 'content')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/subdir/`, {
        headers: { Accept: '*/*' },
      })

      // For directories with non-HTML Accept, we could return JSON or simple text listing
      // This test documents the expected behavior
      expect(response.status).toBe(200)
    })
  })
})
