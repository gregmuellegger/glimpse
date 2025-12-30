/**
 * Main application component.
 */
import { Header } from './Header.jsx'
import { Sidebar } from './Sidebar.jsx'
import { FilePicker } from './FilePicker.jsx'
import { createKeyboardHandler } from '../keyboard.js'
import { resolveTheme, applyTheme } from '../themes.js'

/**
 * Main App component.
 */
export function App() {
  const { useState, useEffect, useCallback } = window.preactHooks || require('preact/hooks')

  // Application state
  const [files, setFiles] = useState([])
  const [currentPath, setCurrentPath] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [filePickerOpen, setFilePickerOpen] = useState(false)
  const [theme, setTheme] = useState(() =>
    resolveTheme(localStorage, window.matchMedia.bind(window))
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Fetch file index
  useEffect(() => {
    async function fetchFiles() {
      try {
        const response = await fetch('/_glimpse/api/files')
        if (!response.ok) throw new Error('Failed to fetch file index')
        const data = await response.json()
        setFiles(data)
        setError(null)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    fetchFiles()
  }, [])

  // Apply initial theme
  useEffect(() => {
    applyTheme(theme)
  }, [])

  // Listen for system color scheme changes
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = () => {
      // Only update if no user preference is stored
      if (!localStorage.getItem('glimpse-theme')) {
        const newTheme = resolveTheme(localStorage, window.matchMedia.bind(window))
        setTheme(newTheme)
        applyTheme(newTheme)
      }
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const handler = createKeyboardHandler({
      onToggleSidebar: () => setSidebarOpen((prev) => !prev),
      onOpenFilePicker: () => setFilePickerOpen(true),
      onCloseModal: () => setFilePickerOpen(false),
    })

    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  // Navigation handlers
  const handleNavigate = useCallback((path) => {
    if (path) {
      window.location.href = '/' + path
    } else {
      window.location.href = '/'
    }
  }, [])

  const handleFileSelect = useCallback((path) => {
    setFilePickerOpen(false)
    window.location.href = '/' + path
  }, [])

  const handleThemeChange = useCallback((newTheme) => {
    setTheme(newTheme)
  }, [])

  // Get current path from URL
  useEffect(() => {
    const path = window.location.pathname.replace(/^\/+/, '').replace(/\/+$/, '')
    setCurrentPath(path)
  }, [])

  // Build absolute path and URL for copy functionality
  const absolutePath = currentPath ? `${window.location.origin}/${currentPath}` : window.location.origin
  const currentUrl = window.location.href

  if (loading) {
    return <div class="app-loading">Loading Glimpse...</div>
  }

  if (error) {
    return (
      <div class="app-error">
        <h1>Error</h1>
        <p>{error}</p>
      </div>
    )
  }

  return (
    <div class={`app ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
      <Header
        currentPath={currentPath}
        absolutePath={absolutePath}
        currentUrl={currentUrl}
        currentTheme={theme}
        onNavigate={handleNavigate}
        onThemeChange={handleThemeChange}
        onOpenFilePicker={() => setFilePickerOpen(true)}
      />
      <div class="app-body">
        <Sidebar
          files={files}
          currentPath={currentPath}
          isOpen={sidebarOpen}
          onSelect={handleFileSelect}
        />
        <main class="app-content">
          {/* Content is rendered by the server */}
          <div class="content-placeholder">
            Select a file from the sidebar or use <kbd>Ctrl</kbd>+<kbd>P</kbd> to search.
          </div>
        </main>
      </div>
      <FilePicker
        files={files}
        isOpen={filePickerOpen}
        onClose={() => setFilePickerOpen(false)}
        onSelect={handleFileSelect}
      />
    </div>
  )
}
