import { describe, it, expect } from 'vitest'
import { parseArgs } from '../src/cli.js'

describe('parseArgs', () => {
  it('returns default values when no arguments provided', () => {
    const result = parseArgs([])

    expect(result.port).toBe(5050)
    expect(result.host).toBe('127.0.0.1')
    expect(result.open).toBe(true)
    expect(result.path).toBe('.')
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
  })
})
