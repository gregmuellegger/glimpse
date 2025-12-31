import { describe, it, expect, vi, beforeEach } from 'vitest'
import { signal } from '@preact/signals'
import { buildFileTree, toggleExpandedPath } from '../src/client/components/FileTree.jsx'

describe('buildFileTree', () => {
  it('builds a tree from flat file paths', () => {
    const files = ['a.txt', 'b.txt']
    const tree = buildFileTree(files)

    expect(tree.children['a.txt']).toBeDefined()
    expect(tree.children['a.txt'].name).toBe('a.txt')
    expect(tree.children['a.txt'].isDir).toBe(false)

    expect(tree.children['b.txt']).toBeDefined()
    expect(tree.children['b.txt'].name).toBe('b.txt')
    expect(tree.children['b.txt'].isDir).toBe(false)
  })

  it('creates directory nodes for nested paths', () => {
    const files = ['src/index.js', 'src/utils/helper.js']
    const tree = buildFileTree(files)

    expect(tree.children['src']).toBeDefined()
    expect(tree.children['src'].isDir).toBe(true)
    expect(tree.children['src'].children['index.js']).toBeDefined()
    expect(tree.children['src'].children['utils']).toBeDefined()
    expect(tree.children['src'].children['utils'].isDir).toBe(true)
    expect(tree.children['src'].children['utils'].children['helper.js']).toBeDefined()
  })

  it('stores correct relative paths', () => {
    const files = ['src/components/Header.jsx']
    const tree = buildFileTree(files)

    expect(tree.children['src'].path).toBe('src')
    expect(tree.children['src'].children['components'].path).toBe('src/components')
    expect(tree.children['src'].children['components'].children['Header.jsx'].path).toBe('src/components/Header.jsx')
  })

  it('handles empty file list', () => {
    const tree = buildFileTree([])
    expect(Object.keys(tree.children)).toHaveLength(0)
  })

  it('handles deeply nested paths', () => {
    const files = ['a/b/c/d/file.txt']
    const tree = buildFileTree(files)

    expect(tree.children['a'].children['b'].children['c'].children['d'].children['file.txt']).toBeDefined()
    expect(tree.children['a'].children['b'].children['c'].children['d'].children['file.txt'].isDir).toBe(false)
  })
})

describe('toggleExpandedPath', () => {
  let mockStorage

  beforeEach(() => {
    mockStorage = {
      data: {},
      getItem(key) { return this.data[key] ?? null },
      setItem(key, value) { this.data[key] = value },
    }
  })

  it('adds path to expanded set when not present', () => {
    const expandedPaths = signal(new Set())

    toggleExpandedPath('src', expandedPaths, mockStorage)

    expect(expandedPaths.value.has('src')).toBe(true)
  })

  it('removes path from expanded set when already present', () => {
    const expandedPaths = signal(new Set(['src']))

    toggleExpandedPath('src', expandedPaths, mockStorage)

    expect(expandedPaths.value.has('src')).toBe(false)
  })

  it('persists expanded paths to localStorage after toggle', () => {
    const expandedPaths = signal(new Set())

    toggleExpandedPath('src', expandedPaths, mockStorage)

    const stored = JSON.parse(mockStorage.data['glimpse:sidebar-expanded'])
    expect(stored).toContain('src')
  })

  it('preserves other expanded paths when toggling', () => {
    const expandedPaths = signal(new Set(['lib', 'docs']))

    toggleExpandedPath('src', expandedPaths, mockStorage)

    expect(expandedPaths.value.has('lib')).toBe(true)
    expect(expandedPaths.value.has('docs')).toBe(true)
    expect(expandedPaths.value.has('src')).toBe(true)
  })

  it('creates a new Set (not mutating the original)', () => {
    const originalSet = new Set(['lib'])
    const expandedPaths = signal(originalSet)

    toggleExpandedPath('src', expandedPaths, mockStorage)

    // The signal should have a new Set, not the original
    expect(expandedPaths.value).not.toBe(originalSet)
  })
})
