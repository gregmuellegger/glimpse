/**
 * Debounce utility for rate-limiting function calls.
 */

/**
 * Creates a debounced version of a function.
 * @template {(...args: any[]) => void} T
 * @param {T} fn - The function to debounce
 * @param {number} delay - Delay in milliseconds
 * @returns {T & { cancel: () => void }}
 */
export function debounce(fn, delay) {
  let timeoutId = null

  const debounced = (...args) => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId)
    }
    timeoutId = setTimeout(() => {
      fn(...args)
      timeoutId = null
    }, delay)
  }

  debounced.cancel = () => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId)
      timeoutId = null
    }
  }

  return debounced
}
