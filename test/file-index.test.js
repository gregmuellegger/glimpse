import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createServer } from '../src/server/index.js'
import { mkdir, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

describe('file index API', () => {
  let testDir
  let server

  beforeEach(async () => {
    testDir = join(tmpdir(), `glimpse-test-${Date.now()}-${Math.random().toString(36).slice(2)}`)
    await mkdir(testDir, { recursive: true })
  })

  afterEach(async () => {
    if (server) {
      server.close()
      server = null
    }
    await rm(testDir, { recursive: true, force: true })
  })

  describe('GET /_glimpse/api/files', () => {
    it('returns a JSON array of files', async () => {
      await writeFile(join(testDir, 'file1.txt'), 'content1')
      await writeFile(join(testDir, 'file2.md'), 'content2')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/files`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/application\/json/)

      const files = await response.json()
      expect(Array.isArray(files)).toBe(true)
      expect(files).toContain('file1.txt')
      expect(files).toContain('file2.md')
    })

    it('includes files in subdirectories with relative paths', async () => {
      await mkdir(join(testDir, 'subdir'), { recursive: true })
      await writeFile(join(testDir, 'subdir', 'nested.js'), 'code')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/files`)

      const files = await response.json()
      expect(files).toContain('subdir/nested.js')
    })

    it('excludes .git directory by default', async () => {
      await mkdir(join(testDir, '.git', 'objects'), { recursive: true })
      await writeFile(join(testDir, '.git', 'config'), 'git config')
      await writeFile(join(testDir, 'README.md'), '# Hello')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/files`)

      const files = await response.json()
      expect(files).toContain('README.md')
      expect(files.some(f => f.includes('.git'))).toBe(false)
    })

    it('excludes node_modules directory by default', async () => {
      await mkdir(join(testDir, 'node_modules', 'some-pkg'), { recursive: true })
      await writeFile(join(testDir, 'node_modules', 'some-pkg', 'index.js'), 'module code')
      await writeFile(join(testDir, 'index.js'), 'app code')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/files`)

      const files = await response.json()
      expect(files).toContain('index.js')
      expect(files.some(f => f.includes('node_modules'))).toBe(false)
    })

    it('excludes .env files by default', async () => {
      await writeFile(join(testDir, '.env'), 'SECRET=value')
      await writeFile(join(testDir, '.env.local'), 'LOCAL_SECRET=value')
      await writeFile(join(testDir, 'config.js'), 'config')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/files`)

      const files = await response.json()
      expect(files).toContain('config.js')
      expect(files.some(f => f.includes('.env'))).toBe(false)
    })

    it('excludes .envrc files by default', async () => {
      await writeFile(join(testDir, '.envrc'), 'export FOO=bar')
      await writeFile(join(testDir, 'app.js'), 'app')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/files`)

      const files = await response.json()
      expect(files).toContain('app.js')
      expect(files.some(f => f.includes('.envrc'))).toBe(false)
    })

    it('excludes custom patterns when provided via excludePatterns option', async () => {
      await mkdir(join(testDir, 'dist'), { recursive: true })
      await writeFile(join(testDir, 'dist', 'bundle.js'), 'bundled')
      await writeFile(join(testDir, 'src', 'app.js').replace('/src/', '/'), 'source')
      await mkdir(join(testDir, 'src'), { recursive: true })
      await writeFile(join(testDir, 'src', 'app.js'), 'source')

      const { start } = createServer({ rootPath: testDir, excludePatterns: ['dist'] })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/files`)

      const files = await response.json()
      expect(files).toContain('src/app.js')
      expect(files.some(f => f.includes('dist'))).toBe(false)
    })

    it('returns empty array for empty directory', async () => {
      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/files`)

      const files = await response.json()
      expect(files).toEqual([])
    })

    it('returns files sorted alphabetically', async () => {
      await writeFile(join(testDir, 'zebra.txt'), 'z')
      await writeFile(join(testDir, 'alpha.txt'), 'a')
      await writeFile(join(testDir, 'middle.txt'), 'm')

      const { start } = createServer({ rootPath: testDir })
      server = await start({ port: 0, host: '127.0.0.1' })

      const port = server.address().port
      const response = await fetch(`http://127.0.0.1:${port}/_glimpse/api/files`)

      const files = await response.json()
      expect(files).toEqual(['alpha.txt', 'middle.txt', 'zebra.txt'])
    })
  })
})
