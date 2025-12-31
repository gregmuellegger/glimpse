import { describe, it, expect } from 'vitest'
import { getRendererType, RENDERER_TYPES } from '../src/client/components/Content.jsx'

describe('Content component', () => {
  describe('getRendererType', () => {
    it('returns null for null content', () => {
      expect(getRendererType(null)).toBe(null)
    })

    it('returns null for undefined content', () => {
      expect(getRendererType(undefined)).toBe(null)
    })

    it('returns null for content without contentType', () => {
      expect(getRendererType({})).toBe(null)
    })

    it('returns MARKDOWN for markdown contentType', () => {
      expect(getRendererType({ contentType: 'markdown' })).toBe(RENDERER_TYPES.MARKDOWN)
    })

    it('returns CODE for code contentType', () => {
      expect(getRendererType({ contentType: 'code' })).toBe(RENDERER_TYPES.CODE)
    })

    it('returns IMAGE for image contentType', () => {
      expect(getRendererType({ contentType: 'image' })).toBe(RENDERER_TYPES.IMAGE)
    })

    it('returns VIDEO for video contentType', () => {
      expect(getRendererType({ contentType: 'video' })).toBe(RENDERER_TYPES.VIDEO)
    })

    it('returns AUDIO for audio contentType', () => {
      expect(getRendererType({ contentType: 'audio' })).toBe(RENDERER_TYPES.AUDIO)
    })

    it('returns PDF for pdf contentType', () => {
      expect(getRendererType({ contentType: 'pdf' })).toBe(RENDERER_TYPES.PDF)
    })

    it('returns HTML for html contentType', () => {
      expect(getRendererType({ contentType: 'html' })).toBe(RENDERER_TYPES.HTML)
    })

    it('returns DIRECTORY for directory contentType', () => {
      expect(getRendererType({ contentType: 'directory' })).toBe(RENDERER_TYPES.DIRECTORY)
    })

    it('returns ERROR for error contentType', () => {
      expect(getRendererType({ contentType: 'error' })).toBe(RENDERER_TYPES.ERROR)
    })

    it('returns null for unknown contentType', () => {
      expect(getRendererType({ contentType: 'unknown' })).toBe(null)
    })
  })

  describe('RENDERER_TYPES', () => {
    it('contains all expected renderer types', () => {
      expect(RENDERER_TYPES.MARKDOWN).toBe('markdown')
      expect(RENDERER_TYPES.CODE).toBe('code')
      expect(RENDERER_TYPES.IMAGE).toBe('image')
      expect(RENDERER_TYPES.VIDEO).toBe('video')
      expect(RENDERER_TYPES.AUDIO).toBe('audio')
      expect(RENDERER_TYPES.PDF).toBe('pdf')
      expect(RENDERER_TYPES.HTML).toBe('html')
      expect(RENDERER_TYPES.DIRECTORY).toBe('directory')
      expect(RENDERER_TYPES.ERROR).toBe('error')
    })
  })
})
