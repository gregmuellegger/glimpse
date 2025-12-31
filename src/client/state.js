/**
 * State management for Glimpse SPA using Preact signals.
 * This module provides reactive state for the application.
 */

import { signal, computed } from '@preact/signals'

const STORAGE_KEY = 'glimpse:sidebar-expanded'

/**
 * Build a tree structure from a flat list of file paths.
 * @param {string[]} files - Flat list of file paths
 * @returns {object} - Tree structure
 */
export function buildFileTree(files) {
  const tree = { name: '', children: {}, isDir: true }

  for (const filePath of files) {
    const parts = filePath.split('/')
    let current = tree

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i]
      const isLast = i === parts.length - 1

      if (!current.children[part]) {
        current.children[part] = {
          name: part,
          path: parts.slice(0, i + 1).join('/'),
          children: {},
          isDir: !isLast,
        }
      }
      current = current.children[part]
    }
  }

  return tree
}

/**
 * Create the currentPath signal initialized from location.pathname.
 * @param {Location} location - window.location or mock
 * @returns {Signal<string>} - Current path signal
 */
export function createCurrentPath(location) {
  return signal(location.pathname)
}

/**
 * Create the files signal initialized as empty array.
 * @returns {Signal<string[]>} - Files signal
 */
export function createFiles() {
  return signal([])
}

/**
 * Create the content signal initialized as null.
 * @returns {Signal<object|null>} - Content signal
 */
export function createContent() {
  return signal(null)
}

/**
 * Create the loading signal initialized as false.
 * @returns {Signal<boolean>} - Loading signal
 */
export function createLoading() {
  return signal(false)
}

/**
 * Create the expandedPaths signal.
 * Loads from localStorage if available, otherwise empty Set.
 * @param {Storage} storage - localStorage or mock
 * @returns {Signal<Set<string>>} - Expanded paths signal
 */
export function createExpandedPaths(storage) {
  let initialSet = new Set()

  try {
    const stored = storage.getItem(STORAGE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored)
      if (Array.isArray(parsed)) {
        initialSet = new Set(parsed)
      }
    }
  } catch {
    // Invalid JSON, use empty set
  }

  return signal(initialSet)
}

/**
 * Persist expandedPaths Set to localStorage.
 * @param {Set<string>} paths - Set of expanded paths
 * @param {Storage} storage - localStorage or mock
 */
export function persistExpandedPaths(paths, storage) {
  const array = Array.from(paths)
  storage.setItem(STORAGE_KEY, JSON.stringify(array))
}

/**
 * Create the fileTree computed signal.
 * Automatically updates when files signal changes.
 * @param {Signal<string[]>} filesSignal - Files signal
 * @returns {ReadonlySignal<object>} - File tree computed signal
 */
export function createFileTree(filesSignal) {
  return computed(() => buildFileTree(filesSignal.value))
}
