/**
 * Content width settings for Glimpse.
 * Manages the max-width of the content container.
 */

export const DEFAULT_WIDTH = 800
export const MIN_WIDTH = 500
export const MAX_WIDTH = 2000
export const STORAGE_KEY = 'glimpse-content-width'

/**
 * Clamp a value between min and max.
 * @param {number} value
 * @returns {number}
 */
function clamp(value) {
  return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, value))
}

/**
 * Get stored width from localStorage.
 * @param {Storage} storage - localStorage-like object
 * @returns {number}
 */
export function getStoredWidth(storage) {
  const stored = storage.getItem(STORAGE_KEY)
  if (!stored) return DEFAULT_WIDTH

  const parsed = parseInt(stored, 10)
  if (isNaN(parsed)) return DEFAULT_WIDTH

  return clamp(parsed)
}

/**
 * Store width in localStorage.
 * @param {number} width - Width value to store
 * @param {Storage} storage - localStorage-like object
 */
export function setStoredWidth(width, storage) {
  const clamped = clamp(width)
  storage.setItem(STORAGE_KEY, String(clamped))
}

/**
 * Apply width to the document via CSS variable.
 * @param {number} width - Width value to apply
 * @param {Document} doc - Document object
 */
export function applyWidth(width, doc) {
  const clamped = clamp(width)
  doc.documentElement.style.setProperty('--content-max-width', `${clamped}px`)
}
