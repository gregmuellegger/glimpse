import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  createLiveReloadClient,
  shouldReloadForPath,
  preserveScrollPosition,
} from '../src/client/live-reload.js'

describe('shouldReloadForPath', () => {
  it('returns true when change path matches current path', () => {
    expect(shouldReloadForPath('/docs/readme.md', '/docs/readme.md')).toBe(true)
  })

  it('returns false when paths differ', () => {
    expect(shouldReloadForPath('/docs/readme.md', '/docs/other.md')).toBe(false)
  })

  it('handles paths with and without leading slash', () => {
    expect(shouldReloadForPath('/docs/readme.md', 'docs/readme.md')).toBe(true)
    expect(shouldReloadForPath('docs/readme.md', '/docs/readme.md')).toBe(true)
  })

  it('returns false for empty current path unless change is for root index', () => {
    // Empty path means viewing root index
    expect(shouldReloadForPath('/README.md', '')).toBe(true)
    expect(shouldReloadForPath('/index.md', '')).toBe(true)
    expect(shouldReloadForPath('/index.html', '')).toBe(true)
    expect(shouldReloadForPath('/other.md', '')).toBe(false)
  })

  it('handles trailing slashes correctly', () => {
    expect(shouldReloadForPath('/docs/', '/docs')).toBe(true)
    expect(shouldReloadForPath('/docs', '/docs/')).toBe(true)
  })
})

describe('preserveScrollPosition', () => {
  it('saves and restores scroll position', () => {
    const contentArea = {
      scrollTop: 0,
    }

    // Save position
    const savedPosition = preserveScrollPosition.save(contentArea)
    contentArea.scrollTop = 500

    // Change to what was saved
    expect(savedPosition).toBe(0)

    // Restore
    preserveScrollPosition.restore(contentArea, 500)
    expect(contentArea.scrollTop).toBe(500)
  })

  it('handles null content area gracefully', () => {
    expect(preserveScrollPosition.save(null)).toBe(0)
    expect(() => preserveScrollPosition.restore(null, 100)).not.toThrow()
  })
})

describe('createLiveReloadClient', () => {
  let mockWebSocket
  let mockWebSocketClass
  let originalWebSocket

  beforeEach(() => {
    // Mock WebSocket
    mockWebSocket = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      close: vi.fn(),
      readyState: 1, // OPEN
    }

    mockWebSocketClass = vi.fn(() => mockWebSocket)
    mockWebSocketClass.CONNECTING = 0
    mockWebSocketClass.OPEN = 1
    mockWebSocketClass.CLOSING = 2
    mockWebSocketClass.CLOSED = 3

    originalWebSocket = globalThis.WebSocket
    globalThis.WebSocket = mockWebSocketClass
  })

  afterEach(() => {
    globalThis.WebSocket = originalWebSocket
  })

  it('creates WebSocket connection to correct URL', () => {
    const client = createLiveReloadClient({
      wsUrl: 'ws://localhost:3000/_glimpse/ws',
      onFileChange: vi.fn(),
      onFileAdd: vi.fn(),
      onFileUnlink: vi.fn(),
    })

    expect(mockWebSocketClass).toHaveBeenCalledWith('ws://localhost:3000/_glimpse/ws')
  })

  it('registers message event listener', () => {
    const client = createLiveReloadClient({
      wsUrl: 'ws://localhost:3000/_glimpse/ws',
      onFileChange: vi.fn(),
      onFileAdd: vi.fn(),
      onFileUnlink: vi.fn(),
    })

    expect(mockWebSocket.addEventListener).toHaveBeenCalledWith('message', expect.any(Function))
  })

  it('calls onFileChange for change messages', () => {
    const onFileChange = vi.fn()

    const client = createLiveReloadClient({
      wsUrl: 'ws://localhost:3000/_glimpse/ws',
      onFileChange,
      onFileAdd: vi.fn(),
      onFileUnlink: vi.fn(),
    })

    // Get the message handler
    const messageHandler = mockWebSocket.addEventListener.mock.calls.find(
      (call) => call[0] === 'message'
    )[1]

    // Simulate message event
    messageHandler({
      data: JSON.stringify({ type: 'change', path: '/docs/readme.md' }),
    })

    expect(onFileChange).toHaveBeenCalledWith('/docs/readme.md')
  })

  it('calls onFileAdd for add messages', () => {
    const onFileAdd = vi.fn()

    const client = createLiveReloadClient({
      wsUrl: 'ws://localhost:3000/_glimpse/ws',
      onFileChange: vi.fn(),
      onFileAdd,
      onFileUnlink: vi.fn(),
    })

    // Get the message handler
    const messageHandler = mockWebSocket.addEventListener.mock.calls.find(
      (call) => call[0] === 'message'
    )[1]

    // Simulate message event
    messageHandler({
      data: JSON.stringify({ type: 'add', path: '/docs/new-file.md' }),
    })

    expect(onFileAdd).toHaveBeenCalledWith('/docs/new-file.md')
  })

  it('calls onFileUnlink for unlink messages', () => {
    const onFileUnlink = vi.fn()

    const client = createLiveReloadClient({
      wsUrl: 'ws://localhost:3000/_glimpse/ws',
      onFileChange: vi.fn(),
      onFileAdd: vi.fn(),
      onFileUnlink,
    })

    // Get the message handler
    const messageHandler = mockWebSocket.addEventListener.mock.calls.find(
      (call) => call[0] === 'message'
    )[1]

    // Simulate message event
    messageHandler({
      data: JSON.stringify({ type: 'unlink', path: '/docs/deleted.md' }),
    })

    expect(onFileUnlink).toHaveBeenCalledWith('/docs/deleted.md')
  })

  it('provides disconnect method', () => {
    const client = createLiveReloadClient({
      wsUrl: 'ws://localhost:3000/_glimpse/ws',
      onFileChange: vi.fn(),
      onFileAdd: vi.fn(),
      onFileUnlink: vi.fn(),
    })

    expect(typeof client.disconnect).toBe('function')

    client.disconnect()
    expect(mockWebSocket.close).toHaveBeenCalled()
  })

  it('handles reconnection on close', async () => {
    vi.useFakeTimers()

    const onFileChange = vi.fn()

    const client = createLiveReloadClient({
      wsUrl: 'ws://localhost:3000/_glimpse/ws',
      onFileChange,
      onFileAdd: vi.fn(),
      onFileUnlink: vi.fn(),
    })

    // Get the close handler
    const closeHandler = mockWebSocket.addEventListener.mock.calls.find(
      (call) => call[0] === 'close'
    )[1]

    // Initial call count
    expect(mockWebSocketClass).toHaveBeenCalledTimes(1)

    // Simulate close event
    closeHandler()

    // Fast-forward reconnect delay
    await vi.advanceTimersByTimeAsync(1000)

    // Should have attempted reconnection
    expect(mockWebSocketClass).toHaveBeenCalledTimes(2)

    vi.useRealTimers()
  })

  it('handles JSON parse errors gracefully', () => {
    const onFileChange = vi.fn()

    const client = createLiveReloadClient({
      wsUrl: 'ws://localhost:3000/_glimpse/ws',
      onFileChange,
      onFileAdd: vi.fn(),
      onFileUnlink: vi.fn(),
    })

    // Get the message handler
    const messageHandler = mockWebSocket.addEventListener.mock.calls.find(
      (call) => call[0] === 'message'
    )[1]

    // Simulate malformed message - should not throw
    expect(() => {
      messageHandler({ data: 'not valid json' })
    }).not.toThrow()

    expect(onFileChange).not.toHaveBeenCalled()
  })
})
