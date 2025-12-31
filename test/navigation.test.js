import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { signal } from '@preact/signals'

describe('navigation', () => {
  let mockHistory
  let mockWindow
  let scrollPositions

  beforeEach(() => {
    // Reset scroll positions map
    scrollPositions = new Map()

    // Mock history
    mockHistory = {
      pushState: vi.fn(),
      replaceState: vi.fn(),
    }

    // Mock window
    mockWindow = {
      scrollY: 100,
      scrollTo: vi.fn(),
      location: { pathname: '/initial' },
    }
  })

  describe('navigate', () => {
    it('updates currentPath signal to the new path', async () => {
      const { createNavigate } = await import('../src/client/navigation.js')
      const currentPath = signal('/old')
      const navigate = createNavigate({
        currentPath,
        history: mockHistory,
        window: mockWindow,
        scrollPositions,
      })

      navigate('/new/path.md')

      expect(currentPath.value).toBe('/new/path.md')
    })

    it('calls history.pushState by default', async () => {
      const { createNavigate } = await import('../src/client/navigation.js')
      const currentPath = signal('/old')
      const navigate = createNavigate({
        currentPath,
        history: mockHistory,
        window: mockWindow,
        scrollPositions,
      })

      navigate('/new/path.md')

      expect(mockHistory.pushState).toHaveBeenCalledWith({}, '', '/new/path.md')
      expect(mockHistory.replaceState).not.toHaveBeenCalled()
    })

    it('calls history.replaceState when options.replace is true', async () => {
      const { createNavigate } = await import('../src/client/navigation.js')
      const currentPath = signal('/old')
      const navigate = createNavigate({
        currentPath,
        history: mockHistory,
        window: mockWindow,
        scrollPositions,
      })

      navigate('/new/path.md', { replace: true })

      expect(mockHistory.replaceState).toHaveBeenCalledWith({}, '', '/new/path.md')
      expect(mockHistory.pushState).not.toHaveBeenCalled()
    })

    it('does not touch history when options.skipPush is true', async () => {
      const { createNavigate } = await import('../src/client/navigation.js')
      const currentPath = signal('/old')
      const navigate = createNavigate({
        currentPath,
        history: mockHistory,
        window: mockWindow,
        scrollPositions,
      })

      navigate('/new/path.md', { skipPush: true })

      expect(mockHistory.pushState).not.toHaveBeenCalled()
      expect(mockHistory.replaceState).not.toHaveBeenCalled()
    })

    it('stores current scroll position before navigating', async () => {
      const { createNavigate } = await import('../src/client/navigation.js')
      const currentPath = signal('/current')
      mockWindow.scrollY = 500
      const navigate = createNavigate({
        currentPath,
        history: mockHistory,
        window: mockWindow,
        scrollPositions,
      })

      navigate('/new/path.md')

      expect(scrollPositions.get('/current')).toBe(500)
    })

    it('restores scroll position when options.restoreScroll is true', async () => {
      const { createNavigate } = await import('../src/client/navigation.js')
      const currentPath = signal('/current')
      scrollPositions.set('/old', 250)

      // Mock requestAnimationFrame
      const rafCallback = vi.fn((cb) => cb())
      const windowWithRaf = {
        ...mockWindow,
        requestAnimationFrame: rafCallback,
      }

      const navigate = createNavigate({
        currentPath,
        history: mockHistory,
        window: windowWithRaf,
        scrollPositions,
      })

      navigate('/old', { skipPush: true, restoreScroll: true })

      // Verify scroll was restored via requestAnimationFrame
      expect(currentPath.value).toBe('/old')
      expect(rafCallback).toHaveBeenCalled()
      expect(windowWithRaf.scrollTo).toHaveBeenCalledWith(0, 250)
    })

    it('scrolls to top for forward navigation (regular clicks)', async () => {
      const { createNavigate } = await import('../src/client/navigation.js')
      const currentPath = signal('/current')
      const navigate = createNavigate({
        currentPath,
        history: mockHistory,
        window: mockWindow,
        scrollPositions,
      })

      navigate('/new/path.md')

      // Forward nav should scroll to top
      expect(mockWindow.scrollTo).toHaveBeenCalledWith(0, 0)
    })

    it('scrolls to hash anchor element when path contains hash', async () => {
      const { createNavigate } = await import('../src/client/navigation.js')
      const currentPath = signal('/current')

      // Mock element with matching ID
      const mockElement = {
        scrollIntoView: vi.fn(),
      }
      const mockDocument = {
        getElementById: vi.fn((id) => (id === 'section-heading' ? mockElement : null)),
      }

      const windowWithDocument = {
        ...mockWindow,
        document: mockDocument,
      }

      const navigate = createNavigate({
        currentPath,
        history: mockHistory,
        window: windowWithDocument,
        scrollPositions,
      })

      navigate('/page.md#section-heading')

      // Should scroll to the element, not to top
      expect(mockElement.scrollIntoView).toHaveBeenCalled()
      expect(mockWindow.scrollTo).not.toHaveBeenCalled()
    })

    it('scrolls to top when hash anchor element is not found', async () => {
      const { createNavigate } = await import('../src/client/navigation.js')
      const currentPath = signal('/current')

      // Mock document that returns null for getElementById
      const mockDocument = {
        getElementById: vi.fn(() => null),
      }

      const windowWithDocument = {
        ...mockWindow,
        document: mockDocument,
      }

      const navigate = createNavigate({
        currentPath,
        history: mockHistory,
        window: windowWithDocument,
        scrollPositions,
      })

      navigate('/page.md#nonexistent-section')

      // Should fall back to scrolling to top
      expect(mockDocument.getElementById).toHaveBeenCalledWith('nonexistent-section')
      expect(windowWithDocument.scrollTo).toHaveBeenCalledWith(0, 0)
    })

    it('does not scroll to top when skipPush and restoreScroll are set', async () => {
      const { createNavigate } = await import('../src/client/navigation.js')
      const currentPath = signal('/current')
      const navigate = createNavigate({
        currentPath,
        history: mockHistory,
        window: mockWindow,
        scrollPositions,
      })

      navigate('/old', { skipPush: true, restoreScroll: true })

      // Should not scroll to top - will restore instead
      expect(mockWindow.scrollTo).not.toHaveBeenCalledWith(0, 0)
    })
  })

  describe('createClickHandler', () => {
    let currentPath

    beforeEach(() => {
      currentPath = signal('/initial')
    })

    it('intercepts clicks on internal links', async () => {
      const { createClickHandler } = await import('../src/client/navigation.js')
      const navigate = vi.fn()
      const handler = createClickHandler({ navigate })

      const mockEvent = {
        target: createMockLink('/some/file.md'),
        preventDefault: vi.fn(),
        ctrlKey: false,
        metaKey: false,
      }

      handler(mockEvent)

      expect(mockEvent.preventDefault).toHaveBeenCalled()
      expect(navigate).toHaveBeenCalledWith('/some/file.md')
    })

    it('ignores Ctrl+click (let browser handle open-in-new-tab)', async () => {
      const { createClickHandler } = await import('../src/client/navigation.js')
      const navigate = vi.fn()
      const handler = createClickHandler({ navigate })

      const mockEvent = {
        target: createMockLink('/some/file.md'),
        preventDefault: vi.fn(),
        ctrlKey: true,
        metaKey: false,
      }

      handler(mockEvent)

      expect(mockEvent.preventDefault).not.toHaveBeenCalled()
      expect(navigate).not.toHaveBeenCalled()
    })

    it('ignores Meta+click (Cmd+click on Mac)', async () => {
      const { createClickHandler } = await import('../src/client/navigation.js')
      const navigate = vi.fn()
      const handler = createClickHandler({ navigate })

      const mockEvent = {
        target: createMockLink('/some/file.md'),
        preventDefault: vi.fn(),
        ctrlKey: false,
        metaKey: true,
      }

      handler(mockEvent)

      expect(mockEvent.preventDefault).not.toHaveBeenCalled()
      expect(navigate).not.toHaveBeenCalled()
    })

    it('ignores Shift+click (open in new window)', async () => {
      const { createClickHandler } = await import('../src/client/navigation.js')
      const navigate = vi.fn()
      const handler = createClickHandler({ navigate })

      const mockEvent = {
        target: createMockLink('/some/file.md'),
        preventDefault: vi.fn(),
        ctrlKey: false,
        metaKey: false,
        shiftKey: true,
      }

      handler(mockEvent)

      expect(mockEvent.preventDefault).not.toHaveBeenCalled()
      expect(navigate).not.toHaveBeenCalled()
    })

    it('ignores links with target="_blank"', async () => {
      const { createClickHandler } = await import('../src/client/navigation.js')
      const navigate = vi.fn()
      const handler = createClickHandler({ navigate })

      const link = createMockLink('/some/file.md', { target: '_blank' })

      const mockEvent = {
        target: link,
        preventDefault: vi.fn(),
        ctrlKey: false,
        metaKey: false,
      }

      handler(mockEvent)

      expect(mockEvent.preventDefault).not.toHaveBeenCalled()
      expect(navigate).not.toHaveBeenCalled()
    })

    it('ignores links with download attribute', async () => {
      const { createClickHandler } = await import('../src/client/navigation.js')
      const navigate = vi.fn()
      const handler = createClickHandler({ navigate })

      const link = createMockLink('/some/file.md', { download: true })

      const mockEvent = {
        target: link,
        preventDefault: vi.fn(),
        ctrlKey: false,
        metaKey: false,
      }

      handler(mockEvent)

      expect(mockEvent.preventDefault).not.toHaveBeenCalled()
      expect(navigate).not.toHaveBeenCalled()
    })

    it('ignores external links (not starting with /)', async () => {
      const { createClickHandler } = await import('../src/client/navigation.js')
      const navigate = vi.fn()
      const handler = createClickHandler({ navigate })

      const mockEvent = {
        target: createMockLink('https://example.com/page'),
        preventDefault: vi.fn(),
        ctrlKey: false,
        metaKey: false,
      }

      handler(mockEvent)

      expect(mockEvent.preventDefault).not.toHaveBeenCalled()
      expect(navigate).not.toHaveBeenCalled()
    })

    it('ignores clicks on non-link elements', async () => {
      const { createClickHandler } = await import('../src/client/navigation.js')
      const navigate = vi.fn()
      const handler = createClickHandler({ navigate })

      const mockEvent = {
        target: { tagName: 'DIV', closest: () => null },
        preventDefault: vi.fn(),
        ctrlKey: false,
        metaKey: false,
      }

      handler(mockEvent)

      expect(mockEvent.preventDefault).not.toHaveBeenCalled()
      expect(navigate).not.toHaveBeenCalled()
    })

    it('finds link via closest() for nested elements', async () => {
      const { createClickHandler } = await import('../src/client/navigation.js')
      const navigate = vi.fn()
      const handler = createClickHandler({ navigate })

      const link = createMockLink('/some/file.md')
      const span = {
        tagName: 'SPAN',
        closest: (selector) => (selector === 'a[href]' ? link : null),
      }

      const mockEvent = {
        target: span,
        preventDefault: vi.fn(),
        ctrlKey: false,
        metaKey: false,
      }

      handler(mockEvent)

      expect(mockEvent.preventDefault).toHaveBeenCalled()
      expect(navigate).toHaveBeenCalledWith('/some/file.md')
    })

    it('handles hash-only links by not navigating (just scroll)', async () => {
      const { createClickHandler } = await import('../src/client/navigation.js')
      const navigate = vi.fn()
      const handler = createClickHandler({ navigate })

      const mockEvent = {
        target: createMockLink('#section'),
        preventDefault: vi.fn(),
        ctrlKey: false,
        metaKey: false,
      }

      handler(mockEvent)

      // Hash-only links should be handled by browser
      expect(navigate).not.toHaveBeenCalled()
      expect(mockEvent.preventDefault).not.toHaveBeenCalled()
    })
  })

  describe('createPopstateHandler', () => {
    it('calls navigate with skipPush and restoreScroll options', async () => {
      const { createPopstateHandler } = await import('../src/client/navigation.js')
      const navigate = vi.fn()
      const mockLocation = { pathname: '/restored/path' }
      const handler = createPopstateHandler({ navigate, location: mockLocation })

      handler()

      expect(navigate).toHaveBeenCalledWith('/restored/path', {
        skipPush: true,
        restoreScroll: true,
      })
    })
  })

  describe('setupNavigationHandlers', () => {
    it('attaches click handler to document', async () => {
      const { setupNavigationHandlers } = await import('../src/client/navigation.js')
      const mockDocument = {
        addEventListener: vi.fn(),
      }
      const windowWithListeners = {
        ...mockWindow,
        addEventListener: vi.fn(),
      }
      const currentPath = signal('/initial')

      setupNavigationHandlers({
        currentPath,
        history: mockHistory,
        window: windowWithListeners,
        document: mockDocument,
        scrollPositions,
      })

      expect(mockDocument.addEventListener).toHaveBeenCalledWith(
        'click',
        expect.any(Function),
      )
    })

    it('attaches popstate handler to window', async () => {
      const { setupNavigationHandlers } = await import('../src/client/navigation.js')
      const mockDocument = {
        addEventListener: vi.fn(),
      }
      const addEventListenerSpy = vi.fn()
      const windowWithSpy = {
        ...mockWindow,
        addEventListener: addEventListenerSpy,
      }
      const currentPath = signal('/initial')

      setupNavigationHandlers({
        currentPath,
        history: mockHistory,
        window: windowWithSpy,
        document: mockDocument,
        scrollPositions,
      })

      expect(addEventListenerSpy).toHaveBeenCalledWith(
        'popstate',
        expect.any(Function),
      )
    })

    it('returns cleanup function to remove handlers', async () => {
      const { setupNavigationHandlers } = await import('../src/client/navigation.js')
      const mockDocument = {
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }
      const addEventListenerSpy = vi.fn()
      const removeEventListenerSpy = vi.fn()
      const windowWithSpy = {
        ...mockWindow,
        addEventListener: addEventListenerSpy,
        removeEventListener: removeEventListenerSpy,
      }
      const currentPath = signal('/initial')

      const cleanup = setupNavigationHandlers({
        currentPath,
        history: mockHistory,
        window: windowWithSpy,
        document: mockDocument,
        scrollPositions,
      })

      cleanup()

      expect(mockDocument.removeEventListener).toHaveBeenCalledWith(
        'click',
        expect.any(Function),
      )
      expect(removeEventListenerSpy).toHaveBeenCalledWith(
        'popstate',
        expect.any(Function),
      )
    })
  })

  describe('scrollPositions map', () => {
    it('preserves scroll positions across multiple navigations', async () => {
      const { createNavigate } = await import('../src/client/navigation.js')
      const currentPath = signal('/page1')
      const navigate = createNavigate({
        currentPath,
        history: mockHistory,
        window: mockWindow,
        scrollPositions,
      })

      // Navigate from page1 (at scroll 100)
      mockWindow.scrollY = 100
      navigate('/page2')
      expect(scrollPositions.get('/page1')).toBe(100)

      // Navigate from page2 (at scroll 500)
      currentPath.value = '/page2'
      mockWindow.scrollY = 500
      navigate('/page3')
      expect(scrollPositions.get('/page2')).toBe(500)

      // Both positions are preserved
      expect(scrollPositions.get('/page1')).toBe(100)
      expect(scrollPositions.get('/page2')).toBe(500)
    })
  })

  describe('createScrollPositions', () => {
    it('creates a new Map', async () => {
      const { createScrollPositions } = await import('../src/client/navigation.js')
      const positions = createScrollPositions()

      expect(positions).toBeInstanceOf(Map)
      expect(positions.size).toBe(0)
    })
  })
})

// Helper to create mock link elements
function createMockLink(href, options = {}) {
  const link = {
    tagName: 'A',
    getAttribute: (attr) => (attr === 'href' ? href : null),
    hasAttribute: (attr) => {
      if (attr === 'href') return true
      if (attr === 'download' && options.download) return true
      return false
    },
    target: options.target || '',
    closest: null, // set below
  }
  // Return self when closest is called
  link.closest = (selector) => (selector === 'a[href]' ? link : null)
  return link
}
