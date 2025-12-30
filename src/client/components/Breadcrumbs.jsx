/**
 * Breadcrumb navigation component.
 * Shows the current file path with clickable segments.
 */

/**
 * Parse a file path into breadcrumb segments.
 * @param {string} path - File path like "src/components/Header.jsx"
 * @returns {{ name: string, path: string }[]}
 */
export function parseBreadcrumbs(path) {
  if (!path) return []

  const parts = path.split('/')
  const segments = []

  for (let i = 0; i < parts.length; i++) {
    segments.push({
      name: parts[i],
      path: parts.slice(0, i + 1).join('/'),
    })
  }

  return segments
}

/**
 * Breadcrumbs component.
 */
export function Breadcrumbs({ path, onNavigate }) {
  const segments = parseBreadcrumbs(path)

  if (segments.length === 0) {
    return <div class="breadcrumbs"><span class="breadcrumb-segment">~</span></div>
  }

  return (
    <div class="breadcrumbs">
      <span
        class="breadcrumb-segment breadcrumb-root"
        onClick={() => onNavigate('')}
        role="button"
        tabIndex={0}
      >
        ~
      </span>
      {segments.map((segment, index) => (
        <span key={segment.path}>
          <span class="breadcrumb-separator">/</span>
          <span
            class={`breadcrumb-segment ${index === segments.length - 1 ? 'current' : ''}`}
            onClick={() => onNavigate(segment.path)}
            role="button"
            tabIndex={0}
          >
            {segment.name}
          </span>
        </span>
      ))}
    </div>
  )
}
