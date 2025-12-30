import { describe, it, expect } from 'vitest'
import { parseArgs } from '../src/cli.js'

describe('parseArgs', () => {
  it('returns default values when no arguments provided', () => {
    const result = parseArgs([])

    expect(result.port).toBe(5050)
    expect(result.host).toBe('127.0.0.1')
    expect(result.open).toBe(true)
    expect(result.path).toBe('.')
    expect(result.exclude).toEqual([])
  })

  it('parses --port flag', () => {
    const result = parseArgs(['--port', '3000'])
    expect(result.port).toBe(3000)
  })

  it('parses -p short flag for port', () => {
    const result = parseArgs(['-p', '8080'])
    expect(result.port).toBe(8080)
  })

  it('parses --host flag', () => {
    const result = parseArgs(['--host', '0.0.0.0'])
    expect(result.host).toBe('0.0.0.0')
  })

  it('parses --open flag (default is true)', () => {
    const result = parseArgs(['--open'])
    expect(result.open).toBe(true)
  })

  it('parses --no-open flag', () => {
    const result = parseArgs(['--no-open'])
    expect(result.open).toBe(false)
  })

  it('parses positional path argument', () => {
    const result = parseArgs(['/some/path'])
    expect(result.path).toBe('/some/path')
  })

  it('parses all options together', () => {
    const result = parseArgs(['-p', '9000', '--host', '0.0.0.0', '--no-open', '/my/dir'])

    expect(result.port).toBe(9000)
    expect(result.host).toBe('0.0.0.0')
    expect(result.open).toBe(false)
    expect(result.path).toBe('/my/dir')
  })

  it('path can come before flags', () => {
    const result = parseArgs(['/my/dir', '-p', '4000'])

    expect(result.path).toBe('/my/dir')
    expect(result.port).toBe(4000)
  })

  describe('validation', () => {
    it('throws error for invalid port value', () => {
      expect(() => parseArgs(['--port', 'foo'])).toThrow('Invalid port')
    })

    it('throws error for non-numeric port', () => {
      expect(() => parseArgs(['-p', 'abc123'])).toThrow('Invalid port')
    })

    it('throws error when --port flag has no value', () => {
      expect(() => parseArgs(['--port'])).toThrow('--port requires a value')
    })

    it('throws error when -p flag has no value', () => {
      expect(() => parseArgs(['-p'])).toThrow('-p requires a value')
    })

    it('throws error when --port is followed by another flag', () => {
      expect(() => parseArgs(['--port', '--host', '0.0.0.0'])).toThrow('--port requires a value')
    })

    it('throws error when --host flag has no value', () => {
      expect(() => parseArgs(['--host'])).toThrow('--host requires a value')
    })

    it('throws error when --host is followed by another flag', () => {
      expect(() => parseArgs(['--host', '--port', '3000'])).toThrow('--host requires a value')
    })

    it('throws error when --exclude flag has no value', () => {
      expect(() => parseArgs(['--exclude'])).toThrow('--exclude requires a value')
    })

    it('throws error when --exclude is followed by another flag', () => {
      expect(() => parseArgs(['--exclude', '--port', '3000'])).toThrow('--exclude requires a value')
    })
  })

  describe('--exclude flag', () => {
    it('parses single --exclude flag', () => {
      const result = parseArgs(['--exclude', 'dist'])
      expect(result.exclude).toEqual(['dist'])
    })

    it('parses -e short flag for exclude', () => {
      const result = parseArgs(['-e', 'build'])
      expect(result.exclude).toEqual(['build'])
    })

    it('accumulates multiple --exclude flags', () => {
      const result = parseArgs(['--exclude', 'dist', '--exclude', 'build', '-e', 'coverage'])
      expect(result.exclude).toEqual(['dist', 'build', 'coverage'])
    })

    it('combines exclude with other flags', () => {
      const result = parseArgs(['-p', '3000', '--exclude', 'dist', '/my/dir'])
      expect(result.port).toBe(3000)
      expect(result.exclude).toEqual(['dist'])
      expect(result.path).toBe('/my/dir')
    })
  })

  describe('--basicauth flag', () => {
    it('defaults to null when not provided', () => {
      const result = parseArgs([])
      expect(result.basicAuth).toBe(null)
    })

    it('parses --basicauth flag', () => {
      const result = parseArgs(['--basicauth', 'user:pass'])
      expect(result.basicAuth).toBe('user:pass')
    })

    it('throws error when --basicauth flag has no value', () => {
      expect(() => parseArgs(['--basicauth'])).toThrow('--basicauth requires a value')
    })

    it('throws error when --basicauth is followed by another flag', () => {
      expect(() => parseArgs(['--basicauth', '--port', '3000'])).toThrow('--basicauth requires a value')
    })

    it('combines basicauth with other flags', () => {
      const result = parseArgs(['-p', '3000', '--basicauth', 'admin:secret', '/my/dir'])
      expect(result.port).toBe(3000)
      expect(result.basicAuth).toBe('admin:secret')
      expect(result.path).toBe('/my/dir')
    })
  })

  describe('--render flag', () => {
    it('defaults to empty array when not provided', () => {
      const result = parseArgs([])
      expect(result.render).toEqual([])
    })

    it('parses single --render flag', () => {
      const result = parseArgs(['--render', '.puml=plantuml -pipe:svg'])
      expect(result.render).toEqual(['.puml=plantuml -pipe:svg'])
    })

    it('parses -r short flag for render', () => {
      const result = parseArgs(['-r', '.dot=graphviz:svg'])
      expect(result.render).toEqual(['.dot=graphviz:svg'])
    })

    it('accumulates multiple --render flags', () => {
      const result = parseArgs(['--render', '.puml=plantuml:svg', '-r', '.dot=graphviz:svg'])
      expect(result.render).toEqual(['.puml=plantuml:svg', '.dot=graphviz:svg'])
    })

    it('throws error when --render flag has no value', () => {
      expect(() => parseArgs(['--render'])).toThrow('--render requires a value')
    })

    it('throws error when --render is followed by another flag', () => {
      expect(() => parseArgs(['--render', '--port', '3000'])).toThrow('--render requires a value')
    })
  })
})
