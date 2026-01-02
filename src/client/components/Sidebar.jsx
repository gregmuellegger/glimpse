/**
 * Sidebar component with file tree.
 */
import { FileTree } from './FileTree.jsx'

/**
 * Sidebar component.
 * @param {object} props
 * @param {string[]} props.files - List of file paths
 * @param {string} props.currentPath - Currently selected path
 * @param {boolean} props.isOpen - Whether sidebar is visible
 * @param {import('@preact/signals').Signal<Set<string>>} props.expandedPaths - Signal for expanded paths
 * @param {function} props.navigate - SPA navigation function
 * @param {function} [props.onOpenFilePicker] - Handler to open file picker modal
 */
export function Sidebar({ files, currentPath, isOpen, expandedPaths, navigate, onOpenFilePicker }) {
  if (!isOpen) return null

  return (
    <aside class="app-sidebar">
      <div class="sidebar-header">
        <span class="sidebar-title">Files</span>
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
      <div class="sidebar-content">
        <FileTree
          files={files}
          currentPath={currentPath}
          expandedPaths={expandedPaths}
          navigate={navigate}
        />
      </div>
    </aside>
  )
}
