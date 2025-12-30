import { describe, it, expect } from 'vitest'
import { parseBreadcrumbs } from '../src/client/components/Breadcrumbs.jsx'

describe('parseBreadcrumbs', () => {
  it('returns empty array for empty path', () => {
    expect(parseBreadcrumbs('')).toEqual([])
  })

  it('returns empty array for null/undefined path', () => {
    expect(parseBreadcrumbs(null)).toEqual([])
    expect(parseBreadcrumbs(undefined)).toEqual([])
  })

  it('parses single-level path', () => {
    const segments = parseBreadcrumbs('file.txt')

    expect(segments).toHaveLength(1)
    expect(segments[0].name).toBe('file.txt')
    expect(segments[0].path).toBe('file.txt')
  })

  it('parses multi-level path', () => {
    const segments = parseBreadcrumbs('src/components/Header.jsx')

    expect(segments).toHaveLength(3)
    expect(segments[0]).toEqual({ name: 'src', path: 'src' })
    expect(segments[1]).toEqual({ name: 'components', path: 'src/components' })
    expect(segments[2]).toEqual({ name: 'Header.jsx', path: 'src/components/Header.jsx' })
  })

  it('handles deeply nested paths', () => {
    const segments = parseBreadcrumbs('a/b/c/d/e.txt')

    expect(segments).toHaveLength(5)
    expect(segments[4].path).toBe('a/b/c/d/e.txt')
  })
})
