import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mkdir, writeFile, rm, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createFileWatcher, shouldNotifyPath } from '../src/server/file-watcher.js'

describe('shouldNotifyPath', () => {
  it('returns true for regular file paths', () => {
    expect(shouldNotifyPath('/docs/readme.md', [])).toBe(true)
    expect(shouldNotifyPath('/src/index.js', [])).toBe(true)
  })

  it('returns false for paths matching exclude patterns', () => {
    const excludePatterns = ['.git', 'node_modules', '.env']

    // Direct matches
    expect(shouldNotifyPath('/.git/config', excludePatterns)).toBe(false)
    expect(shouldNotifyPath('/node_modules/foo/index.js', excludePatterns)).toBe(false)

    // .env prefix matches
    expect(shouldNotifyPath('/.env', excludePatterns)).toBe(false)
    expect(shouldNotifyPath('/.env.local', excludePatterns)).toBe(false)
    expect(shouldNotifyPath('/.env.production', excludePatterns)).toBe(false)
  })

  it('returns true for paths not matching exclude patterns', () => {
    const excludePatterns = ['.git', 'node_modules']

    expect(shouldNotifyPath('/src/app.js', excludePatterns)).toBe(true)
    expect(shouldNotifyPath('/docs/readme.md', excludePatterns)).toBe(true)
  })

  it('handles nested paths correctly', () => {
    const excludePatterns = ['.git', 'node_modules']

    expect(shouldNotifyPath('/project/.git/objects/abc', excludePatterns)).toBe(false)
    expect(shouldNotifyPath('/project/src/node_modules/pkg/index.js', excludePatterns)).toBe(false)
  })
})

describe('createFileWatcher', () => {
  let testDir
  let watcher

  beforeEach(async () => {
    testDir = join(tmpdir(), `glimpse-watcher-test-${Date.now()}-${Math.random().toString(36).slice(2)}`)
    await mkdir(testDir, { recursive: true })
  })

  afterEach(async () => {
    if (watcher) {
      await watcher.close()
      watcher = null
    }
    await rm(testDir, { recursive: true, force: true })
  })

  it('creates a watcher with expected interface', () => {
    watcher = createFileWatcher({
      rootPath: testDir,
      excludePatterns: [],
      onFileChange: () => {},
    })

    expect(watcher).toBeDefined()
    expect(typeof watcher.close).toBe('function')
  })

  it('emits change event when file is modified', async () => {
    const changes = []

    // Create initial file
    const testFile = join(testDir, 'test.md')
    await writeFile(testFile, 'initial content')

    watcher = createFileWatcher({
      rootPath: testDir,
      excludePatterns: [],
      onFileChange: (event) => changes.push(event),
    })

    // Wait for watcher to be ready
    await new Promise((resolve) => setTimeout(resolve, 100))

    // Modify the file
    await writeFile(testFile, 'modified content')

    // Wait for event to be processed
    await new Promise((resolve) => setTimeout(resolve, 300))

    expect(changes.length).toBeGreaterThan(0)
    const changeEvent = changes.find((c) => c.type === 'change')
    expect(changeEvent).toBeDefined()
    expect(changeEvent.path).toMatch(/test\.md$/)
  })

  it('emits add event when file is created', async () => {
    const changes = []

    watcher = createFileWatcher({
      rootPath: testDir,
      excludePatterns: [],
      onFileChange: (event) => changes.push(event),
    })

    // Wait for watcher to be ready
    await new Promise((resolve) => setTimeout(resolve, 100))

    // Create a new file
    const newFile = join(testDir, 'new-file.md')
    await writeFile(newFile, 'new content')

    // Wait for event to be processed
    await new Promise((resolve) => setTimeout(resolve, 300))

    expect(changes.length).toBeGreaterThan(0)
    const addEvent = changes.find((c) => c.type === 'add')
    expect(addEvent).toBeDefined()
    expect(addEvent.path).toMatch(/new-file\.md$/)
  })

  it('emits unlink event when file is deleted', async () => {
    const changes = []

    // Create a file first
    const testFile = join(testDir, 'to-delete.md')
    await writeFile(testFile, 'will be deleted')

    watcher = createFileWatcher({
      rootPath: testDir,
      excludePatterns: [],
      onFileChange: (event) => changes.push(event),
    })

    // Wait for watcher to be ready
    await new Promise((resolve) => setTimeout(resolve, 100))

    // Delete the file
    await unlink(testFile)

    // Wait for event to be processed
    await new Promise((resolve) => setTimeout(resolve, 300))

    expect(changes.length).toBeGreaterThan(0)
    const unlinkEvent = changes.find((c) => c.type === 'unlink')
    expect(unlinkEvent).toBeDefined()
    expect(unlinkEvent.path).toMatch(/to-delete\.md$/)
  })

  it('does not emit events for excluded paths', async () => {
    const changes = []

    // Create node_modules directory
    const nodeModulesDir = join(testDir, 'node_modules')
    await mkdir(nodeModulesDir, { recursive: true })

    watcher = createFileWatcher({
      rootPath: testDir,
      excludePatterns: ['node_modules', '.git'],
      onFileChange: (event) => changes.push(event),
    })

    // Wait for watcher to be ready
    await new Promise((resolve) => setTimeout(resolve, 100))

    // Create a file in excluded directory
    const excludedFile = join(nodeModulesDir, 'pkg.js')
    await writeFile(excludedFile, 'excluded content')

    // Create a file in non-excluded directory
    const includedFile = join(testDir, 'included.md')
    await writeFile(includedFile, 'included content')

    // Wait for events
    await new Promise((resolve) => setTimeout(resolve, 300))

    // Should only have event for included file
    const nodeModulesEvents = changes.filter((c) => c.path.includes('node_modules'))
    expect(nodeModulesEvents).toHaveLength(0)

    const includedEvents = changes.filter((c) => c.path.includes('included.md'))
    expect(includedEvents.length).toBeGreaterThan(0)
  })

  it('provides relative paths in events', async () => {
    const changes = []

    watcher = createFileWatcher({
      rootPath: testDir,
      excludePatterns: [],
      onFileChange: (event) => changes.push(event),
    })

    // Wait for watcher to be ready
    await new Promise((resolve) => setTimeout(resolve, 100))

    // Create a new file
    const newFile = join(testDir, 'relative-test.md')
    await writeFile(newFile, 'content')

    // Wait for event
    await new Promise((resolve) => setTimeout(resolve, 300))

    expect(changes.length).toBeGreaterThan(0)
    const event = changes[0]
    // Path should be relative (starts with / for URL compatibility)
    expect(event.path).toBe('/relative-test.md')
    expect(event.path).not.toContain(testDir)
  })

  it('handles nested directory file changes', async () => {
    const changes = []

    // Create nested directory
    const nestedDir = join(testDir, 'docs', 'api')
    await mkdir(nestedDir, { recursive: true })

    watcher = createFileWatcher({
      rootPath: testDir,
      excludePatterns: [],
      onFileChange: (event) => changes.push(event),
    })

    // Wait for watcher to be ready
    await new Promise((resolve) => setTimeout(resolve, 100))

    // Create a file in nested directory
    const nestedFile = join(nestedDir, 'endpoints.md')
    await writeFile(nestedFile, 'nested content')

    // Wait for event
    await new Promise((resolve) => setTimeout(resolve, 300))

    expect(changes.length).toBeGreaterThan(0)
    const event = changes.find((c) => c.path.includes('endpoints.md'))
    expect(event).toBeDefined()
    expect(event.path).toBe('/docs/api/endpoints.md')
  })
})
