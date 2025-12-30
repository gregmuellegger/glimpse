/**
 * Sidebar component with file tree.
 */
import { FileTree } from './FileTree.jsx'

/**
 * Sidebar component.
 */
export function Sidebar({ files, currentPath, isOpen, onSelect }) {
  if (!isOpen) return null

  return (
    <aside class="app-sidebar">
      <div class="sidebar-header">
        <span class="sidebar-title">Files</span>
      </div>
      <div class="sidebar-content">
        <FileTree files={files} currentPath={currentPath} onSelect={onSelect} />
      </div>
    </aside>
  )
}
