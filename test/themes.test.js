import { describe, it, expect, beforeEach } from 'vitest'
import {
  THEMES,
  getDefaultTheme,
  getStoredTheme,
  setStoredTheme,
  getSystemPreference,
  resolveTheme,
} from '../src/client/themes.js'

// Mock localStorage
let mockStorage = {}
const mockLocalStorage = {
  getItem: (key) => mockStorage[key] ?? null,
  setItem: (key, value) => { mockStorage[key] = value },
  removeItem: (key) => { delete mockStorage[key] },
  clear: () => { mockStorage = {} },
}

// Mock matchMedia
let mockPrefersDark = false
const mockMatchMedia = (query) => ({
  matches: query === '(prefers-color-scheme: dark)' ? mockPrefersDark : !mockPrefersDark,
  media: query,
  addEventListener: () => {},
  removeEventListener: () => {},
})

describe('themes', () => {
  beforeEach(() => {
    mockStorage = {}
    mockPrefersDark = false
  })

  describe('THEMES', () => {
    it('contains all 7 required themes', () => {
      expect(THEMES).toHaveLength(7)
    })

    it('has Kanagawa Wave as the first theme', () => {
      expect(THEMES[0].id).toBe('kanagawa-wave')
      expect(THEMES[0].name).toBe('Kanagawa Wave')
      expect(THEMES[0].type).toBe('dark')
    })

    it('has GitHub Light theme', () => {
      const theme = THEMES.find(t => t.id === 'github-light')
      expect(theme).toBeDefined()
      expect(theme.type).toBe('light')
    })

    it('has GitHub Dark theme', () => {
      const theme = THEMES.find(t => t.id === 'github-dark')
      expect(theme).toBeDefined()
      expect(theme.type).toBe('dark')
    })

    it('has Catppuccin Latte theme (light)', () => {
      const theme = THEMES.find(t => t.id === 'catppuccin-latte')
      expect(theme).toBeDefined()
      expect(theme.type).toBe('light')
    })

    it('has Catppuccin Frappe theme (dark)', () => {
      const theme = THEMES.find(t => t.id === 'catppuccin-frappe')
      expect(theme).toBeDefined()
      expect(theme.type).toBe('dark')
    })

    it('has Catppuccin Macchiato theme (dark)', () => {
      const theme = THEMES.find(t => t.id === 'catppuccin-macchiato')
      expect(theme).toBeDefined()
      expect(theme.type).toBe('dark')
    })

    it('has Catppuccin Mocha theme (dark)', () => {
      const theme = THEMES.find(t => t.id === 'catppuccin-mocha')
      expect(theme).toBeDefined()
      expect(theme.type).toBe('dark')
    })

    it('each theme has required CSS variables', () => {
      const requiredVars = [
        '--bg-primary',
        '--bg-secondary',
        '--bg-tertiary',
        '--text-primary',
        '--text-secondary',
        '--text-muted',
        '--border-primary',
        '--border-secondary',
        '--accent-primary',
        '--accent-hover',
        '--sidebar-bg',
        '--sidebar-text',
        '--sidebar-hover',
        '--header-bg',
        '--header-text',
        '--modal-bg',
        '--modal-border',
        '--input-bg',
        '--input-border',
        '--input-focus',
      ]

      for (const theme of THEMES) {
        for (const varName of requiredVars) {
          expect(theme.vars[varName], `${theme.id} missing ${varName}`).toBeDefined()
        }
      }
    })
  })

  describe('getDefaultTheme', () => {
    it('returns kanagawa-wave as default', () => {
      expect(getDefaultTheme()).toBe('kanagawa-wave')
    })
  })

  describe('getStoredTheme', () => {
    it('returns null when no theme is stored', () => {
      expect(getStoredTheme(mockLocalStorage)).toBeNull()
    })

    it('returns stored theme when available', () => {
      mockStorage['glimpse-theme'] = 'github-dark'
      expect(getStoredTheme(mockLocalStorage)).toBe('github-dark')
    })

    it('returns null for invalid stored theme', () => {
      mockStorage['glimpse-theme'] = 'invalid-theme-id'
      expect(getStoredTheme(mockLocalStorage)).toBeNull()
    })
  })

  describe('setStoredTheme', () => {
    it('stores theme in localStorage', () => {
      setStoredTheme('github-light', mockLocalStorage)
      expect(mockStorage['glimpse-theme']).toBe('github-light')
    })

    it('removes stored theme when set to null', () => {
      mockStorage['glimpse-theme'] = 'github-dark'
      setStoredTheme(null, mockLocalStorage)
      expect(mockStorage['glimpse-theme']).toBeUndefined()
    })
  })

  describe('getSystemPreference', () => {
    it('returns dark theme when system prefers dark', () => {
      mockPrefersDark = true
      const result = getSystemPreference(mockMatchMedia)
      expect(result).toBe('dark')
    })

    it('returns light theme when system prefers light', () => {
      mockPrefersDark = false
      const result = getSystemPreference(mockMatchMedia)
      expect(result).toBe('light')
    })
  })

  describe('resolveTheme', () => {
    it('returns stored theme when available', () => {
      mockStorage['glimpse-theme'] = 'github-light'
      const result = resolveTheme(mockLocalStorage, mockMatchMedia)
      expect(result).toBe('github-light')
    })

    it('returns kanagawa-wave (dark default) when system prefers dark and no stored theme', () => {
      mockPrefersDark = true
      const result = resolveTheme(mockLocalStorage, mockMatchMedia)
      expect(result).toBe('kanagawa-wave')
    })

    it('returns github-light when system prefers light and no stored theme', () => {
      mockPrefersDark = false
      const result = resolveTheme(mockLocalStorage, mockMatchMedia)
      expect(result).toBe('github-light')
    })
  })
})
