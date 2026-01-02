/**
 * Search input component with debounced searching.
 */
import { debounce } from '../debounce.js'

const SEARCH_DEBOUNCE_MS = 150

/**
 * Build a URL from a search result for navigation.
 * @param {{ path: string, line: number }} result
 * @returns {string} URL path with line anchor
 */
export function buildSearchResultUrl(result) {
  const path = result.path.startsWith('/') ? result.path : `/${result.path}`
  return `${path}#L${result.line}`
}

/**
 * SearchInput component for fulltext search.
 * @param {{
 *   navigate: (path: string) => void,
 *   inputRef?: { current: HTMLInputElement | null },
 * }} props
 */
export function SearchInput({ navigate, inputRef }) {
  const { useState, useEffect, useCallback, useRef, useMemo } = window.preactHooks || require('preact/hooks')

  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [showResults, setShowResults] = useState(false)
  const internalInputRef = useRef(null)
  const resultsRef = useRef(null)

  // Use provided ref or internal ref
  const actualInputRef = inputRef || internalInputRef

  // Debounced search function
  const debouncedSearch = useMemo(() => {
    return debounce(async (searchQuery) => {
      if (!searchQuery.trim()) {
        setResults([])
        setLoading(false)
        return
      }

      try {
        const response = await fetch(`/_glimpse/api/search?q=${encodeURIComponent(searchQuery)}`)
        if (response.ok) {
          const data = await response.json()
          setResults(data)
          setSelectedIndex(0)
        }
      } catch {
        setResults([])
      } finally {
        setLoading(false)
      }
    }, SEARCH_DEBOUNCE_MS)
  }, [])

  // Cancel debounced search on unmount
  useEffect(() => {
    return () => debouncedSearch.cancel()
  }, [debouncedSearch])

  const handleInputChange = useCallback((e) => {
    const value = e.target.value
    setQuery(value)
    setLoading(true)
    setShowResults(true)
    debouncedSearch(value)
  }, [debouncedSearch])

  const handleKeyDown = useCallback((e) => {
    if (!showResults || results.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) => Math.min(prev + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) => Math.max(prev - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const selected = results[selectedIndex]
      if (selected) {
        navigate(buildSearchResultUrl(selected))
        setShowResults(false)
        setQuery('')
      }
    } else if (e.key === 'Escape') {
      setShowResults(false)
    }
  }, [showResults, results, selectedIndex, navigate])

  const handleResultClick = useCallback((result) => {
    navigate(buildSearchResultUrl(result))
    setShowResults(false)
    setQuery('')
  }, [navigate])

  const handleBlur = useCallback((e) => {
    // Delay hiding to allow click on result
    setTimeout(() => {
      setShowResults(false)
    }, 200)
  }, [])

  const handleFocus = useCallback(() => {
    if (query.trim()) {
      setShowResults(true)
    }
  }, [query])

  // Scroll selected result into view
  useEffect(() => {
    if (resultsRef.current && showResults) {
      const selectedElement = resultsRef.current.children[selectedIndex]
      if (selectedElement) {
        selectedElement.scrollIntoView({ block: 'nearest' })
      }
    }
  }, [selectedIndex, showResults])

  return (
    <div class="search-input-container">
      <input
        type="text"
        ref={actualInputRef}
        class="search-input"
        placeholder="Fulltext search (/ or Ctrl+Shift+F)"
        value={query}
        onInput={handleInputChange}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        onFocus={handleFocus}
      />
      {showResults && query.trim() && (
        <div class="search-results" ref={resultsRef}>
          {loading && results.length === 0 && (
            <div class="search-loading">Searching...</div>
          )}
          {!loading && results.length === 0 && query.trim() && (
            <div class="search-no-results">No results found</div>
          )}
          {results.map((result, index) => (
            <div
              key={`${result.path}:${result.line}`}
              class={`search-result ${index === selectedIndex ? 'selected' : ''}`}
              onClick={() => handleResultClick(result)}
            >
              <div class="search-result-path">
                {result.path}:{result.line}
              </div>
              <div class="search-result-content">{result.content}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
