/**
 * Client-side live reload functionality.
 * Connects to WebSocket server and handles file change notifications.
 */

// Index files that affect root path
const ROOT_INDEX_FILES = ['README.md', 'index.md', 'index.html']

/**
 * Check if a changed file path should trigger a reload for the current path.
 * @param {string} changedPath - The path that changed (from WebSocket message)
 * @param {string} currentPath - The current URL path being viewed
 * @returns {boolean} - True if the current page should reload
 */
export function shouldReloadForPath(changedPath, currentPath) {
  // Normalize paths: remove leading/trailing slashes for comparison
  const normChanged = changedPath.replace(/^\/+|\/+$/g, '')
  const normCurrent = currentPath.replace(/^\/+|\/+$/g, '')

  // Direct match
  if (normChanged === normCurrent) {
    return true
  }

  // Empty current path means viewing root - check for index files
  if (normCurrent === '') {
    const fileName = normChanged.split('/').pop()
    return ROOT_INDEX_FILES.includes(fileName)
  }

  return false
}

/**
 * Scroll position preservation utilities.
 */
export const preserveScrollPosition = {
  /**
   * Save the current scroll position.
   * @param {Element|null} element - The scrollable element
   * @returns {number} - The saved scroll position
   */
  save(element) {
    if (!element) return 0
    return element.scrollTop
  },

  /**
   * Restore a saved scroll position.
   * @param {Element|null} element - The scrollable element
   * @param {number} position - The position to restore
   */
  restore(element, position) {
    if (!element) return
    element.scrollTop = position
  },
}

/**
 * Create a live reload WebSocket client.
 * @param {{
 *   wsUrl: string,
 *   onFileChange: (path: string) => void,
 *   onFileAdd: (path: string) => void,
 *   onFileUnlink: (path: string) => void,
 *   reconnectDelay?: number
 * }} options
 * @returns {{ disconnect: () => void }}
 */
export function createLiveReloadClient({
  wsUrl,
  onFileChange,
  onFileAdd,
  onFileUnlink,
  reconnectDelay = 1000,
}) {
  let ws = null
  let shouldReconnect = true

  function connect() {
    ws = new WebSocket(wsUrl)

    ws.addEventListener('message', (event) => {
      try {
        const message = JSON.parse(event.data)

        switch (message.type) {
          case 'change':
            onFileChange(message.path)
            break
          case 'add':
            onFileAdd(message.path)
            break
          case 'unlink':
            onFileUnlink(message.path)
            break
        }
      } catch {
        // Ignore malformed messages
      }
    })

    ws.addEventListener('close', () => {
      if (shouldReconnect) {
        setTimeout(connect, reconnectDelay)
      }
    })

    ws.addEventListener('error', () => {
      // Error handling - the close event will handle reconnection
    })
  }

  connect()

  return {
    disconnect() {
      shouldReconnect = false
      if (ws) {
        ws.close()
      }
    },
  }
}

/**
 * Get the WebSocket URL based on current location.
 * @returns {string}
 */
export function getWebSocketUrl() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.host}/_glimpse/ws`
}
