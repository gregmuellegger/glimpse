/**
 * File watcher module for live reload functionality.
 * Uses chokidar to watch for file changes and notifies connected clients.
 */

import chokidar from 'chokidar'
import { relative } from 'node:path'

/**
 * Check if a path should trigger a notification based on exclude patterns.
 * @param {string} filePath - The file path to check (relative or absolute)
 * @param {string[]} excludePatterns - Patterns to exclude
 * @returns {boolean} - True if the path should trigger notification
 */
export function shouldNotifyPath(filePath, excludePatterns) {
  // Split path into segments
  const segments = filePath.split(/[/\\]/).filter(Boolean)

  for (const segment of segments) {
    for (const pattern of excludePatterns) {
      // Exact match
      if (segment === pattern) return false
      // Match .env prefix (e.g., .env.local, .env.production)
      if (pattern === '.env' && segment.startsWith('.env')) return false
    }
  }

  return true
}

/**
 * Create a file watcher for the given root path.
 * @param {{
 *   rootPath: string,
 *   excludePatterns: string[],
 *   onFileChange: (event: { type: 'change' | 'add' | 'unlink', path: string }) => void
 * }} options
 * @returns {{ close: () => Promise<void> }}
 */
export function createFileWatcher({ rootPath, excludePatterns, onFileChange }) {
  // Build ignored patterns for chokidar
  const ignored = excludePatterns.map((pattern) => {
    // Convert simple patterns to glob-like patterns for chokidar
    return `**/${pattern}/**`
  })

  // Also ignore the patterns at root level
  const ignoredWithRoot = [...ignored, ...excludePatterns.map((p) => `${p}/**`)]

  const watcher = chokidar.watch(rootPath, {
    ignored: ignoredWithRoot,
    persistent: true,
    ignoreInitial: true,
    // Use polling for better cross-platform compatibility in containers
    usePolling: false,
    // Stabilize events to avoid duplicates
    awaitWriteFinish: {
      stabilityThreshold: 50,
      pollInterval: 10,
    },
  })

  /**
   * Handle file events and convert to relative paths.
   * @param {'change' | 'add' | 'unlink'} type
   * @param {string} absolutePath
   */
  function handleEvent(type, absolutePath) {
    const relativePath = relative(rootPath, absolutePath)

    // Double-check exclusion (chokidar's ignored might not catch everything)
    if (!shouldNotifyPath(relativePath, excludePatterns)) {
      return
    }

    // Convert to URL-style path with leading slash
    const urlPath = '/' + relativePath.split(/[\\]/).join('/')

    onFileChange({ type, path: urlPath })
  }

  watcher.on('change', (path) => handleEvent('change', path))
  watcher.on('add', (path) => handleEvent('add', path))
  watcher.on('unlink', (path) => handleEvent('unlink', path))

  return {
    close: () => watcher.close(),
  }
}
