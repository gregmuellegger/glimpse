import { describe, it, expect } from 'vitest'
import { buildSearchResultUrl } from '../src/client/components/SearchInput.jsx'

/**
 * Tests for SearchInput component's navigation behavior.
 *
 * SearchInput should accept a navigate prop and call it with
 * the full path including line anchor when a search result is clicked.
 */

describe('SearchInput', () => {
  describe('buildSearchResultUrl', () => {
    it('builds URL with path and line anchor', () => {
      const result = { path: 'src/file.js', line: 42, content: 'some content' }
      expect(buildSearchResultUrl(result)).toBe('/src/file.js#L42')
    })

    it('handles paths without leading slash', () => {
      const result = { path: 'docs/readme.md', line: 1, content: 'title' }
      expect(buildSearchResultUrl(result)).toBe('/docs/readme.md#L1')
    })

    it('handles paths with leading slash', () => {
      const result = { path: '/src/index.js', line: 10, content: 'code' }
      expect(buildSearchResultUrl(result)).toBe('/src/index.js#L10')
    })

    it('handles root-level files', () => {
      const result = { path: 'README.md', line: 5, content: 'heading' }
      expect(buildSearchResultUrl(result)).toBe('/README.md#L5')
    })
  })
})
