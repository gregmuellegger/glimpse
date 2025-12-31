import { describe, it, expect, beforeEach } from 'vitest'
import {
  DEFAULT_WIDTH,
  MIN_WIDTH,
  MAX_WIDTH,
  STORAGE_KEY,
  getStoredWidth,
  setStoredWidth,
  applyWidth,
} from '../src/client/width.js'

// Mock localStorage
let mockStorage = {}
const mockLocalStorage = {
  getItem: (key) => mockStorage[key] ?? null,
  setItem: (key, value) => { mockStorage[key] = value },
  removeItem: (key) => { delete mockStorage[key] },
  clear: () => { mockStorage = {} },
}

// Mock document for applyWidth
let mockCssProperty = null
const mockDocument = {
  documentElement: {
    style: {
      setProperty: (name, value) => { mockCssProperty = { name, value } },
    },
  },
}

describe('width', () => {
  beforeEach(() => {
    mockStorage = {}
    mockCssProperty = null
  })

  describe('constants', () => {
    it('has correct default width of 800', () => {
      expect(DEFAULT_WIDTH).toBe(800)
    })

    it('has minimum width of 500', () => {
      expect(MIN_WIDTH).toBe(500)
    })

    it('has maximum width of 2000', () => {
      expect(MAX_WIDTH).toBe(2000)
    })

    it('uses correct storage key', () => {
      expect(STORAGE_KEY).toBe('glimpse-content-width')
    })
  })

  describe('getStoredWidth', () => {
    it('returns default width when nothing is stored', () => {
      expect(getStoredWidth(mockLocalStorage)).toBe(DEFAULT_WIDTH)
    })

    it('returns stored width when available', () => {
      mockStorage['glimpse-content-width'] = '1200'
      expect(getStoredWidth(mockLocalStorage)).toBe(1200)
    })

    it('returns default width for invalid stored value', () => {
      mockStorage['glimpse-content-width'] = 'invalid'
      expect(getStoredWidth(mockLocalStorage)).toBe(DEFAULT_WIDTH)
    })

    it('clamps stored value to minimum', () => {
      mockStorage['glimpse-content-width'] = '100'
      expect(getStoredWidth(mockLocalStorage)).toBe(MIN_WIDTH)
    })

    it('clamps stored value to maximum', () => {
      mockStorage['glimpse-content-width'] = '5000'
      expect(getStoredWidth(mockLocalStorage)).toBe(MAX_WIDTH)
    })
  })

  describe('setStoredWidth', () => {
    it('stores width in localStorage', () => {
      setStoredWidth(1000, mockLocalStorage)
      expect(mockStorage['glimpse-content-width']).toBe('1000')
    })

    it('clamps value to minimum before storing', () => {
      setStoredWidth(100, mockLocalStorage)
      expect(mockStorage['glimpse-content-width']).toBe(String(MIN_WIDTH))
    })

    it('clamps value to maximum before storing', () => {
      setStoredWidth(5000, mockLocalStorage)
      expect(mockStorage['glimpse-content-width']).toBe(String(MAX_WIDTH))
    })
  })

  describe('applyWidth', () => {
    it('sets --content-max-width CSS variable', () => {
      applyWidth(1200, mockDocument)
      expect(mockCssProperty).toEqual({
        name: '--content-max-width',
        value: '1200px',
      })
    })

    it('clamps value before applying', () => {
      applyWidth(100, mockDocument)
      expect(mockCssProperty).toEqual({
        name: '--content-max-width',
        value: `${MIN_WIDTH}px`,
      })
    })
  })
})
