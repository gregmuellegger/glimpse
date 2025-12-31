/**
 * Main application component.
 */
import { Header } from './Header.jsx'
import { Sidebar } from './Sidebar.jsx'
import { FilePicker } from './FilePicker.jsx'
import { createKeyboardHandler } from '../keyboard.js'
import { resolveTheme, applyTheme } from '../themes.js'
import { getStoredWidth, applyWidth } from '../width.js'
import {
  createLiveReloadClient,
  getWebSocketUrl,
  shouldReloadForPath,
  preserveScrollPosition,
} from '../live-reload.js'

/**
 * Main App component.
 */
export function App() {
  const { useState, useEffect, useCallback, useRef } = window.preactHooks || require('preact/hooks')

  // Application state
  const [files, setFiles] = useState([])
  const [currentPath, setCurrentPath] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [filePickerOpen, setFilePickerOpen] = useState(false)
  const [theme, setTheme] = useState(() =>
    resolveTheme(localStorage, window.matchMedia.bind(window))
  )
  const [width, setWidth] = useState(() => getStoredWidth(localStorage))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Ref for content area (for scroll preservation)
  const contentRef = useRef(null)

  // Ref for search input (for keyboard focus)
  const searchInputRef = useRef(null)

  // Ref for current path (used in live reload callbacks)
  const currentPathRef = useRef(currentPath)
  useEffect(() => {
    currentPathRef.current = currentPath
  }, [currentPath])

  // Fetch file index function (reusable)
  const fetchFileIndex = useCallback(async () => {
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
  }, [])

  // Initial file index fetch
  useEffect(() => {
    fetchFileIndex()
  }, [fetchFileIndex])

  // Apply initial theme and width
  useEffect(() => {
    applyTheme(theme)
    applyWidth(width, document)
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

  // Focus search input handler
  const handleFocusSearch = useCallback(() => {
    if (searchInputRef.current) {
      searchInputRef.current.focus()
    }
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const handler = createKeyboardHandler({
      onToggleSidebar: () => setSidebarOpen((prev) => !prev),
      onOpenFilePicker: () => setFilePickerOpen(true),
      onCloseModal: () => setFilePickerOpen(false),
      onFocusSearch: handleFocusSearch,
    })

    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [handleFocusSearch])

  // Live reload WebSocket connection
  useEffect(() => {
    const wsUrl = getWebSocketUrl()

    const client = createLiveReloadClient({
      wsUrl,
      onFileChange: async (changedPath) => {
        // Check if the changed file affects the current view
        if (shouldReloadForPath(changedPath, currentPathRef.current)) {
          // Save scroll position
          const contentArea = contentRef.current
          const scrollPos = preserveScrollPosition.save(contentArea)

          // Re-fetch content by reloading the page content
          try {
            const response = await fetch(window.location.href)
            if (response.ok) {
              const html = await response.text()

              // Parse the HTML and extract the glimpse-content
              const parser = new DOMParser()
              const doc = parser.parseFromString(html, 'text/html')
              const newContent = doc.getElementById('glimpse-content')

              if (newContent && contentArea) {
                // Find the wrapper inside app-content
                const wrapper = contentArea.querySelector('.glimpse-content')
                if (wrapper) {
                  wrapper.innerHTML = newContent.innerHTML
                } else {
                  // No existing wrapper, create one
                  contentArea.innerHTML = ''
                  const newWrapper = document.createElement('div')
                  newWrapper.className = 'glimpse-content'
                  newWrapper.innerHTML = newContent.innerHTML
                  contentArea.appendChild(newWrapper)
                }

                // Restore scroll position
                preserveScrollPosition.restore(contentArea, scrollPos)
              }
            }
          } catch {
            // Reload failed, ignore
          }
        }
      },
      onFileAdd: (addedPath) => {
        // Update file index when a new file is added
        fetchFileIndex()
      },
      onFileUnlink: (removedPath) => {
        // Update file index when a file is removed
        fetchFileIndex()
      },
    })

    return () => {
      client.disconnect()
    }
  }, [fetchFileIndex])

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

  const handleWidthChange = useCallback((newWidth) => {
    setWidth(newWidth)
  }, [])

  // Handle search result click - navigate to file with line anchor
  const handleSearchResultClick = useCallback((result) => {
    // Navigate to the file, potentially with a line anchor
    window.location.href = `/${result.path}#L${result.line}`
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
        currentWidth={width}
        onNavigate={handleNavigate}
        onThemeChange={handleThemeChange}
        onWidthChange={handleWidthChange}
        onOpenFilePicker={() => setFilePickerOpen(true)}
        onSearchResultClick={handleSearchResultClick}
        searchInputRef={searchInputRef}
      />
      <div class="app-body">
        <Sidebar
          files={files}
          currentPath={currentPath}
          isOpen={sidebarOpen}
          onSelect={handleFileSelect}
        />
        <main class="app-content" ref={contentRef}>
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
