import { describe, it, expect } from 'vitest'
import { parseRendererSpec, createRendererMap } from '../src/server/renderer.js'

describe('parseRendererSpec', () => {
  it('parses extension, command, and output type', () => {
    const result = parseRendererSpec('.puml=plantuml -pipe:svg')
    expect(result).toEqual({
      extension: '.puml',
      command: 'plantuml -pipe',
      outputType: 'svg',
    })
  })

  it('parses simple renderer without pipe', () => {
    const result = parseRendererSpec('.dot=dot -Tsvg:svg')
    expect(result).toEqual({
      extension: '.dot',
      command: 'dot -Tsvg',
      outputType: 'svg',
    })
  })

  it('parses renderer with image output type', () => {
    const result = parseRendererSpec('.puml=plantuml -pipe -tpng:image')
    expect(result).toEqual({
      extension: '.puml',
      command: 'plantuml -pipe -tpng',
      outputType: 'image',
    })
  })

  it('parses renderer with html output type', () => {
    const result = parseRendererSpec('.rst=rst2html:html')
    expect(result).toEqual({
      extension: '.rst',
      command: 'rst2html',
      outputType: 'html',
    })
  })

  it('parses renderer with markdown output type', () => {
    const result = parseRendererSpec('.adoc=asciidoctor -b html5:markdown')
    expect(result).toEqual({
      extension: '.adoc',
      command: 'asciidoctor -b html5',
      outputType: 'markdown',
    })
  })

  it('parses renderer with text output type', () => {
    const result = parseRendererSpec('.bin=xxd:text')
    expect(result).toEqual({
      extension: '.bin',
      command: 'xxd',
      outputType: 'text',
    })
  })

  it('throws on invalid format without =', () => {
    expect(() => parseRendererSpec('.puml:plantuml')).toThrow('Invalid renderer spec')
  })

  it('throws on invalid format without output type', () => {
    expect(() => parseRendererSpec('.puml=plantuml')).toThrow('Invalid renderer spec')
  })

  it('throws on missing extension', () => {
    expect(() => parseRendererSpec('=plantuml:svg')).toThrow('Invalid renderer spec')
  })

  it('throws on invalid output type', () => {
    expect(() => parseRendererSpec('.puml=plantuml:invalid')).toThrow('Invalid output type')
  })
})

describe('createRendererMap', () => {
  it('creates empty map from empty array', () => {
    const map = createRendererMap([])
    expect(map.size).toBe(0)
  })

  it('creates map with single renderer', () => {
    const map = createRendererMap(['.puml=plantuml -pipe:svg'])
    expect(map.size).toBe(1)
    expect(map.get('.puml')).toEqual({
      command: 'plantuml -pipe',
      outputType: 'svg',
    })
  })

  it('creates map with multiple renderers', () => {
    const map = createRendererMap([
      '.puml=plantuml -pipe:svg',
      '.dot=dot -Tsvg:svg',
    ])
    expect(map.size).toBe(2)
    expect(map.get('.puml')).toEqual({
      command: 'plantuml -pipe',
      outputType: 'svg',
    })
    expect(map.get('.dot')).toEqual({
      command: 'dot -Tsvg',
      outputType: 'svg',
    })
  })

  it('later specs override earlier ones for same extension', () => {
    const map = createRendererMap([
      '.puml=plantuml -pipe:svg',
      '.puml=plantuml -pipe -tpng:image',
    ])
    expect(map.size).toBe(1)
    expect(map.get('.puml')).toEqual({
      command: 'plantuml -pipe -tpng',
      outputType: 'image',
    })
  })
})
