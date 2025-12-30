/**
 * Theme toggle dropdown component.
 */
import { THEMES, applyTheme, setStoredTheme } from '../themes.js'

/**
 * Theme toggle component.
 */
export function ThemeToggle({ currentTheme, onThemeChange }) {
  const { useState, useRef, useEffect } = window.preactHooks || require('preact/hooks')

  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef(null)

  const currentThemeData = THEMES.find((t) => t.id === currentTheme) || THEMES[0]

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  const handleSelect = (themeId) => {
    applyTheme(themeId)
    setStoredTheme(themeId, localStorage)
    onThemeChange(themeId)
    setIsOpen(false)
  }

  return (
    <div class="theme-toggle" ref={dropdownRef}>
      <button
        class="theme-toggle-button"
        onClick={() => setIsOpen(!isOpen)}
        title="Change theme"
      >
        <span class="theme-icon">{currentThemeData.type === 'dark' ? '\uD83C\uDF19' : '\u2600\uFE0F'}</span>
        <span class="theme-name">{currentThemeData.name}</span>
      </button>
      {isOpen && (
        <div class="theme-dropdown">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              class={`theme-option ${theme.id === currentTheme ? 'selected' : ''}`}
              onClick={() => handleSelect(theme.id)}
            >
              <span class="theme-option-icon">{theme.type === 'dark' ? '\uD83C\uDF19' : '\u2600\uFE0F'}</span>
              <span class="theme-option-name">{theme.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
