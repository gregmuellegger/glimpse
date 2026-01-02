import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { h } from 'preact'

/**
 * Tests for mobile sidebar overlay behavior.
 *
 * Requirements:
 * 1. Hamburger menu button visible only on mobile (CSS handles visibility)
 * 2. Sidebar appears as overlay on mobile when hamburger is clicked
 * 3. Semi-transparent backdrop behind sidebar
 * 4. Clicking backdrop closes sidebar
 * 5. Selecting a file closes sidebar on mobile
 * 6. 'b' keyboard shortcut still works
 */

// Make preact's h available as React.createElement for JSX
globalThis.React = { createElement: h }

/**
 * Helper to recursively find elements in a VNode tree.
 * @param {object} vnode - Virtual DOM node
 * @param {function} predicate - Function to test each node
 * @returns {object|null} - First matching node or null
 */
function findInTree(vnode, predicate) {
  if (!vnode) return null
  if (predicate(vnode)) return vnode

  // Check props.children
  const children = vnode.props?.children
  if (!children) return null

  if (Array.isArray(children)) {
    for (const child of children) {
      const found = findInTree(child, predicate)
      if (found) return found
    }
  } else {
    return findInTree(children, predicate)
  }

  return null
}

/**
 * Helper to find an element by class name in VNode tree.
 */
function findByClass(vnode, className) {
  return findInTree(vnode, (node) => {
    const nodeClass = node?.props?.class || ''
    return nodeClass.includes(className)
  })
}

describe('Header hamburger menu', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  afterEach(() => {
    delete globalThis.window
  })

  it('renders hamburger button with correct class for mobile visibility', async () => {
    const { Header } = await import('../src/client/components/Header.jsx')

    const result = Header({
      currentPath: 'test.md',
      absolutePath: '/test.md',
      currentUrl: 'http://localhost:5050/test.md',
      currentTheme: 'kanagawa-wave',
      currentWidth: 800,
      onNavigate: vi.fn(),
      onThemeChange: vi.fn(),
      onWidthChange: vi.fn(),
      onOpenFilePicker: vi.fn(),
      onToggleSidebar: vi.fn(),
      navigate: vi.fn(),
      searchInputRef: { current: null },
    })

    // Find hamburger button in VNode tree
    const hamburger = findByClass(result, 'hamburger-button')
    expect(hamburger).not.toBeNull()
    // Check it has the hamburger icon
    expect(hamburger.props.children).toContain('\u2630')
  })

  it('calls onToggleSidebar when hamburger button onClick is invoked', async () => {
    const { Header } = await import('../src/client/components/Header.jsx')
    const onToggleSidebar = vi.fn()

    const result = Header({
      currentPath: 'test.md',
      absolutePath: '/test.md',
      currentUrl: 'http://localhost:5050/test.md',
      currentTheme: 'kanagawa-wave',
      currentWidth: 800,
      onNavigate: vi.fn(),
      onThemeChange: vi.fn(),
      onWidthChange: vi.fn(),
      onOpenFilePicker: vi.fn(),
      onToggleSidebar,
      navigate: vi.fn(),
      searchInputRef: { current: null },
    })

    // Find hamburger button and call its onClick
    const hamburger = findByClass(result, 'hamburger-button')
    expect(hamburger).not.toBeNull()
    hamburger.props.onClick()

    expect(onToggleSidebar).toHaveBeenCalledTimes(1)
  })
})

describe('Sidebar overlay on mobile', () => {
  beforeEach(() => {
    vi.resetModules()
    // Mock preact hooks
    globalThis.window = {
      preactHooks: {
        useMemo: vi.fn((fn) => fn()),
      },
      localStorage: {
        getItem: vi.fn(() => null),
        setItem: vi.fn(),
      },
    }
    globalThis.localStorage = globalThis.window.localStorage
  })

  afterEach(() => {
    delete globalThis.window
    delete globalThis.localStorage
  })

  it('renders backdrop element when sidebar is open', async () => {
    const { signal } = await import('@preact/signals')
    const { Sidebar } = await import('../src/client/components/Sidebar.jsx')

    const expandedPaths = signal(new Set())

    const result = Sidebar({
      files: ['file1.md', 'file2.md'],
      currentPath: 'file1.md',
      isOpen: true,
      expandedPaths,
      navigate: vi.fn(),
      onOpenFilePicker: vi.fn(),
      onToggle: vi.fn(),
    })

    // Backdrop should exist when sidebar is open
    const backdrop = findByClass(result, 'sidebar-backdrop')
    expect(backdrop).not.toBeNull()
  })

  it('does not render backdrop when sidebar is closed', async () => {
    const { signal } = await import('@preact/signals')
    const { Sidebar } = await import('../src/client/components/Sidebar.jsx')

    const expandedPaths = signal(new Set())

    const result = Sidebar({
      files: ['file1.md', 'file2.md'],
      currentPath: 'file1.md',
      isOpen: false,
      expandedPaths,
      navigate: vi.fn(),
      onOpenFilePicker: vi.fn(),
      onToggle: vi.fn(),
    })

    // Backdrop should not exist when sidebar is closed
    const backdrop = findByClass(result, 'sidebar-backdrop')
    expect(backdrop).toBeNull()
  })

  it('calls onToggle when backdrop onClick is invoked', async () => {
    const { signal } = await import('@preact/signals')
    const { Sidebar } = await import('../src/client/components/Sidebar.jsx')

    const expandedPaths = signal(new Set())
    const onToggle = vi.fn()

    const result = Sidebar({
      files: ['file1.md', 'file2.md'],
      currentPath: 'file1.md',
      isOpen: true,
      expandedPaths,
      navigate: vi.fn(),
      onOpenFilePicker: vi.fn(),
      onToggle,
    })

    const backdrop = findByClass(result, 'sidebar-backdrop')
    expect(backdrop).not.toBeNull()
    backdrop.props.onClick()

    expect(onToggle).toHaveBeenCalledTimes(1)
  })

  it('sidebar has overlay class when open', async () => {
    const { signal } = await import('@preact/signals')
    const { Sidebar } = await import('../src/client/components/Sidebar.jsx')

    const expandedPaths = signal(new Set())

    const result = Sidebar({
      files: ['file1.md', 'file2.md'],
      currentPath: 'file1.md',
      isOpen: true,
      expandedPaths,
      navigate: vi.fn(),
      onOpenFilePicker: vi.fn(),
      onToggle: vi.fn(),
    })

    // Sidebar should have overlay class for mobile styling
    const sidebar = findByClass(result, 'app-sidebar-overlay')
    expect(sidebar).not.toBeNull()
  })
})

describe('Sidebar closes on file selection', () => {
  beforeEach(() => {
    vi.resetModules()
    globalThis.window = {
      preactHooks: {
        useMemo: vi.fn((fn) => fn()),
      },
      localStorage: {
        getItem: vi.fn(() => null),
        setItem: vi.fn(),
      },
    }
    globalThis.localStorage = globalThis.window.localStorage
  })

  afterEach(() => {
    delete globalThis.window
    delete globalThis.localStorage
  })

  it('calls onCloseSidebar after file navigation when onCloseSidebar is provided', async () => {
    const { signal } = await import('@preact/signals')
    const { Sidebar } = await import('../src/client/components/Sidebar.jsx')

    const expandedPaths = signal(new Set())
    const onCloseSidebar = vi.fn()
    const navigate = vi.fn()

    const result = Sidebar({
      files: ['file1.md'],
      currentPath: '',
      isOpen: true,
      expandedPaths,
      navigate,
      onOpenFilePicker: vi.fn(),
      onToggle: vi.fn(),
      onCloseSidebar,
    })

    // The FileTree child gets passed a navigate prop that wraps the original navigate
    // We need to find the FileTree and check its navigate prop behavior
    const fileTree = findByClass(result, 'sidebar-content')
    expect(fileTree).not.toBeNull()

    // Get the FileTree component from sidebar-content's children
    const fileTreeComponent = fileTree.props.children
    expect(fileTreeComponent).not.toBeNull()

    // Call the wrapped navigate that FileTree receives
    const wrappedNavigate = fileTreeComponent.props.navigate
    wrappedNavigate('/file1.md')

    // Both navigate and onCloseSidebar should be called
    expect(navigate).toHaveBeenCalledWith('/file1.md')
    expect(onCloseSidebar).toHaveBeenCalledTimes(1)
  })

  it('does not throw when onCloseSidebar is not provided', async () => {
    const { signal } = await import('@preact/signals')
    const { Sidebar } = await import('../src/client/components/Sidebar.jsx')

    const expandedPaths = signal(new Set())
    const navigate = vi.fn()

    const result = Sidebar({
      files: ['file1.md'],
      currentPath: '',
      isOpen: true,
      expandedPaths,
      navigate,
      onOpenFilePicker: vi.fn(),
      onToggle: vi.fn(),
      // No onCloseSidebar prop
    })

    const fileTree = findByClass(result, 'sidebar-content')
    const fileTreeComponent = fileTree.props.children
    const wrappedNavigate = fileTreeComponent.props.navigate

    // Should not throw even without onCloseSidebar
    expect(() => wrappedNavigate('/file1.md')).not.toThrow()
    expect(navigate).toHaveBeenCalledWith('/file1.md')
  })
})
