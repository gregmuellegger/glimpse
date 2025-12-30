import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  createKeyboardHandler,
  isInputElement,
  shouldHandleShortcut,
} from '../src/client/keyboard.js'

describe('keyboard shortcuts', () => {
  describe('isInputElement', () => {
    it('returns true for INPUT elements', () => {
      const el = { tagName: 'INPUT' }
      expect(isInputElement(el)).toBe(true)
    })

    it('returns true for TEXTAREA elements', () => {
      const el = { tagName: 'TEXTAREA' }
      expect(isInputElement(el)).toBe(true)
    })

    it('returns true for SELECT elements', () => {
      const el = { tagName: 'SELECT' }
      expect(isInputElement(el)).toBe(true)
    })

    it('returns true for contentEditable elements', () => {
      const el = { tagName: 'DIV', isContentEditable: true }
      expect(isInputElement(el)).toBe(true)
    })

    it('returns false for regular elements', () => {
      const el = { tagName: 'DIV', isContentEditable: false }
      expect(isInputElement(el)).toBe(false)
    })
  })

  describe('shouldHandleShortcut', () => {
    it('returns false when target is an input element', () => {
      const event = {
        target: { tagName: 'INPUT', isContentEditable: false },
        ctrlKey: false,
        metaKey: false,
      }
      expect(shouldHandleShortcut(event, false)).toBe(false)
    })

    it('returns true when target is not an input element', () => {
      const event = {
        target: { tagName: 'DIV', isContentEditable: false },
        ctrlKey: false,
        metaKey: false,
      }
      expect(shouldHandleShortcut(event, false)).toBe(true)
    })

    it('returns true for Ctrl shortcuts even in input elements', () => {
      const event = {
        target: { tagName: 'INPUT', isContentEditable: false },
        ctrlKey: true,
        metaKey: false,
      }
      expect(shouldHandleShortcut(event, true)).toBe(true)
    })

    it('returns true for meta shortcuts even in input elements', () => {
      const event = {
        target: { tagName: 'INPUT', isContentEditable: false },
        ctrlKey: false,
        metaKey: true,
      }
      expect(shouldHandleShortcut(event, true)).toBe(true)
    })
  })

  describe('createKeyboardHandler', () => {
    let handlers

    beforeEach(() => {
      handlers = {
        onToggleSidebar: vi.fn(),
        onOpenFilePicker: vi.fn(),
        onCloseModal: vi.fn(),
        onFocusSearch: vi.fn(),
      }
    })

    it('calls onToggleSidebar when b is pressed outside input', () => {
      const handler = createKeyboardHandler(handlers)
      const event = {
        key: 'b',
        ctrlKey: false,
        metaKey: false,
        target: { tagName: 'DIV', isContentEditable: false },
        preventDefault: vi.fn(),
      }

      handler(event)

      expect(handlers.onToggleSidebar).toHaveBeenCalledTimes(1)
      expect(event.preventDefault).toHaveBeenCalled()
    })

    it('does not call onToggleSidebar when b is pressed in input', () => {
      const handler = createKeyboardHandler(handlers)
      const event = {
        key: 'b',
        ctrlKey: false,
        metaKey: false,
        target: { tagName: 'INPUT', isContentEditable: false },
        preventDefault: vi.fn(),
      }

      handler(event)

      expect(handlers.onToggleSidebar).not.toHaveBeenCalled()
      expect(event.preventDefault).not.toHaveBeenCalled()
    })

    it('calls onOpenFilePicker when Ctrl+P is pressed', () => {
      const handler = createKeyboardHandler(handlers)
      const event = {
        key: 'p',
        ctrlKey: true,
        metaKey: false,
        target: { tagName: 'DIV', isContentEditable: false },
        preventDefault: vi.fn(),
      }

      handler(event)

      expect(handlers.onOpenFilePicker).toHaveBeenCalledTimes(1)
      expect(event.preventDefault).toHaveBeenCalled()
    })

    it('calls onOpenFilePicker when Cmd+P is pressed (Mac)', () => {
      const handler = createKeyboardHandler(handlers)
      const event = {
        key: 'p',
        ctrlKey: false,
        metaKey: true,
        target: { tagName: 'DIV', isContentEditable: false },
        preventDefault: vi.fn(),
      }

      handler(event)

      expect(handlers.onOpenFilePicker).toHaveBeenCalledTimes(1)
      expect(event.preventDefault).toHaveBeenCalled()
    })

    it('calls onOpenFilePicker even when focus is in input (it uses Ctrl)', () => {
      const handler = createKeyboardHandler(handlers)
      const event = {
        key: 'p',
        ctrlKey: true,
        metaKey: false,
        target: { tagName: 'INPUT', isContentEditable: false },
        preventDefault: vi.fn(),
      }

      handler(event)

      expect(handlers.onOpenFilePicker).toHaveBeenCalledTimes(1)
    })

    it('calls onCloseModal when Escape is pressed', () => {
      const handler = createKeyboardHandler(handlers)
      const event = {
        key: 'Escape',
        ctrlKey: false,
        metaKey: false,
        target: { tagName: 'DIV', isContentEditable: false },
        preventDefault: vi.fn(),
      }

      handler(event)

      expect(handlers.onCloseModal).toHaveBeenCalledTimes(1)
      expect(event.preventDefault).toHaveBeenCalled()
    })

    it('calls onCloseModal even when focus is in input', () => {
      const handler = createKeyboardHandler(handlers)
      const event = {
        key: 'Escape',
        ctrlKey: false,
        metaKey: false,
        target: { tagName: 'INPUT', isContentEditable: false },
        preventDefault: vi.fn(),
      }

      handler(event)

      expect(handlers.onCloseModal).toHaveBeenCalledTimes(1)
    })

    it('ignores unregistered keys', () => {
      const handler = createKeyboardHandler(handlers)
      const event = {
        key: 'x',
        ctrlKey: false,
        metaKey: false,
        target: { tagName: 'DIV', isContentEditable: false },
        preventDefault: vi.fn(),
      }

      handler(event)

      expect(handlers.onToggleSidebar).not.toHaveBeenCalled()
      expect(handlers.onOpenFilePicker).not.toHaveBeenCalled()
      expect(handlers.onCloseModal).not.toHaveBeenCalled()
      expect(event.preventDefault).not.toHaveBeenCalled()
    })

    it('calls onFocusSearch when / is pressed outside input', () => {
      const handler = createKeyboardHandler(handlers)
      const event = {
        key: '/',
        ctrlKey: false,
        metaKey: false,
        shiftKey: false,
        target: { tagName: 'DIV', isContentEditable: false },
        preventDefault: vi.fn(),
      }

      handler(event)

      expect(handlers.onFocusSearch).toHaveBeenCalledTimes(1)
      expect(event.preventDefault).toHaveBeenCalled()
    })

    it('does not call onFocusSearch when / is pressed in input', () => {
      const handler = createKeyboardHandler(handlers)
      const event = {
        key: '/',
        ctrlKey: false,
        metaKey: false,
        shiftKey: false,
        target: { tagName: 'INPUT', isContentEditable: false },
        preventDefault: vi.fn(),
      }

      handler(event)

      expect(handlers.onFocusSearch).not.toHaveBeenCalled()
      expect(event.preventDefault).not.toHaveBeenCalled()
    })

    it('calls onFocusSearch when Ctrl+Shift+F is pressed', () => {
      const handler = createKeyboardHandler(handlers)
      const event = {
        key: 'F',
        ctrlKey: true,
        metaKey: false,
        shiftKey: true,
        target: { tagName: 'DIV', isContentEditable: false },
        preventDefault: vi.fn(),
      }

      handler(event)

      expect(handlers.onFocusSearch).toHaveBeenCalledTimes(1)
      expect(event.preventDefault).toHaveBeenCalled()
    })

    it('calls onFocusSearch when Ctrl+Shift+F is pressed even in input', () => {
      const handler = createKeyboardHandler(handlers)
      const event = {
        key: 'F',
        ctrlKey: true,
        metaKey: false,
        shiftKey: true,
        target: { tagName: 'INPUT', isContentEditable: false },
        preventDefault: vi.fn(),
      }

      handler(event)

      expect(handlers.onFocusSearch).toHaveBeenCalledTimes(1)
      expect(event.preventDefault).toHaveBeenCalled()
    })

    it('calls onFocusSearch when Cmd+Shift+F is pressed (Mac)', () => {
      const handler = createKeyboardHandler(handlers)
      const event = {
        key: 'F',
        ctrlKey: false,
        metaKey: true,
        shiftKey: true,
        target: { tagName: 'DIV', isContentEditable: false },
        preventDefault: vi.fn(),
      }

      handler(event)

      expect(handlers.onFocusSearch).toHaveBeenCalledTimes(1)
      expect(event.preventDefault).toHaveBeenCalled()
    })
  })
})
