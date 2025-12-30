/**
 * Keyboard shortcut handling for Glimpse.
 */

/**
 * Check if an element is an input-like element.
 * @param {Element} element
 * @returns {boolean}
 */
export function isInputElement(element) {
  const tagName = element.tagName
  if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') {
    return true
  }
  return element.isContentEditable === true
}

/**
 * Determine if a shortcut should be handled given the current event.
 * @param {KeyboardEvent} event
 * @param {boolean} requiresModifier - Whether the shortcut requires Ctrl/Cmd
 * @returns {boolean}
 */
export function shouldHandleShortcut(event, requiresModifier) {
  const inInput = isInputElement(event.target)

  // Shortcuts requiring modifiers work even in inputs
  if (requiresModifier && (event.ctrlKey || event.metaKey)) {
    return true
  }

  // Plain key shortcuts only work outside inputs
  return !inInput
}

/**
 * Create a keyboard event handler with the given callbacks.
 * @param {{
 *   onToggleSidebar: () => void,
 *   onOpenFilePicker: () => void,
 *   onCloseModal: () => void,
 *   onFocusSearch?: () => void,
 * }} handlers
 * @returns {(event: KeyboardEvent) => void}
 */
export function createKeyboardHandler(handlers) {
  return (event) => {
    const { key, ctrlKey, metaKey, shiftKey } = event
    const hasModifier = ctrlKey || metaKey

    // Ctrl/Cmd+Shift+F: Focus search (works everywhere including inputs)
    if ((key === 'f' || key === 'F') && hasModifier && shiftKey) {
      event.preventDefault()
      handlers.onFocusSearch?.()
      return
    }

    // Ctrl/Cmd+P: Open file picker
    if ((key === 'p' || key === 'P') && hasModifier) {
      event.preventDefault()
      handlers.onOpenFilePicker()
      return
    }

    // Escape: Close modal/overlay (works everywhere)
    if (key === 'Escape') {
      event.preventDefault()
      handlers.onCloseModal()
      return
    }

    // /: Focus search (only outside inputs)
    if (key === '/' && !hasModifier) {
      if (shouldHandleShortcut(event, false)) {
        event.preventDefault()
        handlers.onFocusSearch?.()
      }
      return
    }

    // b: Toggle sidebar (only outside inputs)
    if (key === 'b' && !hasModifier) {
      if (shouldHandleShortcut(event, false)) {
        event.preventDefault()
        handlers.onToggleSidebar()
      }
      return
    }
  }
}
