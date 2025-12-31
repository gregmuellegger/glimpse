/**
 * File tree sidebar component.
 * Displays directory structure as a hierarchical tree.
 */

// Re-export buildFileTree from state for backward compatibility
export { buildFileTree } from '../state.js'
import { buildFileTree, persistExpandedPaths } from '../state.js'

/**
 * Toggle a directory path in the expanded paths signal.
 * Also persists the updated state to localStorage.
 * @param {string} path - Directory path to toggle
 * @param {import('@preact/signals').Signal<Set<string>>} expandedPaths - Expanded paths signal
 * @param {Storage} storage - localStorage or mock
 */
export function toggleExpandedPath(path, expandedPaths, storage) {
  const newExpanded = new Set(expandedPaths.value)
  if (newExpanded.has(path)) {
    newExpanded.delete(path)
  } else {
    newExpanded.add(path)
  }
  expandedPaths.value = newExpanded
  persistExpandedPaths(newExpanded, storage)
}

/**
 * Get sorted children of a tree node (directories first, then files).
 * @param {object} node - Tree node
 * @returns {object[]} - Sorted child nodes
 */
function getSortedChildren(node) {
  const children = Object.values(node.children)
  return children.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1
    return a.name.localeCompare(b.name)
  })
}

/**
 * Tree node component.
 * @param {object} props
 * @param {object} props.node - Tree node
 * @param {string} props.currentPath - Currently selected path
 * @param {Set<string>} props.expandedSet - Set of expanded directory paths
 * @param {function} props.onToggleExpand - Callback when directory is toggled
 * @param {function} props.onFileClick - Callback when file is clicked
 * @param {number} props.depth - Nesting depth
 */
function TreeNode({ node, currentPath, expandedSet, onToggleExpand, onFileClick, depth = 0 }) {
  const isExpanded = expandedSet.has(node.path)
  const isSelected = node.path === currentPath
  const hasChildren = Object.keys(node.children).length > 0

  const handleClick = (e) => {
    e.preventDefault()
    if (node.isDir) {
      onToggleExpand(node.path)
    } else {
      onFileClick(node.path)
    }
  }

  return (
    <div class="tree-node">
      <div
        class={`tree-node-label ${isSelected ? 'selected' : ''} ${node.isDir ? 'is-dir' : ''}`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={handleClick}
      >
        {node.isDir && (
          <span class={`tree-expand-icon ${isExpanded ? 'expanded' : ''}`}>
            {hasChildren ? (isExpanded ? '\u25BC' : '\u25B6') : '\u00A0\u00A0'}
          </span>
        )}
        <span class="tree-node-icon">{node.isDir ? '\uD83D\uDCC1' : '\uD83D\uDCC4'}</span>
        <span class="tree-node-name">{node.name}</span>
      </div>
      {node.isDir && isExpanded && hasChildren && (
        <div class="tree-node-children">
          {getSortedChildren(node).map((child) => (
            <TreeNode
              key={child.path}
              node={child}
              currentPath={currentPath}
              expandedSet={expandedSet}
              onToggleExpand={onToggleExpand}
              onFileClick={onFileClick}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * File tree component.
 * @param {object} props
 * @param {string[]} props.files - List of file paths
 * @param {string} props.currentPath - Currently selected path
 * @param {import('@preact/signals').Signal<Set<string>>} props.expandedPaths - Signal for expanded paths
 * @param {function} props.navigate - SPA navigation function
 * @param {Storage} props.storage - localStorage or mock (defaults to window.localStorage)
 */
export function FileTree({ files, currentPath, expandedPaths, navigate, storage = globalThis.localStorage }) {
  const { useMemo } = window.preactHooks || require('preact/hooks')

  const tree = useMemo(() => buildFileTree(files), [files])

  const handleToggleExpand = (path) => {
    toggleExpandedPath(path, expandedPaths, storage)
  }

  const handleFileClick = (path) => {
    navigate('/' + path)
  }

  const rootChildren = getSortedChildren(tree)

  return (
    <div class="file-tree">
      {rootChildren.map((node) => (
        <TreeNode
          key={node.path}
          node={node}
          currentPath={currentPath}
          expandedSet={expandedPaths.value}
          onToggleExpand={handleToggleExpand}
          onFileClick={handleFileClick}
        />
      ))}
    </div>
  )
}
