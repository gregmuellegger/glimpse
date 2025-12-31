import { describe, it, expect, beforeEach, vi } from 'vitest'

// Mock localStorage
let mockStorage = {}
const mockLocalStorage = {
  getItem: (key) => mockStorage[key] ?? null,
  setItem: (key, value) => { mockStorage[key] = value },
  removeItem: (key) => { delete mockStorage[key] },
  clear: () => { mockStorage = {} },
}

// Mock window.location
const mockLocation = { pathname: '/test/file.md' }

describe('state', () => {
  beforeEach(() => {
    mockStorage = {}
  })

  describe('createCurrentPath', () => {
    it('creates a signal initialized from location.pathname', async () => {
      const { createCurrentPath } = await import('../src/client/state.js')
      const currentPath = createCurrentPath(mockLocation)
      expect(currentPath.value).toBe('/test/file.md')
    })

    it('can be updated', async () => {
      const { createCurrentPath } = await import('../src/client/state.js')
      const currentPath = createCurrentPath(mockLocation)
      currentPath.value = '/new/path.txt'
      expect(currentPath.value).toBe('/new/path.txt')
    })
  })

  describe('createFiles', () => {
    it('creates a signal initialized as empty array', async () => {
      const { createFiles } = await import('../src/client/state.js')
      const files = createFiles()
      expect(files.value).toEqual([])
    })

    it('can be updated with file paths', async () => {
      const { createFiles } = await import('../src/client/state.js')
      const files = createFiles()
      files.value = ['src/index.js', 'README.md']
      expect(files.value).toEqual(['src/index.js', 'README.md'])
    })
  })

  describe('createContent', () => {
    it('creates a signal initialized as null', async () => {
      const { createContent } = await import('../src/client/state.js')
      const content = createContent()
      expect(content.value).toBeNull()
    })

    it('can be updated with content object', async () => {
      const { createContent } = await import('../src/client/state.js')
      const content = createContent()
      content.value = { type: 'markdown', html: '<p>hello</p>' }
      expect(content.value).toEqual({ type: 'markdown', html: '<p>hello</p>' })
    })
  })

  describe('createLoading', () => {
    it('creates a signal initialized as false', async () => {
      const { createLoading } = await import('../src/client/state.js')
      const loading = createLoading()
      expect(loading.value).toBe(false)
    })

    it('can be set to true', async () => {
      const { createLoading } = await import('../src/client/state.js')
      const loading = createLoading()
      loading.value = true
      expect(loading.value).toBe(true)
    })
  })

  describe('createExpandedPaths', () => {
    it('creates a signal initialized as empty Set when no localStorage', async () => {
      const { createExpandedPaths } = await import('../src/client/state.js')
      const expandedPaths = createExpandedPaths(mockLocalStorage)
      expect(expandedPaths.value).toBeInstanceOf(Set)
      expect(expandedPaths.value.size).toBe(0)
    })

    it('loads from localStorage when available', async () => {
      mockStorage['glimpse:sidebar-expanded'] = JSON.stringify(['src', 'src/components'])
      const { createExpandedPaths } = await import('../src/client/state.js')
      const expandedPaths = createExpandedPaths(mockLocalStorage)
      expect(expandedPaths.value.has('src')).toBe(true)
      expect(expandedPaths.value.has('src/components')).toBe(true)
    })

    it('handles invalid JSON in localStorage gracefully', async () => {
      mockStorage['glimpse:sidebar-expanded'] = 'invalid json {'
      const { createExpandedPaths } = await import('../src/client/state.js')
      const expandedPaths = createExpandedPaths(mockLocalStorage)
      expect(expandedPaths.value).toBeInstanceOf(Set)
      expect(expandedPaths.value.size).toBe(0)
    })
  })

  describe('persistExpandedPaths', () => {
    it('saves expandedPaths Set to localStorage as JSON array', async () => {
      const { persistExpandedPaths } = await import('../src/client/state.js')
      const paths = new Set(['src', 'lib'])
      persistExpandedPaths(paths, mockLocalStorage)
      const stored = JSON.parse(mockStorage['glimpse:sidebar-expanded'])
      expect(stored).toContain('src')
      expect(stored).toContain('lib')
      expect(stored).toHaveLength(2)
    })

    it('handles empty Set', async () => {
      const { persistExpandedPaths } = await import('../src/client/state.js')
      persistExpandedPaths(new Set(), mockLocalStorage)
      expect(mockStorage['glimpse:sidebar-expanded']).toBe('[]')
    })
  })

  describe('createFileTree', () => {
    it('creates a computed signal from files signal', async () => {
      const { createFiles, createFileTree } = await import('../src/client/state.js')
      const files = createFiles()
      const fileTree = createFileTree(files)

      files.value = ['a.txt', 'b.txt']

      expect(fileTree.value.children['a.txt']).toBeDefined()
      expect(fileTree.value.children['b.txt']).toBeDefined()
    })

    it('builds nested tree structure', async () => {
      const { createFiles, createFileTree } = await import('../src/client/state.js')
      const files = createFiles()
      const fileTree = createFileTree(files)

      files.value = ['src/index.js', 'src/utils/helper.js']

      expect(fileTree.value.children['src']).toBeDefined()
      expect(fileTree.value.children['src'].isDir).toBe(true)
      expect(fileTree.value.children['src'].children['index.js']).toBeDefined()
      expect(fileTree.value.children['src'].children['utils'].children['helper.js']).toBeDefined()
    })

    it('updates when files signal changes', async () => {
      const { createFiles, createFileTree } = await import('../src/client/state.js')
      const files = createFiles()
      const fileTree = createFileTree(files)

      files.value = ['a.txt']
      expect(fileTree.value.children['a.txt']).toBeDefined()
      expect(fileTree.value.children['b.txt']).toBeUndefined()

      files.value = ['b.txt']
      expect(fileTree.value.children['a.txt']).toBeUndefined()
      expect(fileTree.value.children['b.txt']).toBeDefined()
    })

    it('handles empty files array', async () => {
      const { createFiles, createFileTree } = await import('../src/client/state.js')
      const files = createFiles()
      const fileTree = createFileTree(files)

      expect(Object.keys(fileTree.value.children)).toHaveLength(0)
    })
  })

  describe('buildFileTree (reused from FileTree.jsx)', () => {
    it('builds a tree from flat file paths', async () => {
      const { buildFileTree } = await import('../src/client/state.js')
      const files = ['a.txt', 'b.txt']
      const tree = buildFileTree(files)

      expect(tree.children['a.txt']).toBeDefined()
      expect(tree.children['a.txt'].name).toBe('a.txt')
      expect(tree.children['a.txt'].isDir).toBe(false)

      expect(tree.children['b.txt']).toBeDefined()
      expect(tree.children['b.txt'].name).toBe('b.txt')
      expect(tree.children['b.txt'].isDir).toBe(false)
    })

    it('creates directory nodes for nested paths', async () => {
      const { buildFileTree } = await import('../src/client/state.js')
      const files = ['src/index.js', 'src/utils/helper.js']
      const tree = buildFileTree(files)

      expect(tree.children['src']).toBeDefined()
      expect(tree.children['src'].isDir).toBe(true)
      expect(tree.children['src'].children['index.js']).toBeDefined()
      expect(tree.children['src'].children['utils']).toBeDefined()
      expect(tree.children['src'].children['utils'].isDir).toBe(true)
      expect(tree.children['src'].children['utils'].children['helper.js']).toBeDefined()
    })

    it('stores correct relative paths', async () => {
      const { buildFileTree } = await import('../src/client/state.js')
      const files = ['src/components/Header.jsx']
      const tree = buildFileTree(files)

      expect(tree.children['src'].path).toBe('src')
      expect(tree.children['src'].children['components'].path).toBe('src/components')
      expect(tree.children['src'].children['components'].children['Header.jsx'].path).toBe('src/components/Header.jsx')
    })
  })
})
