/**
 * Copy path button with dropdown for different path formats.
 */

/**
 * Copy path button component.
 */
export function CopyPathButton({ path, absolutePath, url }) {
  const { useState, useRef, useEffect } = window.preactHooks || require('preact/hooks')

  const [isOpen, setIsOpen] = useState(false)
  const [copied, setCopied] = useState(null)
  const dropdownRef = useRef(null)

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

  const copyToClipboard = async (text, format) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(format)
      setTimeout(() => setCopied(null), 2000)
      setIsOpen(false)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const options = [
    { format: 'relative', label: 'Relative path', value: path },
    { format: 'absolute', label: 'Absolute path', value: absolutePath },
    { format: 'url', label: 'URL', value: url },
  ].filter((opt) => opt.value)

  if (options.length === 0) return null

  return (
    <div class="copy-path-button" ref={dropdownRef}>
      <button
        class="copy-button"
        onClick={() => setIsOpen(!isOpen)}
        title="Copy path"
      >
        {copied ? '\u2713 Copied!' : '\uD83D\uDCCB Copy'}
      </button>
      {isOpen && (
        <div class="copy-dropdown">
          {options.map((opt) => (
            <button
              key={opt.format}
              class="copy-option"
              onClick={() => copyToClipboard(opt.value, opt.format)}
            >
              <span class="copy-option-label">{opt.label}</span>
              <span class="copy-option-value">{opt.value}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
