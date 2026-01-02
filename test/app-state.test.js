import { describe, it, expect, vi, beforeEach } from 'vitest'
import { signal } from '@preact/signals'

describe('app-state', () => {
  describe('fetchContent', () => {
    beforeEach(() => {
      vi.restoreAllMocks()
    })

    it('strips hash anchor from path before fetching content', async () => {
      const { fetchContent } = await import('../src/client/app-state.js')
      const loading = { value: false }
      const content = { value: null }

      // Mock fetch to capture the URL called
      const fetchSpy = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ contentType: 'markdown', html: '<p>test</p>' }),
        })
      )
      vi.stubGlobal('fetch', fetchSpy)

      await fetchContent('/src/file.js#L42', { loading, content })

      // Should call API without the hash anchor
      expect(fetchSpy).toHaveBeenCalledWith('/_glimpse/api/content?path=%2Fsrc%2Ffile.js')
    })

    it('handles paths without hash anchor normally', async () => {
      const { fetchContent } = await import('../src/client/app-state.js')
      const loading = { value: false }
      const content = { value: null }

      const fetchSpy = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ contentType: 'markdown', html: '<p>test</p>' }),
        })
      )
      vi.stubGlobal('fetch', fetchSpy)

      await fetchContent('/docs/readme.md', { loading, content })

      expect(fetchSpy).toHaveBeenCalledWith('/_glimpse/api/content?path=%2Fdocs%2Freadme.md')
    })

    it('sets loading to true during fetch and false after', async () => {
      const { fetchContent } = await import('../src/client/app-state.js')
      const loading = { value: false }
      const content = { value: null }

      vi.stubGlobal(
        'fetch',
        vi.fn(() =>
          Promise.resolve({
            ok: true,
            json: () => Promise.resolve({ contentType: 'code', content: 'test' }),
          })
        )
      )

      const promise = fetchContent('/file.js', { loading, content })
      // Loading should be true immediately
      expect(loading.value).toBe(true)

      await promise
      // Loading should be false after completion
      expect(loading.value).toBe(false)
    })

    it('sets content from successful API response', async () => {
      const { fetchContent } = await import('../src/client/app-state.js')
      const loading = { value: false }
      const content = { value: null }

      const expectedContent = { contentType: 'markdown', html: '<h1>Hello</h1>' }
      vi.stubGlobal(
        'fetch',
        vi.fn(() =>
          Promise.resolve({
            ok: true,
            json: () => Promise.resolve(expectedContent),
          })
        )
      )

      await fetchContent('/readme.md', { loading, content })

      expect(content.value).toEqual(expectedContent)
    })

    it('sets error content on fetch failure', async () => {
      const { fetchContent } = await import('../src/client/app-state.js')
      const loading = { value: false }
      const content = { value: null }

      vi.stubGlobal(
        'fetch',
        vi.fn(() => Promise.reject(new Error('Network error')))
      )

      await fetchContent('/file.md', { loading, content })

      expect(content.value.contentType).toBe('error')
      expect(content.value.message).toBe('Network error')
    })
  })

  describe('createNavigateWithFetch', () => {
    beforeEach(() => {
      vi.restoreAllMocks()
    })

    it('strips hash from path when fetching content but keeps it for URL', async () => {
      const { createNavigateWithFetch } = await import('../src/client/app-state.js')

      const currentPath = signal('/')
      const content = { value: null }
      const loading = { value: false }
      const scrollPositions = new Map()
      const mockHistory = {
        pushState: vi.fn(),
        replaceState: vi.fn(),
      }
      const mockWindow = {
        scrollY: 0,
        scrollTo: vi.fn(),
        document: {
          getElementById: vi.fn(() => null),
        },
      }

      const fetchSpy = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ contentType: 'code', content: 'test' }),
        })
      )
      vi.stubGlobal('fetch', fetchSpy)

      const navigate = createNavigateWithFetch({
        currentPath,
        content,
        loading,
        history: mockHistory,
        window: mockWindow,
        scrollPositions,
      })

      await navigate('/src/file.js#L42')

      // URL should include the hash
      expect(mockHistory.pushState).toHaveBeenCalledWith({}, '', '/src/file.js#L42')

      // But fetch should NOT include the hash
      expect(fetchSpy).toHaveBeenCalledWith('/_glimpse/api/content?path=%2Fsrc%2Ffile.js')
    })
  })
})
