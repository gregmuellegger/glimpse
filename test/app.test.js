import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

/**
 * Tests for App component's SPA navigation integration.
 *
 * The refactored App.jsx should:
 * 1. Use signals from state.js for currentPath, files, content, loading
 * 2. Set up navigation handlers from navigation.js on mount
 * 3. Fetch content when currentPath changes
 * 4. Integrate ProgressBar and Content components
 */

describe('App component integration', () => {
  let mockFetch
  let mockWindow
  let mockDocument
  let mockHistory
  let mockStorage

  beforeEach(() => {
    vi.useFakeTimers()
    vi.resetModules()

    // Mock storage
    mockStorage = {}
    globalThis.localStorage = {
      getItem: (key) => mockStorage[key] ?? null,
      setItem: (key, value) => { mockStorage[key] = value },
      removeItem: (key) => { delete mockStorage[key] },
      clear: () => { mockStorage = {} },
    }

    // Mock history
    mockHistory = {
      pushState: vi.fn(),
      replaceState: vi.fn(),
    }

    // Mock window
    mockWindow = {
      location: {
        pathname: '/test/file.md',
        href: 'http://localhost:5050/test/file.md',
        origin: 'http://localhost:5050',
      },
      scrollY: 0,
      scrollTo: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      matchMedia: vi.fn(() => ({
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        matches: false,
      })),
      requestAnimationFrame: vi.fn((cb) => { cb(); return 1 }),
    }

    // Mock document
    mockDocument = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      getElementById: vi.fn(() => null),
    }

    // Mock fetch
    mockFetch = vi.fn()
    globalThis.fetch = mockFetch
  })

  afterEach(() => {
    vi.useRealTimers()
    delete globalThis.localStorage
    delete globalThis.fetch
    delete globalThis.window
  })

  describe('fetchContent function', () => {
    it('fetches content from API with encoded path', async () => {
      // Set up successful response
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          contentType: 'markdown',
          html: '<h1>Test</h1>',
          title: 'test.md',
        }),
      })

      const { fetchContent, createLoading, createContent } = await import('../src/client/app-state.js')
      const loading = createLoading()
      const content = createContent()

      await fetchContent('/test/file.md', { loading, content })

      expect(mockFetch).toHaveBeenCalledWith(
        '/_glimpse/api/content?path=%2Ftest%2Ffile.md'
      )
      expect(content.value).toEqual({
        contentType: 'markdown',
        html: '<h1>Test</h1>',
        title: 'test.md',
      })
      expect(loading.value).toBe(false)
    })

    it('sets loading to true before fetch and false after', async () => {
      let fetchResolve
      mockFetch.mockReturnValueOnce(
        new Promise((resolve) => {
          fetchResolve = resolve
        })
      )

      const { fetchContent, createLoading, createContent } = await import('../src/client/app-state.js')
      const loading = createLoading()
      const content = createContent()

      const promise = fetchContent('/test.md', { loading, content })

      // Loading should be true while waiting
      expect(loading.value).toBe(true)

      // Resolve fetch
      fetchResolve({
        ok: true,
        json: () => Promise.resolve({ contentType: 'markdown', html: '' }),
      })
      await promise

      // Loading should be false after completion
      expect(loading.value).toBe(false)
    })

    it('sets loading to false even on fetch error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      const { fetchContent, createLoading, createContent } = await import('../src/client/app-state.js')
      const loading = createLoading()
      const content = createContent()

      await fetchContent('/test.md', { loading, content })

      expect(loading.value).toBe(false)
    })

    it('handles fetch error by setting error content', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      const { fetchContent, createLoading, createContent } = await import('../src/client/app-state.js')
      const loading = createLoading()
      const content = createContent()

      await fetchContent('/test.md', { loading, content })

      expect(content.value).toEqual({
        contentType: 'error',
        message: 'Network error',
        status: 0,
      })
    })

    it('handles non-ok response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: () => Promise.resolve({
          contentType: 'error',
          message: 'File not found',
          status: 404,
        }),
      })

      const { fetchContent, createLoading, createContent } = await import('../src/client/app-state.js')
      const loading = createLoading()
      const content = createContent()

      await fetchContent('/missing.md', { loading, content })

      expect(content.value).toEqual({
        contentType: 'error',
        message: 'File not found',
        status: 404,
      })
    })

    it('encodes special characters in path', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ contentType: 'markdown', html: '' }),
      })

      const { fetchContent, createLoading, createContent } = await import('../src/client/app-state.js')
      const loading = createLoading()
      const content = createContent()

      await fetchContent('/path with spaces/file.md', { loading, content })

      expect(mockFetch).toHaveBeenCalledWith(
        '/_glimpse/api/content?path=%2Fpath%20with%20spaces%2Ffile.md'
      )
    })
  })

  describe('fetchFiles function', () => {
    it('fetches file list from API', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(['file1.md', 'dir/file2.md']),
      })

      const { fetchFiles, createFiles, createLoading } = await import('../src/client/app-state.js')
      const files = createFiles()
      const loading = createLoading()

      await fetchFiles({ files, loading })

      expect(mockFetch).toHaveBeenCalledWith('/_glimpse/api/files')
      expect(files.value).toEqual(['file1.md', 'dir/file2.md'])
    })

    it('sets loading state during fetch', async () => {
      let fetchResolve
      mockFetch.mockReturnValueOnce(
        new Promise((resolve) => {
          fetchResolve = resolve
        })
      )

      const { fetchFiles, createFiles, createLoading } = await import('../src/client/app-state.js')
      const files = createFiles()
      const loading = createLoading()

      const promise = fetchFiles({ files, loading })

      expect(loading.value).toBe(true)

      fetchResolve({
        ok: true,
        json: () => Promise.resolve([]),
      })
      await promise

      expect(loading.value).toBe(false)
    })

    it('handles fetch error gracefully', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      const { fetchFiles, createFiles, createLoading } = await import('../src/client/app-state.js')
      const files = createFiles()
      const loading = createLoading()

      // Should not throw
      await fetchFiles({ files, loading })

      expect(loading.value).toBe(false)
      // Files should remain empty on error
      expect(files.value).toEqual([])
    })
  })

  describe('createNavigateWithFetch', () => {
    it('creates a navigate function that also fetches content', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ contentType: 'markdown', html: '<p>test</p>' }),
      })

      const { createNavigateWithFetch, createCurrentPath, createContent, createLoading } = await import('../src/client/app-state.js')
      const currentPath = createCurrentPath({ pathname: '/old' })
      const content = createContent()
      const loading = createLoading()

      const scrollPositions = new Map()

      const navigate = createNavigateWithFetch({
        currentPath,
        content,
        loading,
        history: mockHistory,
        window: mockWindow,
        scrollPositions,
      })

      await navigate('/new/file.md')

      // Should update the path signal
      expect(currentPath.value).toBe('/new/file.md')

      // Should push to history
      expect(mockHistory.pushState).toHaveBeenCalledWith({}, '', '/new/file.md')

      // Should fetch content for the new path
      expect(mockFetch).toHaveBeenCalledWith('/_glimpse/api/content?path=%2Fnew%2Ffile.md')
    })

    it('fetches content for back/forward navigation (popstate)', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ contentType: 'markdown', html: '<p>test</p>' }),
      })

      const { createNavigateWithFetch, createCurrentPath, createContent, createLoading } = await import('../src/client/app-state.js')
      const currentPath = createCurrentPath({ pathname: '/old' })
      const content = createContent()
      const loading = createLoading()

      const scrollPositions = new Map()

      const navigate = createNavigateWithFetch({
        currentPath,
        content,
        loading,
        history: mockHistory,
        window: mockWindow,
        scrollPositions,
      })

      // Simulate popstate navigation (skipPush=true)
      await navigate('/restored/path', { skipPush: true, restoreScroll: true })

      // Should not push to history
      expect(mockHistory.pushState).not.toHaveBeenCalled()

      // Should still fetch content
      expect(mockFetch).toHaveBeenCalledWith('/_glimpse/api/content?path=%2Frestored%2Fpath')
    })
  })
})
