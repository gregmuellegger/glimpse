/**
 * SPA navigation for Glimpse.
 * Handles URL changes without page reloads using History API.
 */

/**
 * Create a new scroll positions map.
 * @returns {Map<string, number>}
 */
export function createScrollPositions() {
  return new Map()
}

/**
 * Create a navigate function with dependency injection.
 * @param {{
 *   currentPath: import('@preact/signals').Signal<string>,
 *   history: History,
 *   window: Window,
 *   scrollPositions: Map<string, number>,
 * }} deps
 * @returns {(path: string, options?: { replace?: boolean, skipPush?: boolean, restoreScroll?: boolean }) => void}
 */
export function createNavigate({ currentPath, history, window, scrollPositions }) {
  return (path, options = {}) => {
    const { replace = false, skipPush = false, restoreScroll = false } = options

    // Store current scroll position before navigating away
    if (!skipPush) {
      scrollPositions.set(currentPath.value, window.scrollY)
    }

    // Update the signal
    currentPath.value = path

    // Update browser history (unless skipPush, e.g., for popstate)
    if (!skipPush) {
      if (replace) {
        history.replaceState({}, '', path)
      } else {
        history.pushState({}, '', path)
      }
      // Forward navigation scrolls to hash anchor if present, otherwise to top
      const hashIndex = path.indexOf('#')
      if (hashIndex !== -1) {
        const hash = path.slice(hashIndex + 1)
        const element = window.document.getElementById(hash)
        if (element) {
          element.scrollIntoView()
        } else {
          window.scrollTo(0, 0)
        }
      } else {
        window.scrollTo(0, 0)
      }
    } else if (restoreScroll) {
      // Restore scroll position for back/forward navigation
      const savedPosition = scrollPositions.get(path)
      if (savedPosition !== undefined) {
        // Use requestAnimationFrame to ensure DOM has updated
        window.requestAnimationFrame(() => {
          window.scrollTo(0, savedPosition)
        })
      }
    }
  }
}

/**
 * Create a click handler for link interception.
 * @param {{
 *   navigate: (path: string) => void,
 * }} deps
 * @returns {(event: MouseEvent) => void}
 */
export function createClickHandler({ navigate }) {
  return (event) => {
    // Ignore if modifier keys are pressed (open in new tab/window)
    if (event.ctrlKey || event.metaKey || event.shiftKey) {
      return
    }

    // Find the closest link element
    const link = event.target.closest('a[href]')
    if (!link) {
      return
    }

    // Ignore links with target="_blank"
    if (link.target === '_blank') {
      return
    }

    // Ignore links with download attribute
    if (link.hasAttribute('download')) {
      return
    }

    // Get the href
    const href = link.getAttribute('href')
    if (!href) {
      return
    }

    // Ignore hash-only links (let browser handle scroll)
    if (href.startsWith('#')) {
      return
    }

    // Only intercept internal links (starting with /)
    if (!href.startsWith('/')) {
      return
    }

    // Intercept the navigation
    event.preventDefault()
    navigate(href)
  }
}

/**
 * Create a popstate handler for browser back/forward.
 * @param {{
 *   navigate: (path: string, options?: object) => void,
 *   location: Location,
 * }} deps
 * @returns {() => void}
 */
export function createPopstateHandler({ navigate, location }) {
  return () => {
    navigate(location.pathname, { skipPush: true, restoreScroll: true })
  }
}

/**
 * Set up navigation event handlers.
 * @param {{
 *   currentPath: import('@preact/signals').Signal<string>,
 *   history: History,
 *   window: Window,
 *   document: Document,
 *   scrollPositions: Map<string, number>,
 * }} deps
 * @returns {() => void} Cleanup function
 */
export function setupNavigationHandlers({ currentPath, history, window, document, scrollPositions }) {
  const navigate = createNavigate({ currentPath, history, window, scrollPositions })
  const clickHandler = createClickHandler({ navigate })
  const popstateHandler = createPopstateHandler({ navigate, location: window.location })

  // Attach handlers
  document.addEventListener('click', clickHandler)
  window.addEventListener('popstate', popstateHandler)

  // Return cleanup function
  return () => {
    document.removeEventListener('click', clickHandler)
    window.removeEventListener('popstate', popstateHandler)
  }
}
