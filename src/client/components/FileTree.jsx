/**
 * File tree sidebar component.
 * Displays directory structure as a hierarchical tree.
 */

/**
 * Build a tree structure from a flat list of file paths.
 * @param {string[]} files - Flat list of file paths
 * @returns {object} - Tree structure
 */
export function buildFileTree(files) {
  const tree = { name: '', children: {}, isDir: true }

  for (const filePath of files) {
    const parts = filePath.split('/')
    let current = tree

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i]
      const isLast = i === parts.length - 1

      if (!current.children[part]) {
        current.children[part] = {
          name: part,
          path: parts.slice(0, i + 1).join('/'),
          children: {},
          isDir: !isLast,
        }
      }
      current = current.children[part]
    }
  }

  return tree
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
 */
function TreeNode({ node, currentPath, onSelect, expandedPaths, onToggleExpand, depth = 0 }) {
  const isExpanded = expandedPaths.has(node.path)
  const isSelected = node.path === currentPath
  const hasChildren = Object.keys(node.children).length > 0

  const handleClick = (e) => {
    e.preventDefault()
    if (node.isDir) {
      onToggleExpand(node.path)
    } else {
      onSelect(node.path)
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
              onSelect={onSelect}
              expandedPaths={expandedPaths}
              onToggleExpand={onToggleExpand}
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
 */
export function FileTree({ files, currentPath, onSelect }) {
  const { useState, useMemo } = window.preactHooks || require('preact/hooks')

  const tree = useMemo(() => buildFileTree(files), [files])
  const [expandedPaths, setExpandedPaths] = useState(() => {
    // Auto-expand path to current file
    const paths = new Set()
    if (currentPath) {
      const parts = currentPath.split('/')
      for (let i = 1; i < parts.length; i++) {
        paths.add(parts.slice(0, i).join('/'))
      }
    }
    return paths
  })

  const handleToggleExpand = (path) => {
    setExpandedPaths((prev) => {
      const next = new Set(prev)
      if (next.has(path)) {
        next.delete(path)
      } else {
        next.add(path)
      }
      return next
    })
  }

  const rootChildren = getSortedChildren(tree)

  return (
    <div class="file-tree">
      {rootChildren.map((node) => (
        <TreeNode
          key={node.path}
          node={node}
          currentPath={currentPath}
          onSelect={onSelect}
          expandedPaths={expandedPaths}
          onToggleExpand={handleToggleExpand}
        />
      ))}
    </div>
  )
}
