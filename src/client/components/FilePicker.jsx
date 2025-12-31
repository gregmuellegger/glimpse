/**
 * File picker modal component.
 * Fuzzy search through the file index.
 */
import { fuzzyFilter } from '../fuzzy-filter.js'

/**
 * Highlight matched characters in a string.
 * @param {string} str - The string to highlight
 * @param {number[]} indices - Indices of matched characters
 * @returns {(string|object)[]} - Array of strings and spans
 */
function highlightMatches(str, indices) {
  if (!indices || indices.length === 0) {
    return [str]
  }

  const result = []
  const indexSet = new Set(indices)
  let currentRun = ''
  let inMatch = false

  for (let i = 0; i < str.length; i++) {
    const isMatch = indexSet.has(i)

    if (isMatch !== inMatch) {
      if (currentRun) {
        if (inMatch) {
          result.push(<mark key={i}>{currentRun}</mark>)
        } else {
          result.push(currentRun)
        }
      }
      currentRun = ''
      inMatch = isMatch
    }

    currentRun += str[i]
  }

  if (currentRun) {
    if (inMatch) {
      result.push(<mark key="last">{currentRun}</mark>)
    } else {
      result.push(currentRun)
    }
  }

  return result
}

/**
 * File picker result item.
 */
function PickerItem({ result, isSelected, onSelect }) {
  const { item, indices } = result

  return (
    <div
      class={`picker-item ${isSelected ? 'selected' : ''}`}
      onClick={() => onSelect(item)}
    >
      <span class="picker-item-path">{highlightMatches(item, indices)}</span>
    </div>
  )
}

/**
 * File picker modal.
 */
export function FilePicker({ files, isOpen, onClose, navigate }) {
  const { useState, useEffect, useRef } = window.preactHooks || require('preact/hooks')

  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef(null)
  const listRef = useRef(null)

  const results = fuzzyFilter(query, files, { maxResults: 50 })

  // Handle file selection: close picker and navigate
  const handleSelect = (path) => {
    onClose()
    navigate('/' + path)
  }

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus()
      setQuery('')
      setSelectedIndex(0)
    }
  }, [isOpen])

  // Scroll selected item into view
  useEffect(() => {
    if (listRef.current) {
      const selected = listRef.current.querySelector('.picker-item.selected')
      if (selected) {
        selected.scrollIntoView({ block: 'nearest' })
      }
    }
  }, [selectedIndex])

  // Reset selection when results change
  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  const handleKeyDown = (e) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setSelectedIndex((prev) => Math.min(prev + 1, results.length - 1))
        break
      case 'ArrowUp':
        e.preventDefault()
        setSelectedIndex((prev) => Math.max(prev - 1, 0))
        break
      case 'Enter':
        e.preventDefault()
        if (results[selectedIndex]) {
          handleSelect(results[selectedIndex].item)
        }
        break
      case 'Escape':
        e.preventDefault()
        onClose()
        break
    }
  }

  if (!isOpen) return null

  return (
    <div class="modal-overlay" onClick={onClose}>
      <div class="file-picker" onClick={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          type="text"
          class="picker-input"
          placeholder="Search files..."
          value={query}
          onInput={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <div class="picker-results" ref={listRef}>
          {results.length === 0 && query && (
            <div class="picker-no-results">No files found</div>
          )}
          {results.map((result, index) => (
            <PickerItem
              key={result.item}
              result={result}
              isSelected={index === selectedIndex}
              onSelect={handleSelect}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
