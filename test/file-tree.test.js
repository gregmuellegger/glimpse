import { describe, it, expect } from 'vitest'
import { buildFileTree } from '../src/client/components/FileTree.jsx'

describe('buildFileTree', () => {
  it('builds a tree from flat file paths', () => {
    const files = ['a.txt', 'b.txt']
    const tree = buildFileTree(files)

    expect(tree.children['a.txt']).toBeDefined()
    expect(tree.children['a.txt'].name).toBe('a.txt')
    expect(tree.children['a.txt'].isDir).toBe(false)

    expect(tree.children['b.txt']).toBeDefined()
    expect(tree.children['b.txt'].name).toBe('b.txt')
    expect(tree.children['b.txt'].isDir).toBe(false)
  })

  it('creates directory nodes for nested paths', () => {
    const files = ['src/index.js', 'src/utils/helper.js']
    const tree = buildFileTree(files)

    expect(tree.children['src']).toBeDefined()
    expect(tree.children['src'].isDir).toBe(true)
    expect(tree.children['src'].children['index.js']).toBeDefined()
    expect(tree.children['src'].children['utils']).toBeDefined()
    expect(tree.children['src'].children['utils'].isDir).toBe(true)
    expect(tree.children['src'].children['utils'].children['helper.js']).toBeDefined()
  })

  it('stores correct relative paths', () => {
    const files = ['src/components/Header.jsx']
    const tree = buildFileTree(files)

    expect(tree.children['src'].path).toBe('src')
    expect(tree.children['src'].children['components'].path).toBe('src/components')
    expect(tree.children['src'].children['components'].children['Header.jsx'].path).toBe('src/components/Header.jsx')
  })

  it('handles empty file list', () => {
    const tree = buildFileTree([])
    expect(Object.keys(tree.children)).toHaveLength(0)
  })

  it('handles deeply nested paths', () => {
    const files = ['a/b/c/d/file.txt']
    const tree = buildFileTree(files)

    expect(tree.children['a'].children['b'].children['c'].children['d'].children['file.txt']).toBeDefined()
    expect(tree.children['a'].children['b'].children['c'].children['d'].children['file.txt'].isDir).toBe(false)
  })
})
