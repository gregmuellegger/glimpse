/**
 * Main application component with SPA navigation.
 */
import { Header } from './Header.jsx'
import { Sidebar } from './Sidebar.jsx'
import { FilePicker } from './FilePicker.jsx'
import { ProgressBar } from './ProgressBar.jsx'
import { Content } from './Content.jsx'
import { createKeyboardHandler } from '../keyboard.js'
import { resolveTheme, applyTheme } from '../themes.js'
import { getStoredWidth, applyWidth } from '../width.js'
import {
  createLiveReloadClient,
  getWebSocketUrl,
  shouldReloadForPath,
} from '../live-reload.js'
import {
  createCurrentPath,
  createFiles,
  createContent,
  createLoading,
  createScrollPositions,
  createExpandedPaths,
  fetchContent,
  createNavigateWithFetch,
} from '../app-state.js'

// Create signals at module level for persistence across re-renders
const currentPath = createCurrentPath(window.location)
const files = createFiles()
const content = createContent()
const loading = createLoading()
const scrollPositions = createScrollPositions()
const expandedPaths = createExpandedPaths(localStorage)

/**
 * Main App component.
 */
export function App() {
  const { useState, useEffect, useCallback, useRef } = window.preactHooks || require('preact/hooks')

  // Local UI state (not shared, so useState is fine)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [filePickerOpen, setFilePickerOpen] = useState(false)
  const [theme, setTheme] = useState(() =>
    resolveTheme(localStorage, window.matchMedia.bind(window))
  )
  const [width, setWidth] = useState(() => getStoredWidth(localStorage))
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState(null)

  // Ref for search input (for keyboard focus)
  const searchInputRef = useRef(null)

  // Create navigate function that fetches content
  const navigate = createNavigateWithFetch({
    currentPath,
    content,
    loading,
    history: window.history,
    window,
    scrollPositions,
  })

  // Set up SPA navigation handlers (click interception, popstate)
  useEffect(() => {
    // Custom click handler wrapper that uses our navigate with fetch
    const handleClick = (event) => {
      // Ignore if modifier keys are pressed
      if (event.ctrlKey || event.metaKey || event.shiftKey) {
        return
      }

      // Find the closest link element
      const link = event.target.closest('a[href]')
      if (!link) {
        return
      }

      // Ignore links with target="_blank"
      if (link.target === '_blank') {
        return
      }

      // Ignore links with download attribute
      if (link.hasAttribute('download')) {
        return
      }

      // Get the href
      const href = link.getAttribute('href')
      if (!href) {
        return
      }

      // Ignore hash-only links (let browser handle scroll)
      if (href.startsWith('#')) {
        return
      }

      // Only intercept internal links (starting with /)
      if (!href.startsWith('/')) {
        return
      }

      // Intercept the navigation
      event.preventDefault()
      navigate(href)
    }

    // Popstate handler for back/forward
    const handlePopstate = () => {
      const path = window.location.pathname
      // Update signal without pushing to history
      currentPath.value = path
      // Fetch content for restored path
      fetchContent(path, { loading, content })
      // Restore scroll position
      const savedPosition = scrollPositions.get(path)
      if (savedPosition !== undefined) {
        window.requestAnimationFrame(() => {
          window.scrollTo(0, savedPosition)
        })
      }
    }

    document.addEventListener('click', handleClick)
    window.addEventListener('popstate', handlePopstate)

    return () => {
      document.removeEventListener('click', handleClick)
      window.removeEventListener('popstate', handlePopstate)
    }
  }, [])

  // Initial data fetch: file list and content for current path
  useEffect(() => {
    async function init() {
      try {
        // Fetch file list
        const response = await fetch('/_glimpse/api/files')
        if (!response.ok) throw new Error('Failed to fetch file index')
        const fileList = await response.json()
        files.value = fileList

        // Fetch content for initial path
        await fetchContent(currentPath.value, { loading, content })

        setError(null)
      } catch (err) {
        setError(err.message)
      } finally {
        setInitialLoading(false)
      }
    }

    init()
  }, [])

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

    // Re-fetch file index when files are added/removed
    const refetchFiles = async () => {
      try {
        const response = await fetch('/_glimpse/api/files')
        if (response.ok) {
          const fileList = await response.json()
          files.value = fileList
        }
      } catch {
        // Ignore errors
      }
    }

    const client = createLiveReloadClient({
      wsUrl,
      onFileChange: async (changedPath) => {
        // Check if the changed file affects the current view
        if (shouldReloadForPath(changedPath, currentPath.value)) {
          // Re-fetch content using the API
          await fetchContent(currentPath.value, { loading, content })
        }
      },
      onFileAdd: () => {
        refetchFiles()
      },
      onFileUnlink: () => {
        refetchFiles()
      },
    })

    return () => {
      client.disconnect()
    }
  }, [])

  // Navigation handlers
  const handleNavigate = useCallback((path) => {
    const targetPath = path ? '/' + path : '/'
    navigate(targetPath)
  }, [])


  const handleThemeChange = useCallback((newTheme) => {
    setTheme(newTheme)
  }, [])

  const handleWidthChange = useCallback((newWidth) => {
    setWidth(newWidth)
  }, [])


  // Handle directory file click
  const handleFileClick = useCallback((fileName) => {
    // Navigate to the file relative to current path
    const basePath = currentPath.value.replace(/^\/+/, '').replace(/\/+$/, '')
    const targetPath = basePath ? `/${basePath}/${fileName}` : `/${fileName}`
    navigate(targetPath)
  }, [])

  // Build absolute path and URL for copy functionality
  const pathForDisplay = currentPath.value.replace(/^\/+/, '').replace(/\/+$/, '')
  const absolutePath = pathForDisplay ? `${window.location.origin}/${pathForDisplay}` : window.location.origin
  const currentUrl = window.location.href

  if (initialLoading) {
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
      <ProgressBar loading={loading.value} />
      <Header
        currentPath={pathForDisplay}
        absolutePath={absolutePath}
        currentUrl={currentUrl}
        currentTheme={theme}
        currentWidth={width}
        onNavigate={handleNavigate}
        onThemeChange={handleThemeChange}
        onWidthChange={handleWidthChange}
        onOpenFilePicker={() => setFilePickerOpen(true)}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        navigate={navigate}
        searchInputRef={searchInputRef}
      />
      <div class="app-body">
        <Sidebar
          files={files.value}
          currentPath={pathForDisplay}
          isOpen={sidebarOpen}
          expandedPaths={expandedPaths}
          navigate={navigate}
          onOpenFilePicker={() => setFilePickerOpen(true)}
          onToggle={() => setSidebarOpen((prev) => !prev)}
          onCloseSidebar={() => setSidebarOpen(false)}
        />
        <main class="app-content">
          <Content content={content.value} onFileClick={handleFileClick} />
        </main>
      </div>
      <FilePicker
        files={files.value}
        isOpen={filePickerOpen}
        onClose={() => setFilePickerOpen(false)}
        navigate={navigate}
      />
    </div>
  )
}
