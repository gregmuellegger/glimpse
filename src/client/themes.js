/**
 * Theme definitions for Glimpse.
 * Each theme provides semantic CSS variables for consistent styling.
 */

export const THEMES = [
  {
    id: 'kanagawa-wave',
    name: 'Kanagawa Wave',
    type: 'dark',
    vars: {
      '--bg-primary': '#1f1f28',
      '--bg-secondary': '#2a2a37',
      '--bg-tertiary': '#363646',
      '--text-primary': '#dcd7ba',
      '--text-secondary': '#c8c093',
      '--text-muted': '#727169',
      '--border-primary': '#54546d',
      '--border-secondary': '#2a2a37',
      '--accent-primary': '#7e9cd8',
      '--accent-hover': '#7fb4ca',
      '--sidebar-bg': '#16161d',
      '--sidebar-text': '#dcd7ba',
      '--sidebar-hover': '#2a2a37',
      '--header-bg': '#16161d',
      '--header-text': '#dcd7ba',
      '--modal-bg': '#1f1f28',
      '--modal-border': '#54546d',
      '--input-bg': '#2a2a37',
      '--input-border': '#54546d',
      '--input-focus': '#7e9cd8',
    },
  },
  {
    id: 'github-light',
    name: 'GitHub Light',
    type: 'light',
    vars: {
      '--bg-primary': '#ffffff',
      '--bg-secondary': '#f6f8fa',
      '--bg-tertiary': '#eaeef2',
      '--text-primary': '#1f2328',
      '--text-secondary': '#656d76',
      '--text-muted': '#8c959f',
      '--border-primary': '#d0d7de',
      '--border-secondary': '#eaeef2',
      '--accent-primary': '#0969da',
      '--accent-hover': '#0550ae',
      '--sidebar-bg': '#f6f8fa',
      '--sidebar-text': '#1f2328',
      '--sidebar-hover': '#eaeef2',
      '--header-bg': '#f6f8fa',
      '--header-text': '#1f2328',
      '--modal-bg': '#ffffff',
      '--modal-border': '#d0d7de',
      '--input-bg': '#ffffff',
      '--input-border': '#d0d7de',
      '--input-focus': '#0969da',
    },
  },
  {
    id: 'github-dark',
    name: 'GitHub Dark',
    type: 'dark',
    vars: {
      '--bg-primary': '#0d1117',
      '--bg-secondary': '#161b22',
      '--bg-tertiary': '#21262d',
      '--text-primary': '#e6edf3',
      '--text-secondary': '#8b949e',
      '--text-muted': '#6e7681',
      '--border-primary': '#30363d',
      '--border-secondary': '#21262d',
      '--accent-primary': '#2f81f7',
      '--accent-hover': '#58a6ff',
      '--sidebar-bg': '#010409',
      '--sidebar-text': '#e6edf3',
      '--sidebar-hover': '#21262d',
      '--header-bg': '#010409',
      '--header-text': '#e6edf3',
      '--modal-bg': '#0d1117',
      '--modal-border': '#30363d',
      '--input-bg': '#0d1117',
      '--input-border': '#30363d',
      '--input-focus': '#2f81f7',
    },
  },
  {
    id: 'catppuccin-latte',
    name: 'Catppuccin Latte',
    type: 'light',
    vars: {
      '--bg-primary': '#eff1f5',
      '--bg-secondary': '#e6e9ef',
      '--bg-tertiary': '#dce0e8',
      '--text-primary': '#4c4f69',
      '--text-secondary': '#6c6f85',
      '--text-muted': '#9ca0b0',
      '--border-primary': '#ccd0da',
      '--border-secondary': '#dce0e8',
      '--accent-primary': '#1e66f5',
      '--accent-hover': '#7287fd',
      '--sidebar-bg': '#e6e9ef',
      '--sidebar-text': '#4c4f69',
      '--sidebar-hover': '#dce0e8',
      '--header-bg': '#e6e9ef',
      '--header-text': '#4c4f69',
      '--modal-bg': '#eff1f5',
      '--modal-border': '#ccd0da',
      '--input-bg': '#eff1f5',
      '--input-border': '#ccd0da',
      '--input-focus': '#1e66f5',
    },
  },
  {
    id: 'catppuccin-frappe',
    name: 'Catppuccin Frappe',
    type: 'dark',
    vars: {
      '--bg-primary': '#303446',
      '--bg-secondary': '#292c3c',
      '--bg-tertiary': '#414559',
      '--text-primary': '#c6d0f5',
      '--text-secondary': '#b5bfe2',
      '--text-muted': '#a5adce',
      '--border-primary': '#51576d',
      '--border-secondary': '#414559',
      '--accent-primary': '#8caaee',
      '--accent-hover': '#babbf1',
      '--sidebar-bg': '#232634',
      '--sidebar-text': '#c6d0f5',
      '--sidebar-hover': '#414559',
      '--header-bg': '#232634',
      '--header-text': '#c6d0f5',
      '--modal-bg': '#303446',
      '--modal-border': '#51576d',
      '--input-bg': '#292c3c',
      '--input-border': '#51576d',
      '--input-focus': '#8caaee',
    },
  },
  {
    id: 'catppuccin-macchiato',
    name: 'Catppuccin Macchiato',
    type: 'dark',
    vars: {
      '--bg-primary': '#24273a',
      '--bg-secondary': '#1e2030',
      '--bg-tertiary': '#363a4f',
      '--text-primary': '#cad3f5',
      '--text-secondary': '#b8c0e0',
      '--text-muted': '#a5adcb',
      '--border-primary': '#494d64',
      '--border-secondary': '#363a4f',
      '--accent-primary': '#8aadf4',
      '--accent-hover': '#b7bdf8',
      '--sidebar-bg': '#181926',
      '--sidebar-text': '#cad3f5',
      '--sidebar-hover': '#363a4f',
      '--header-bg': '#181926',
      '--header-text': '#cad3f5',
      '--modal-bg': '#24273a',
      '--modal-border': '#494d64',
      '--input-bg': '#1e2030',
      '--input-border': '#494d64',
      '--input-focus': '#8aadf4',
    },
  },
  {
    id: 'catppuccin-mocha',
    name: 'Catppuccin Mocha',
    type: 'dark',
    vars: {
      '--bg-primary': '#1e1e2e',
      '--bg-secondary': '#181825',
      '--bg-tertiary': '#313244',
      '--text-primary': '#cdd6f4',
      '--text-secondary': '#bac2de',
      '--text-muted': '#a6adc8',
      '--border-primary': '#45475a',
      '--border-secondary': '#313244',
      '--accent-primary': '#89b4fa',
      '--accent-hover': '#b4befe',
      '--sidebar-bg': '#11111b',
      '--sidebar-text': '#cdd6f4',
      '--sidebar-hover': '#313244',
      '--header-bg': '#11111b',
      '--header-text': '#cdd6f4',
      '--modal-bg': '#1e1e2e',
      '--modal-border': '#45475a',
      '--input-bg': '#181825',
      '--input-border': '#45475a',
      '--input-focus': '#89b4fa',
    },
  },
]

const STORAGE_KEY = 'glimpse-theme'
const DEFAULT_DARK_THEME = 'kanagawa-wave'
const DEFAULT_LIGHT_THEME = 'github-light'

/**
 * Get the default theme ID.
 * @returns {string}
 */
export function getDefaultTheme() {
  return DEFAULT_DARK_THEME
}

/**
 * Get theme ID from localStorage.
 * @param {Storage} storage - localStorage-like object
 * @returns {string|null}
 */
export function getStoredTheme(storage) {
  const stored = storage.getItem(STORAGE_KEY)
  if (!stored) return null

  // Validate stored theme exists
  const theme = THEMES.find((t) => t.id === stored)
  return theme ? stored : null
}

/**
 * Store theme ID in localStorage.
 * @param {string|null} themeId - Theme ID or null to clear
 * @param {Storage} storage - localStorage-like object
 */
export function setStoredTheme(themeId, storage) {
  if (themeId === null) {
    storage.removeItem(STORAGE_KEY)
  } else {
    storage.setItem(STORAGE_KEY, themeId)
  }
}

/**
 * Get system color scheme preference.
 * @param {function} matchMediaFn - matchMedia function
 * @returns {'dark'|'light'}
 */
export function getSystemPreference(matchMediaFn) {
  const prefersDark = matchMediaFn('(prefers-color-scheme: dark)').matches
  return prefersDark ? 'dark' : 'light'
}

/**
 * Resolve the current theme based on stored preference or system preference.
 * @param {Storage} storage - localStorage-like object
 * @param {function} matchMediaFn - matchMedia function
 * @returns {string}
 */
export function resolveTheme(storage, matchMediaFn) {
  // Check stored preference first
  const stored = getStoredTheme(storage)
  if (stored) return stored

  // Fall back to system preference
  const systemPref = getSystemPreference(matchMediaFn)
  return systemPref === 'dark' ? DEFAULT_DARK_THEME : DEFAULT_LIGHT_THEME
}

/**
 * Apply a theme to the document.
 * @param {string} themeId - Theme ID
 */
export function applyTheme(themeId) {
  const theme = THEMES.find((t) => t.id === themeId)
  if (!theme) return

  const root = document.documentElement
  for (const [varName, value] of Object.entries(theme.vars)) {
    root.style.setProperty(varName, value)
  }
  root.setAttribute('data-theme', themeId)
  root.setAttribute('data-theme-type', theme.type)
}

/**
 * Get theme by ID.
 * @param {string} themeId
 * @returns {object|undefined}
 */
export function getTheme(themeId) {
  return THEMES.find((t) => t.id === themeId)
}
