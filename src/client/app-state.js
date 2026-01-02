/**
 * Application state management for SPA functionality.
 * Provides fetch functions for content and files, and navigate wrapper.
 */

import { createCurrentPath, createFiles, createContent, createLoading, createExpandedPaths } from './state.js'
import { createNavigate, createScrollPositions } from './navigation.js'

// Re-export signal creators for convenience
export { createCurrentPath, createFiles, createContent, createLoading, createScrollPositions, createExpandedPaths }

/**
 * Fetch content from the API for a given path.
 * @param {string} path - The path to fetch content for (hash anchors are stripped)
 * @param {{ loading: import('@preact/signals').Signal<boolean>, content: import('@preact/signals').Signal<object|null> }} signals
 */
export async function fetchContent(path, { loading, content }) {
  loading.value = true
  try {
    // Strip hash anchor from path - the API only understands file paths
    const pathWithoutHash = path.split('#')[0]
    const encodedPath = encodeURIComponent(pathWithoutHash)
    const response = await fetch(`/_glimpse/api/content?path=${encodedPath}`)
    const data = await response.json()
    content.value = data
  } catch (err) {
    content.value = {
      contentType: 'error',
      message: err.message,
      status: 0,
    }
  } finally {
    loading.value = false
  }
}

/**
 * Fetch the file list from the API.
 * @param {{ files: import('@preact/signals').Signal<string[]>, loading: import('@preact/signals').Signal<boolean> }} signals
 */
export async function fetchFiles({ files, loading }) {
  loading.value = true
  try {
    const response = await fetch('/_glimpse/api/files')
    if (response.ok) {
      const data = await response.json()
      files.value = data
    }
  } catch {
    // Keep files empty on error
  } finally {
    loading.value = false
  }
}

/**
 * Create a navigate function that also fetches content after navigation.
 * @param {{
 *   currentPath: import('@preact/signals').Signal<string>,
 *   content: import('@preact/signals').Signal<object|null>,
 *   loading: import('@preact/signals').Signal<boolean>,
 *   history: History,
 *   window: Window,
 *   scrollPositions: Map<string, number>,
 * }} deps
 * @returns {(path: string, options?: { replace?: boolean, skipPush?: boolean, restoreScroll?: boolean }) => Promise<void>}
 */
export function createNavigateWithFetch({ currentPath, content, loading, history, window, scrollPositions }) {
  const baseNavigate = createNavigate({ currentPath, history, window, scrollPositions })

  return async (path, options = {}) => {
    // First, perform the navigation (updates URL and signal)
    baseNavigate(path, options)

    // Then fetch content for the new path
    await fetchContent(path, { loading, content })
  }
}
