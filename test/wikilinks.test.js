import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { resolveWikilink, renderMarkdown } from '../src/server/markdown.js'
import { mkdir, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

describe('resolveWikilink', () => {
  let testDir

  beforeEach(async () => {
    // Create a unique temp directory for each test
    testDir = join(tmpdir(), `glimpse-wikilink-test-${Date.now()}-${Math.random().toString(36).slice(2)}`)
    await mkdir(testDir, { recursive: true })
  })

  afterEach(async () => {
    await rm(testDir, { recursive: true, force: true })
  })

  describe('shortest path resolution', () => {
    it('finds a file in the same directory', async () => {
      await writeFile(join(testDir, 'current.md'), '')
      await writeFile(join(testDir, 'target.md'), '')

      const result = await resolveWikilink('target', {
        currentFilePath: join(testDir, 'current.md'),
        rootPath: testDir,
      })

      expect(result).toBe('target.md')
    })

    it('finds a file in a subdirectory', async () => {
      await mkdir(join(testDir, 'subdir'), { recursive: true })
      await writeFile(join(testDir, 'current.md'), '')
      await writeFile(join(testDir, 'subdir', 'target.md'), '')

      const result = await resolveWikilink('target', {
        currentFilePath: join(testDir, 'current.md'),
        rootPath: testDir,
      })

      expect(result).toBe('subdir/target.md')
    })

    it('finds a file in a parent directory', async () => {
      await mkdir(join(testDir, 'subdir'), { recursive: true })
      await writeFile(join(testDir, 'target.md'), '')
      await writeFile(join(testDir, 'subdir', 'current.md'), '')

      const result = await resolveWikilink('target', {
        currentFilePath: join(testDir, 'subdir', 'current.md'),
        rootPath: testDir,
      })

      expect(result).toBe('../target.md')
    })

    it('prefers files with shorter paths (closest to root)', async () => {
      await mkdir(join(testDir, 'a'), { recursive: true })
      await mkdir(join(testDir, 'a', 'b'), { recursive: true })
      await writeFile(join(testDir, 'current.md'), '')
      await writeFile(join(testDir, 'a', 'target.md'), '')
      await writeFile(join(testDir, 'a', 'b', 'target.md'), '')

      const result = await resolveWikilink('target', {
        currentFilePath: join(testDir, 'current.md'),
        rootPath: testDir,
      })

      // Should find the one with shorter path: a/target.md
      expect(result).toBe('a/target.md')
    })

    it('prefers same directory over parent directory for equal depth', async () => {
      await mkdir(join(testDir, 'docs'), { recursive: true })
      await writeFile(join(testDir, 'target.md'), '')
      await writeFile(join(testDir, 'docs', 'current.md'), '')
      await writeFile(join(testDir, 'docs', 'target.md'), '')

      const result = await resolveWikilink('target', {
        currentFilePath: join(testDir, 'docs', 'current.md'),
        rootPath: testDir,
      })

      // Should prefer same directory
      expect(result).toBe('target.md')
    })

    it('resolves alphabetically when multiple files have same depth', async () => {
      await mkdir(join(testDir, 'aaa'), { recursive: true })
      await mkdir(join(testDir, 'bbb'), { recursive: true })
      await writeFile(join(testDir, 'current.md'), '')
      await writeFile(join(testDir, 'aaa', 'target.md'), '')
      await writeFile(join(testDir, 'bbb', 'target.md'), '')

      const result = await resolveWikilink('target', {
        currentFilePath: join(testDir, 'current.md'),
        rootPath: testDir,
      })

      // Should find alphabetically first: aaa/target.md
      expect(result).toBe('aaa/target.md')
    })
  })

  describe('broken links', () => {
    it('returns null when no matching file exists', async () => {
      await writeFile(join(testDir, 'current.md'), '')

      const result = await resolveWikilink('nonexistent', {
        currentFilePath: join(testDir, 'current.md'),
        rootPath: testDir,
      })

      expect(result).toBeNull()
    })
  })

  describe('file extension handling', () => {
    it('finds .md files when extension is not specified', async () => {
      await writeFile(join(testDir, 'current.md'), '')
      await writeFile(join(testDir, 'notes.md'), '')

      const result = await resolveWikilink('notes', {
        currentFilePath: join(testDir, 'current.md'),
        rootPath: testDir,
      })

      expect(result).toBe('notes.md')
    })

    it('finds file when extension is explicitly specified', async () => {
      await writeFile(join(testDir, 'current.md'), '')
      await writeFile(join(testDir, 'notes.md'), '')

      const result = await resolveWikilink('notes.md', {
        currentFilePath: join(testDir, 'current.md'),
        rootPath: testDir,
      })

      expect(result).toBe('notes.md')
    })
  })
})

describe('wikilinks in markdown', () => {
  let testDir

  beforeEach(async () => {
    testDir = join(tmpdir(), `glimpse-wikilink-md-test-${Date.now()}-${Math.random().toString(36).slice(2)}`)
    await mkdir(testDir, { recursive: true })
  })

  afterEach(async () => {
    await rm(testDir, { recursive: true, force: true })
  })

  it('converts [[wikilink]] to an anchor tag', async () => {
    await writeFile(join(testDir, 'current.md'), '')
    await writeFile(join(testDir, 'target.md'), '')

    const result = await renderMarkdown('Check out [[target]] for more info.', {
      currentFilePath: join(testDir, 'current.md'),
      rootPath: testDir,
    })

    expect(result).toContain('<a')
    expect(result).toContain('href="target.md"')
    expect(result).toContain('class="wikilink"')
    expect(result).toContain('>target</a>')
  })

  it('renders broken wikilinks with special class', async () => {
    await writeFile(join(testDir, 'current.md'), '')

    const result = await renderMarkdown('Check out [[nonexistent]] page.', {
      currentFilePath: join(testDir, 'current.md'),
      rootPath: testDir,
    })

    expect(result).toContain('<a')
    expect(result).toContain('class="wikilink wikilink-broken"')
    expect(result).toContain('>nonexistent</a>')
  })

  it('handles multiple wikilinks in one document', async () => {
    await writeFile(join(testDir, 'current.md'), '')
    await writeFile(join(testDir, 'one.md'), '')
    await writeFile(join(testDir, 'two.md'), '')

    const result = await renderMarkdown('See [[one]] and [[two]].', {
      currentFilePath: join(testDir, 'current.md'),
      rootPath: testDir,
    })

    expect(result).toContain('href="one.md"')
    expect(result).toContain('href="two.md"')
  })

  it('handles wikilinks with display text [[target|display]]', async () => {
    await writeFile(join(testDir, 'current.md'), '')
    await writeFile(join(testDir, 'long-file-name.md'), '')

    const result = await renderMarkdown('See [[long-file-name|the page]] for more.', {
      currentFilePath: join(testDir, 'current.md'),
      rootPath: testDir,
    })

    expect(result).toContain('href="long-file-name.md"')
    expect(result).toContain('>the page</a>')
  })

  it('preserves wikilinks inside code blocks (no transformation)', async () => {
    await writeFile(join(testDir, 'current.md'), '')
    await writeFile(join(testDir, 'target.md'), '')

    const result = await renderMarkdown('```\n[[target]]\n```', {
      currentFilePath: join(testDir, 'current.md'),
      rootPath: testDir,
    })

    // Should NOT be converted to anchor tag inside code block
    expect(result).toContain('[[target]]')
    expect(result).not.toContain('class="wikilink"')
  })
})
