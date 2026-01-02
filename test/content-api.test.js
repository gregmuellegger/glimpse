import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createServer } from '../src/server/index.js'
import { mkdir, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

describe('content API endpoint', () => {
  let testDir
  let server

  beforeEach(async () => {
    testDir = join(tmpdir(), `glimpse-content-api-${Date.now()}-${Math.random().toString(36).slice(2)}`)
    await mkdir(testDir, { recursive: true })
  })

  afterEach(async () => {
    if (server) {
      server.close()
      server = null
    }
    await rm(testDir, { recursive: true, force: true })
  })

  describe('markdown files', () => {
    it('returns contentType "markdown" with rendered HTML for .md files', async () => {
      await writeFile(join(testDir, 'test.md'), '# Hello World\n\nThis is a test.')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/test.md`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/application\/json/)

      const data = await response.json()
      expect(data.contentType).toBe('markdown')
      expect(data.html).toContain('<h1>Hello World</h1>')
      expect(data.html).toContain('<p>This is a test.</p>')
      expect(data.title).toBe('test.md')
    })

    it('syntax highlights code blocks in markdown', async () => {
      await writeFile(join(testDir, 'code.md'), '```javascript\nconst x = 1;\n```')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/code.md`)

      const data = await response.json()
      expect(data.contentType).toBe('markdown')
      expect(data.html).toContain('shiki')
    })

    it('handles markdown in subdirectories', async () => {
      await mkdir(join(testDir, 'docs'))
      await writeFile(join(testDir, 'docs', 'readme.md'), '# Docs README')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/docs/readme.md`)

      const data = await response.json()
      expect(data.contentType).toBe('markdown')
      expect(data.html).toContain('<h1>Docs README</h1>')
      expect(data.title).toBe('docs/readme.md')
    })
  })

  describe('code files', () => {
    it('returns contentType "code" with raw content for .js files', async () => {
      await writeFile(join(testDir, 'script.js'), 'const x = 1;\nfunction hello() { return "world"; }')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/script.js`)

      const data = await response.json()
      expect(data.contentType).toBe('code')
      expect(data.content).toBe('const x = 1;\nfunction hello() { return "world"; }')
      expect(data.language).toBe('javascript')
    })

    it('returns contentType "code" with language "typescript" for .ts files', async () => {
      await writeFile(join(testDir, 'app.ts'), 'const x: number = 1;')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/app.ts`)

      const data = await response.json()
      expect(data.contentType).toBe('code')
      expect(data.content).toBe('const x: number = 1;')
      expect(data.language).toBe('typescript')
    })

    it('returns contentType "code" with language "python" for .py files', async () => {
      await writeFile(join(testDir, 'script.py'), 'def hello():\n    print("world")')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/script.py`)

      const data = await response.json()
      expect(data.contentType).toBe('code')
      expect(data.content).toBe('def hello():\n    print("world")')
      expect(data.language).toBe('python')
    })

    it('returns language "text" for unknown extensions', async () => {
      await writeFile(join(testDir, 'config.xyz'), 'some config content')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/config.xyz`)

      const data = await response.json()
      expect(data.contentType).toBe('code')
      expect(data.content).toBe('some config content')
      expect(data.language).toBe('text')
    })

    it('returns language "dockerfile" for Dockerfile (no extension)', async () => {
      await writeFile(join(testDir, 'Dockerfile'), 'FROM node:20\nRUN npm install')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/Dockerfile`)

      const data = await response.json()
      expect(data.contentType).toBe('code')
      expect(data.language).toBe('dockerfile')
      expect(data.html).toContain('shiki')
    })

    it('returns syntax-highlighted HTML for JavaScript files', async () => {
      await writeFile(join(testDir, 'script.js'), 'const x = 1;')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/script.js`)

      const data = await response.json()
      expect(data.contentType).toBe('code')
      expect(data.html).toBeDefined()
      expect(data.html).toContain('shiki')
      expect(data.html).toContain('<span')
    })
  })

  describe('image files', () => {
    it('returns contentType "image" with src URL for .png files', async () => {
      const pngData = Buffer.from([
        0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D,
        0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
        0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4, 0x89, 0x00, 0x00, 0x00,
        0x0A, 0x49, 0x44, 0x41, 0x54, 0x08, 0xD7, 0x63, 0x00, 0x01, 0x00, 0x00,
        0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00, 0x00, 0x00, 0x00, 0x49,
        0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82,
      ])
      await writeFile(join(testDir, 'photo.png'), pngData)

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/photo.png`)

      const data = await response.json()
      expect(data.contentType).toBe('image')
      expect(data.src).toBe('/_glimpse/raw/photo.png')
    })

    it('returns contentType "image" for .jpg files', async () => {
      await writeFile(join(testDir, 'photo.jpg'), Buffer.from('fake jpeg'))

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/photo.jpg`)

      const data = await response.json()
      expect(data.contentType).toBe('image')
      expect(data.src).toBe('/_glimpse/raw/photo.jpg')
    })

    it('returns contentType "image" for .svg files', async () => {
      await writeFile(join(testDir, 'icon.svg'), '<svg></svg>')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/icon.svg`)

      const data = await response.json()
      expect(data.contentType).toBe('image')
      expect(data.src).toBe('/_glimpse/raw/icon.svg')
    })
  })

  describe('video files', () => {
    it('returns contentType "video" with src URL for .mp4 files', async () => {
      await writeFile(join(testDir, 'video.mp4'), Buffer.from('fake mp4'))

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/video.mp4`)

      const data = await response.json()
      expect(data.contentType).toBe('video')
      expect(data.src).toBe('/_glimpse/raw/video.mp4')
    })

    it('returns contentType "video" for .webm files', async () => {
      await writeFile(join(testDir, 'clip.webm'), Buffer.from('fake webm'))

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/clip.webm`)

      const data = await response.json()
      expect(data.contentType).toBe('video')
      expect(data.src).toBe('/_glimpse/raw/clip.webm')
    })

    it('returns contentType "video" for .mov files', async () => {
      await writeFile(join(testDir, 'movie.mov'), Buffer.from('fake mov'))

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/movie.mov`)

      const data = await response.json()
      expect(data.contentType).toBe('video')
      expect(data.src).toBe('/_glimpse/raw/movie.mov')
    })
  })

  describe('PDF files', () => {
    it('returns contentType "pdf" with src URL for .pdf files', async () => {
      await writeFile(join(testDir, 'document.pdf'), Buffer.from('%PDF-1.4 fake'))

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/document.pdf`)

      const data = await response.json()
      expect(data.contentType).toBe('pdf')
      expect(data.src).toBe('/_glimpse/raw/document.pdf')
    })
  })

  describe('audio files', () => {
    it('returns contentType "audio" with src URL for .mp3 files', async () => {
      await writeFile(join(testDir, 'song.mp3'), Buffer.from('fake mp3'))

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/song.mp3`)

      const data = await response.json()
      expect(data.contentType).toBe('audio')
      expect(data.src).toBe('/_glimpse/raw/song.mp3')
    })

    it('returns contentType "audio" for .wav files', async () => {
      await writeFile(join(testDir, 'sound.wav'), Buffer.from('fake wav'))

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/sound.wav`)

      const data = await response.json()
      expect(data.contentType).toBe('audio')
      expect(data.src).toBe('/_glimpse/raw/sound.wav')
    })

    it('handles audio files in nested paths', async () => {
      await mkdir(join(testDir, 'assets', 'audio'), { recursive: true })
      await writeFile(join(testDir, 'assets', 'audio', 'music.mp3'), Buffer.from('fake mp3'))

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/assets/audio/music.mp3`)

      const data = await response.json()
      expect(data.contentType).toBe('audio')
      expect(data.src).toBe('/_glimpse/raw/assets/audio/music.mp3')
    })
  })

  describe('directory listing', () => {
    it('returns contentType "directory" with file list for directories', async () => {
      await writeFile(join(testDir, 'file1.txt'), 'content1')
      await writeFile(join(testDir, 'file2.md'), 'content2')
      await mkdir(join(testDir, 'subdir'))

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/`)

      const data = await response.json()
      expect(data.contentType).toBe('directory')
      expect(data.files).toContain('file1.txt')
      expect(data.files).toContain('file2.md')
      expect(data.files).toContain('subdir/')
      expect(data.readme).toBeNull()
    })

    it('includes rendered README.md when present in directory', async () => {
      await writeFile(join(testDir, 'README.md'), '# Welcome\n\nThis is the readme.')
      await writeFile(join(testDir, 'other.txt'), 'other content')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/`)

      const data = await response.json()
      expect(data.contentType).toBe('directory')
      expect(data.files).toContain('README.md')
      expect(data.files).toContain('other.txt')
      expect(data.readme).toContain('<h1>Welcome</h1>')
      expect(data.readme).toContain('<p>This is the readme.</p>')
    })

    it('handles subdirectories', async () => {
      await mkdir(join(testDir, 'docs'))
      await writeFile(join(testDir, 'docs', 'guide.md'), '# Guide')
      await writeFile(join(testDir, 'docs', 'README.md'), '# Docs Index')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/docs/`)

      const data = await response.json()
      expect(data.contentType).toBe('directory')
      expect(data.files).toContain('guide.md')
      expect(data.files).toContain('README.md')
      expect(data.readme).toContain('<h1>Docs Index</h1>')
    })

    it('sorts files with directories first, then alphabetically', async () => {
      await writeFile(join(testDir, 'zebra.txt'), 'z')
      await writeFile(join(testDir, 'alpha.txt'), 'a')
      await mkdir(join(testDir, 'zdir'))
      await mkdir(join(testDir, 'adir'))

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/`)

      const data = await response.json()
      expect(data.contentType).toBe('directory')
      // Directories should be first, sorted alphabetically
      // Then files, sorted alphabetically
      const dirIndex1 = data.files.indexOf('adir/')
      const dirIndex2 = data.files.indexOf('zdir/')
      const fileIndex1 = data.files.indexOf('alpha.txt')
      const fileIndex2 = data.files.indexOf('zebra.txt')

      expect(dirIndex1).toBeLessThan(fileIndex1)
      expect(dirIndex2).toBeLessThan(fileIndex1)
      expect(dirIndex1).toBeLessThan(dirIndex2)
      expect(fileIndex1).toBeLessThan(fileIndex2)
    })
  })

  describe('error handling', () => {
    it('returns contentType "error" with 404 for non-existent files', async () => {
      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/nonexistent.txt`)

      expect(response.status).toBe(404)
      const data = await response.json()
      expect(data.contentType).toBe('error')
      expect(data.message).toMatch(/not found/i)
      expect(data.status).toBe(404)
    })

    it('returns 400 when path parameter is missing', async () => {
      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content`)

      expect(response.status).toBe(400)
      const data = await response.json()
      expect(data.contentType).toBe('error')
      expect(data.message).toMatch(/path.*required/i)
      expect(data.status).toBe(400)
    })

    it('prevents path traversal attempts', async () => {
      const secretFile = join(tmpdir(), 'secret-glimpse-test.txt')
      await writeFile(secretFile, 'secret content')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/../secret-glimpse-test.txt`)

      // Should return an error status (403 or 404)
      expect(response.status).toBeGreaterThanOrEqual(400)
      const data = await response.json()
      expect(data.contentType).toBe('error')
      // Ensure secret content is NOT returned
      expect(JSON.stringify(data)).not.toContain('secret content')

      // Clean up
      await rm(secretFile, { force: true })
    })
  })

  describe('HTML files', () => {
    it('returns contentType "html" with raw content for .html files', async () => {
      await writeFile(join(testDir, 'page.html'), '<h1>Hello</h1><p>World</p>')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/page.html`)

      const data = await response.json()
      expect(data.contentType).toBe('html')
      expect(data.content).toBe('<h1>Hello</h1><p>World</p>')
    })
  })

  describe('path handling', () => {
    it('handles paths with or without leading slash', async () => {
      await writeFile(join(testDir, 'file.md'), '# Test')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port

      const response1 = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/file.md`)
      const response2 = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=file.md`)

      const data1 = await response1.json()
      const data2 = await response2.json()

      expect(data1.contentType).toBe('markdown')
      expect(data2.contentType).toBe('markdown')
    })

    it('handles nested paths in images', async () => {
      await mkdir(join(testDir, 'assets', 'images'), { recursive: true })
      await writeFile(join(testDir, 'assets', 'images', 'logo.png'), Buffer.from('fake png'))

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/content?path=/assets/images/logo.png`)

      const data = await response.json()
      expect(data.contentType).toBe('image')
      expect(data.src).toBe('/_glimpse/raw/assets/images/logo.png')
    })
  })
})
