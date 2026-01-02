/**
 * Sidebar component with file tree.
 */
import { FileTree } from './FileTree.jsx'

/**
 * Sidebar component.
 * @param {object} props
 * @param {string[]} props.files - List of file paths
 * @param {string} props.currentPath - Currently selected path
 * @param {boolean} props.isOpen - Whether sidebar is expanded
 * @param {import('@preact/signals').Signal<Set<string>>} props.expandedPaths - Signal for expanded paths
 * @param {function} props.navigate - SPA navigation function
 * @param {function} [props.onOpenFilePicker] - Handler to open file picker modal
 * @param {function} [props.onToggle] - Handler to toggle sidebar open/closed
 * @param {function} [props.onCloseSidebar] - Handler to close sidebar (called after file selection on mobile)
 */
export function Sidebar({ files, currentPath, isOpen, expandedPaths, navigate, onOpenFilePicker, onToggle, onCloseSidebar }) {
  // Wrap navigate to close sidebar after file selection (for mobile)
  const wrappedNavigate = (path) => {
    navigate(path)
    if (onCloseSidebar) {
      onCloseSidebar()
    }
  }
  // Collapsed state: show narrow sidebar with toggle button
  if (!isOpen) {
    return (
      <aside class="app-sidebar app-sidebar-collapsed">
        <div class="sidebar-collapsed-controls">
          <button
            class="sidebar-toggle-button"
            onClick={onToggle}
            title="Expand sidebar (b)"
            aria-label="Expand sidebar"
          >
            <span class="toggle-icon">&#x25B6;</span>
          </button>
          {onOpenFilePicker && (
            <button
              class="sidebar-search-button"
              onClick={onOpenFilePicker}
              title="Quick open (Ctrl+P)"
              aria-label="Quick open file picker"
            >
              <span class="search-icon">&#x1F50D;</span>
            </button>
          )}
        </div>
      </aside>
    )
  }

  return (
    <div class="sidebar-container">
      <div class="sidebar-backdrop" onClick={onToggle} />
      <aside class="app-sidebar app-sidebar-overlay">
        <div class="sidebar-header">
          <span class="sidebar-title">Files</span>
          <div class="sidebar-header-actions">
            {onOpenFilePicker && (
              <button
                class="sidebar-search-button"
                onClick={onOpenFilePicker}
                title="Quick open (Ctrl+P)"
                aria-label="Quick open file picker"
              >
                <span class="search-icon">&#x1F50D;</span>
              </button>
            )}
            {onToggle && (
              <button
                class="sidebar-toggle-button"
                onClick={onToggle}
                title="Collapse sidebar (b)"
                aria-label="Collapse sidebar"
              >
                <span class="toggle-icon">&#x25C0;</span>
              </button>
            )}
          </div>
        </div>
        <div class="sidebar-content">
          <FileTree
            files={files}
            currentPath={currentPath}
            expandedPaths={expandedPaths}
            navigate={wrappedNavigate}
          />
        </div>
      </aside>
    </div>
  )
}
