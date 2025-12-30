import { describe, it, expect } from 'vitest'
import { fuzzyFilter, fuzzyMatch } from '../src/client/fuzzy-filter.js'

describe('fuzzyMatch', () => {
  it('matches exact strings', () => {
    const result = fuzzyMatch('hello', 'hello')
    expect(result.matched).toBe(true)
    expect(result.score).toBeGreaterThan(0)
  })

  it('matches case-insensitively', () => {
    const result = fuzzyMatch('Hello', 'hello')
    expect(result.matched).toBe(true)
  })

  it('matches subsequences', () => {
    const result = fuzzyMatch('abc', 'aXbYcZ')
    expect(result.matched).toBe(true)
  })

  it('does not match when characters are missing', () => {
    const result = fuzzyMatch('xyz', 'hello')
    expect(result.matched).toBe(false)
  })

  it('does not match when characters are in wrong order', () => {
    const result = fuzzyMatch('cba', 'abc')
    expect(result.matched).toBe(false)
  })

  it('matches empty query to any string', () => {
    const result = fuzzyMatch('', 'anything')
    expect(result.matched).toBe(true)
  })

  it('gives higher score for consecutive matches', () => {
    const consecutive = fuzzyMatch('abc', 'abc')
    const nonConsecutive = fuzzyMatch('abc', 'aXbXc')
    expect(consecutive.score).toBeGreaterThan(nonConsecutive.score)
  })

  it('gives higher score for matches at word boundaries', () => {
    const wordBoundary = fuzzyMatch('fc', 'file-controller')
    const nonBoundary = fuzzyMatch('fc', 'filecopy')
    expect(wordBoundary.score).toBeGreaterThan(nonBoundary.score)
  })

  it('returns matched indices', () => {
    const result = fuzzyMatch('abc', 'aXbYc')
    expect(result.matched).toBe(true)
    expect(result.indices).toEqual([0, 2, 4])
  })
})

describe('fuzzyFilter', () => {
  const files = [
    'src/index.js',
    'src/components/Header.jsx',
    'src/components/Sidebar.jsx',
    'README.md',
    'package.json',
  ]

  it('returns all files for empty query', () => {
    const result = fuzzyFilter('', files)
    expect(result).toHaveLength(files.length)
  })

  it('filters files matching query', () => {
    const result = fuzzyFilter('head', files)
    expect(result.map((r) => r.item)).toContain('src/components/Header.jsx')
    expect(result.map((r) => r.item)).not.toContain('src/components/Sidebar.jsx')
  })

  it('returns results sorted by score (best first)', () => {
    const result = fuzzyFilter('index', files)
    expect(result[0].item).toBe('src/index.js')
  })

  it('limits results to maxResults', () => {
    const result = fuzzyFilter('s', files, { maxResults: 2 })
    expect(result).toHaveLength(2)
  })

  it('returns empty array for no matches', () => {
    const result = fuzzyFilter('xyz', files)
    expect(result).toHaveLength(0)
  })

  it('includes match indices for highlighting', () => {
    const result = fuzzyFilter('pkg', files)
    const pkgResult = result.find((r) => r.item === 'package.json')
    expect(pkgResult).toBeDefined()
    expect(pkgResult.indices).toBeDefined()
    expect(Array.isArray(pkgResult.indices)).toBe(true)
  })

  it('prefers filename matches over path matches', () => {
    const testFiles = [
      'src/header/utils.js',
      'src/utils/Header.js',
    ]
    const result = fuzzyFilter('header', testFiles)
    // The file with "Header" in the filename should rank higher
    expect(result[0].item).toBe('src/utils/Header.js')
  })
})
